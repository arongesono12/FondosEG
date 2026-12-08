import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { AuthzError, requireProfile } from '@/lib/server/authz';
import {
  KYC_LEVEL_LABELS,
  TRANSFER_LIMITS_XAF,
  normalizeKycLevel,
  validateKycSubmission,
  type KycStatus,
} from '@/lib/compliance-rules';
import {
  DataEncryptionConfigError,
  encryptPersonalField,
  hashDocument,
  recordComplianceAlerts,
} from '@/lib/server/kyc';

const KYC_COLUMNS =
  'id, kyc_level, kyc_status, kyc_document_type, kyc_document_last4, kyc_submitted_at, kyc_reviewed_at, kyc_rejection_reason';

/** Estado de verificación del usuario y límites que le corresponden. */
export async function GET() {
  try {
    const profile = await requireProfile();
    const adminClient = createAdminClient();
    const { data, error } = await adminClient.from('users').select(KYC_COLUMNS).eq('id', profile.id).maybeSingle();

    if (error) {
      return NextResponse.json(
        { error: 'La verificación de identidad todavía no está habilitada en la base de datos.' },
        { status: 503 }
      );
    }

    const level = normalizeKycLevel(data?.kyc_level);
    return NextResponse.json({
      level,
      levelLabel: KYC_LEVEL_LABELS[level],
      status: (data?.kyc_status as KycStatus | undefined) ?? 'unverified',
      documentType: data?.kyc_document_type ?? null,
      documentLast4: data?.kyc_document_last4 ?? null,
      submittedAt: data?.kyc_submitted_at ?? null,
      reviewedAt: data?.kyc_reviewed_at ?? null,
      rejectionReason: data?.kyc_rejection_reason ?? null,
      limits: TRANSFER_LIMITS_XAF[level],
    });
  } catch (error) {
    if (error instanceof AuthzError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('[GET /api/kyc]', error);
    return NextResponse.json({ error: 'No se pudo consultar la verificación.' }, { status: 500 });
  }
}

/** El cliente envía sus datos de identidad; quedan pendientes de revisión. */
export async function POST(request: NextRequest) {
  try {
    const profile = await requireProfile();
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const validation = validateKycSubmission({
      documentType: body.document_type,
      documentNumber: body.document_number,
      dateOfBirth: body.date_of_birth,
      nationality: body.nationality,
      address: body.address,
    });
    if (!validation.ok) {
      return NextResponse.json({ success: false, error: validation.error }, { status: 400 });
    }

    const adminClient = createAdminClient();
    const { data: current, error: currentError } = await adminClient
      .from('users')
      .select('kyc_status')
      .eq('id', profile.id)
      .maybeSingle();
    if (currentError) {
      return NextResponse.json(
        { success: false, error: 'La verificación de identidad todavía no está habilitada en la base de datos.' },
        { status: 503 }
      );
    }
    if (current?.kyc_status === 'pending') {
      return NextResponse.json(
        { success: false, error: 'Ya tienes una verificación en revisión. Te avisaremos cuando termine.' },
        { status: 409 }
      );
    }

    const { documentType, documentNumber, dateOfBirth, nationality, address } = validation.value;
    const documentHash = hashDocument(documentType, documentNumber);

    const { error: updateError } = await adminClient
      .from('users')
      .update({
        kyc_status: 'pending',
        kyc_document_type: documentType,
        kyc_document_number_encrypted: encryptPersonalField(documentNumber),
        kyc_document_hash: documentHash,
        kyc_document_last4: documentNumber.slice(-4),
        date_of_birth: dateOfBirth,
        nationality,
        address,
        kyc_submitted_at: new Date().toISOString(),
        kyc_rejection_reason: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', profile.id);

    if (updateError) {
      console.error('[POST /api/kyc] update', updateError);
      return NextResponse.json({ success: false, error: 'No se pudo guardar la verificación.' }, { status: 500 });
    }

    // El mismo documento en otra cuenta es señal de suplantación o de cuentas
    // pantalla: no se rechaza aquí, se lleva a revisión.
    const { data: duplicates } = await adminClient
      .from('users')
      .select('id')
      .eq('kyc_document_hash', documentHash)
      .neq('id', profile.id)
      .limit(5);
    if (duplicates && duplicates.length > 0) {
      await recordComplianceAlerts(adminClient, [
        {
          userId: profile.id,
          subjectName: profile.name,
          subjectPhone: profile.phone,
          rule: 'duplicate_document',
          severity: 'review',
          description: 'El documento de identidad ya figura en otra cuenta.',
          entityType: 'user',
          entityId: profile.id,
          details: { other_user_ids: duplicates.map((row) => row.id) },
        },
      ]);
    }

    return NextResponse.json({ success: true, status: 'pending' });
  } catch (error) {
    if (error instanceof AuthzError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    }
    if (error instanceof DataEncryptionConfigError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 503 });
    }
    console.error('[POST /api/kyc]', error);
    return NextResponse.json({ success: false, error: 'No se pudo guardar la verificación.' }, { status: 500 });
  }
}
