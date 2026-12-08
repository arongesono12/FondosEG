import { NextRequest } from 'next/server';
import { z } from 'zod';
import { authenticateAPIKey, requirePermission } from '@/lib/api-auth';
import { generateTransferCode } from '@/lib/utils';
import { createAgentTransferOperation } from '@/modules/transfers/application';
import { createAdminClient } from '@/lib/supabase/admin';
import { findRegisteredClientByPhone } from '@/lib/server/client-recipient';
import { recordAgentTransferSignals, screenAgentTransfer } from '@/lib/server/kyc';
import {
  persistIdempotencyResponse,
  readIdempotencyState,
  releaseIdempotencyKey,
  releaseIdempotencyKeyAfterRejection,
} from '@/modules/public-api/application/idempotency';
import { createSandboxAgentTransfer } from '@/lib/server/public-api-sandbox';
import { emitWebhookEvent } from '@/lib/server/webhook-outbox';
import {
  createPublicApiContext,
  logPublicApiRequest,
  mapAuthErrorStatus,
  publicApiCachedResponse,
  publicApiError,
  publicApiSuccess,
  readJsonBody,
  toPublicBusinessErrorMessage,
} from '@/lib/server/public-api';

const transferSchema = z.object({
  sender_name: z.string().trim().min(1, 'sender_name es requerido').max(120),
  sender_phone: z.string().trim().min(1, 'sender_phone es requerido').max(32),
  // Identificación del ordenante obligatoria (Reglamento 02/24/CEMAC/UMAC/CM).
  sender_document_type: z.string().trim().min(1, 'sender_document_type es requerido').max(40),
  sender_document_number: z.string().trim().min(1, 'sender_document_number es requerido').max(80),
  receiver_name: z.string().trim().min(1, 'receiver_name es requerido').max(120),
  receiver_phone: z.string().trim().min(1, 'receiver_phone es requerido').max(32),
  receiver_document_type: z.string().trim().max(40).optional(),
  receiver_document_number: z.string().trim().max(80).optional(),
  destination_city: z.string().trim().min(1, 'destination_city es requerido').max(100),
  destination_country: z.string().trim().max(80).optional(),
  amount: z.coerce.number().positive('amount debe ser mayor a 0').max(10000000),
  currency: z.string().trim().length(3).regex(/^[A-Z]{3}$/).default('XAF'),
  notes: z.string().trim().max(500).optional(),
}).strict();

export async function POST(request: NextRequest) {
  const context = createPublicApiContext(request);
  let apiKeyId: string | null = null;
  let apiEnvironment: 'test' | 'production' | undefined;

  try {
    const auth = await authenticateAPIKey(request);
    
    if (!auth.success) {
      const status = auth.status || 401;
      const code = auth.errorCode || mapAuthErrorStatus(status);
      await logPublicApiRequest({ context, status, errorCode: code });
      return publicApiError(context, code, auth.error || 'Credenciales invalidas', status, undefined, {
        rateLimit: auth.rateLimit,
      });
    }
    apiKeyId = auth.apiKey!.id;
    apiEnvironment = auth.apiKey!.environment;

    if (!await requirePermission(auth, 'transfer')) {
      await logPublicApiRequest({ context, apiKeyId, status: 403, errorCode: 'permission_denied' });
      return publicApiError(context, 'permission_denied', 'Permiso denegado: transfer', 403, undefined, {
        environment: auth.apiKey!.environment,
        rateLimit: auth.rateLimit,
      });
    }

    const { user_id, role_access } = auth.apiKey!;
    
    if (role_access !== 'gestor') {
      await logPublicApiRequest({ context, apiKeyId, status: 403, errorCode: 'permission_denied' });
      return publicApiError(
        context,
        'permission_denied',
        'Solo gestores pueden realizar transferencias',
        403,
        undefined,
        { environment: auth.apiKey!.environment, rateLimit: auth.rateLimit }
      );
    }

    const jsonBody = await readJsonBody(request);
    if (!jsonBody.success) {
      await logPublicApiRequest({ context, apiKeyId, status: 400, errorCode: 'validation_error' });
      return publicApiError(context, 'validation_error', 'Payload invalido', 400, jsonBody.details, {
        environment: auth.apiKey!.environment,
        rateLimit: auth.rateLimit,
      });
    }

    const body = jsonBody.data;
    const parsedBody = transferSchema.safeParse(body);

    if (!parsedBody.success) {
      await logPublicApiRequest({ context, apiKeyId, status: 400, errorCode: 'validation_error' });
      return publicApiError(
        context,
        'validation_error',
        'Payload invalido',
        400,
        parsedBody.error.flatten().fieldErrors,
        { environment: auth.apiKey!.environment, rateLimit: auth.rateLimit }
      );
    }

    const idempotencyKey = request.headers.get('idempotency-key');
    if (!idempotencyKey) {
      return publicApiError(context, 'validation_error', 'El header idempotency-key es obligatorio', 400);
    }
    const idempotencyState = await readIdempotencyState(
      auth.apiKey!.id,
      idempotencyKey,
      body
    );

    if (idempotencyState?.conflictMessage) {
      await logPublicApiRequest({ context, apiKeyId, status: 409, errorCode: 'idempotency_conflict' });
      return publicApiError(context, 'idempotency_conflict', idempotencyState.conflictMessage, 409, undefined, {
        environment: auth.apiKey!.environment,
        rateLimit: auth.rateLimit,
      });
    }

    if (idempotencyState?.processing) {
      return publicApiError(context, 'idempotency_conflict', 'Una solicitud con esta clave sigue en proceso', 409);
    }

    if (idempotencyState?.cachedResponse) {
      await logPublicApiRequest({ context, apiKeyId, status: idempotencyState.cachedResponse.status });
      return publicApiCachedResponse(
        context,
        idempotencyState.cachedResponse.body,
        idempotencyState.cachedResponse.status,
        { environment: auth.apiKey!.environment, rateLimit: auth.rateLimit }
      );
    }

    const {
      sender_name,
      sender_phone,
      sender_document_type,
      sender_document_number,
      receiver_name,
      receiver_phone,
      receiver_document_type,
      receiver_document_number,
      destination_city,
      destination_country,
      amount,
      currency = 'XAF',
      notes,
    } = parsedBody.data;

    if (auth.apiKey!.environment === 'test') {
      const sandboxData = createSandboxAgentTransfer({
        amount: Number(amount),
        currency,
        receiverName: receiver_name,
        receiverPhone: receiver_phone,
        destinationCity: destination_city,
      });
      const responseBody = {
        success: true,
        data: sandboxData,
        request_id: context.requestId,
      };

      await persistIdempotencyResponse(auth.apiKey!.id, idempotencyState, 201, responseBody);
      await logPublicApiRequest({ context, apiKeyId, status: 201 });
      return publicApiSuccess(context, sandboxData, {
        status: 201,
        environment: auth.apiKey!.environment,
        rateLimit: auth.rateLimit,
      });
    }

    const adminClient = createAdminClient();
    const screening = await screenAgentTransfer(adminClient, {
      agentId: user_id,
      senderName: sender_name,
      senderPhone: sender_phone,
      senderDocumentType: sender_document_type,
      senderDocumentNumber: sender_document_number,
      receiverName: receiver_name,
      amount: Number(amount),
      channel: 'external_api',
    });
    if (!screening.ok) {
      // Nada se creó: la misma clave sirve tras corregir la solicitud.
      await releaseIdempotencyKey(auth.apiKey!.id, idempotencyState);
      const errorCode = screening.status === 400 ? 'validation_error' : 'business_rule_failed';
      await logPublicApiRequest({ context, apiKeyId, status: screening.status, errorCode });
      return publicApiError(context, errorCode, screening.error, screening.status, { reason: screening.code }, {
        environment: auth.apiKey!.environment,
        rateLimit: auth.rateLimit,
      });
    }

    const transferCode = generateTransferCode();
    const registeredReceiver = await findRegisteredClientByPhone(adminClient, receiver_phone);

    let operationResult: Awaited<ReturnType<typeof createAgentTransferOperation>>;
    try {
      operationResult = await createAgentTransferOperation({
        agentId: user_id,
        actorUserId: user_id,
        transferCode,
        senderName: sender_name,
        senderPhone: sender_phone,
        senderDocumentType: sender_document_type,
        senderDocumentNumber: sender_document_number,
        receiverName: receiver_name,
        receiverPhone: receiver_phone,
        receiverDocumentType: receiver_document_type,
        receiverDocumentNumber: receiver_document_number,
        destinationCity: destination_city,
        destinationCountry: destination_country,
        amount: Number(amount),
        currency,
        notes,
        receiverUserId: registeredReceiver?.id ?? null,
      });
    } catch (operationError) {
      await releaseIdempotencyKeyAfterRejection(auth.apiKey!.id, idempotencyState, operationError);
      throw operationError;
    }
    const { transfer } = operationResult;

    await recordAgentTransferSignals(adminClient, {
      agentId: user_id,
      transferId: (transfer as { id: string }).id,
      senderName: sender_name,
      senderPhone: sender_phone,
      amount: Number(amount),
      channel: 'external_api',
    });

    // El estado lo decide la operación, no esta ruta: un envío a un beneficiario
    // con cuenta nace `completed` porque se liquida contra su billetera, y
    // anunciarlo como `available_for_pickup` mandaría al integrador (y a su
    // usuario) a una ventanilla donde ya no hay nada que cobrar.
    const settledStatus = String((transfer as { status?: string }).status || 'available_for_pickup');
    const responseBody = {
      success: true,
      data: {
        transfer_id: (transfer as { id: string }).id,
        transfer_code: transferCode,
        amount,
        currency,
        receiver_name,
        receiver_phone,
        destination_city,
        status: settledStatus,
        settled_to_wallet: Boolean((transfer as { receiver_user_id?: string }).receiver_user_id),
        created_at: (transfer as { created_at: string }).created_at,
      },
      request_id: context.requestId,
    };

    try {
      await emitWebhookEvent(
        {
          eventType: 'transfer.created',
          ownerUserId: user_id,
          payload: {
            transfer_id: (transfer as { id: string }).id,
            transfer_code: transferCode,
            amount: Number(amount),
            currency,
            status: settledStatus,
            sender_name,
            sender_phone,
            receiver_name,
            receiver_phone,
            destination_city,
            destination_country: destination_country ?? null,
            source: 'external_api',
          },
        }
      );
    } catch (webhookError) {
      console.error('Webhook dispatch failed after external transfer creation:', webhookError);
    }

    await persistIdempotencyResponse(auth.apiKey!.id, idempotencyState, 201, responseBody);
    await logPublicApiRequest({ context, apiKeyId, status: 201 });

    return publicApiSuccess(context, responseBody.data, {
      status: 201,
      environment: auth.apiKey!.environment,
      rateLimit: auth.rateLimit,
    });

  } catch (error) {
    console.error('API Transfer Error:', error);
    if (error instanceof Error && error.message) {
      const message = toPublicBusinessErrorMessage(error);
      if (message === 'La operacion no pudo completarse') {
        await logPublicApiRequest({ context, apiKeyId, status: 500, errorCode: 'internal_error' });
        return publicApiError(context, 'internal_error', 'Error interno del servidor', 500, undefined, {
          environment: apiEnvironment,
        });
      }

      await logPublicApiRequest({ context, apiKeyId, status: 400, errorCode: 'business_rule_failed' });
      return publicApiError(
        context,
        'business_rule_failed',
        message,
        400,
        undefined,
        { environment: apiEnvironment }
      );
    }
    await logPublicApiRequest({ context, apiKeyId, status: 500, errorCode: 'internal_error' });
    return publicApiError(context, 'internal_error', 'Error interno del servidor', 500, undefined, {
      environment: apiEnvironment,
    });
  }
}

