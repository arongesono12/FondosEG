import { createCipheriv, createHmac, randomBytes } from 'crypto';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  evaluateAmlSignals,
  evaluateTransferLimits,
  getLimitWindows,
  normalizeKycLevel,
  normalizePersonName,
  type AmlSignal,
  type KycLevel,
  type LimitCheck,
} from '@/lib/compliance-rules';

type AdminClient = ReturnType<typeof createAdminClient>;

/**
 * Falta o es inválida `DATA_ENCRYPTION_KEY`. Sin ella no se guardan números de
 * documento: guardarlos en claro es justo lo que esta pieza evita.
 */
export class DataEncryptionConfigError extends Error {
  constructor() {
    super(
      'La verificación de identidad no está configurada en este servidor: falta DATA_ENCRYPTION_KEY ' +
        '(32 bytes aleatorios, p. ej. `openssl rand -hex 32`). Avisa al administrador de la plataforma.'
    );
    this.name = 'DataEncryptionConfigError';
  }
}

function readDataKey(): Buffer {
  const raw = process.env.DATA_ENCRYPTION_KEY?.trim();
  if (!raw) throw new DataEncryptionConfigError();
  if (/^[0-9a-fA-F]{64}$/.test(raw)) return Buffer.from(raw, 'hex');
  const asBase64 = Buffer.from(raw, 'base64');
  if (asBase64.length === 32) return asBase64;
  throw new DataEncryptionConfigError();
}

/** AES-256-GCM. Formato: `iv.tag.payload` en base64. */
export function encryptPersonalField(value: string): string {
  const key = readDataKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return [iv.toString('base64'), cipher.getAuthTag().toString('base64'), encrypted.toString('base64')].join('.');
}

/** Huella estable de un documento para detectar duplicados sin descifrar. */
export function hashDocument(documentType: string, documentNumber: string): string {
  return createHmac('sha256', readDataKey())
    .update(`${documentType}:${documentNumber.trim().toUpperCase()}`)
    .digest('hex');
}

export interface ComplianceAlertInput {
  userId: string | null;
  subjectName?: string | null;
  subjectPhone?: string | null;
  rule: string;
  severity: 'review' | 'block';
  description: string;
  entityType?: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
}

/** Inserta alertas para revisión. Un fallo se registra pero no deshace el pago. */
export async function recordComplianceAlerts(adminClient: AdminClient, alerts: ComplianceAlertInput[]) {
  if (alerts.length === 0) return;
  const { error } = await adminClient.from('compliance_alerts').insert(
    alerts.map((alert) => ({
      user_id: alert.userId,
      subject_name: alert.subjectName ?? null,
      subject_phone: alert.subjectPhone ?? null,
      rule_code: alert.rule,
      severity: alert.severity,
      description: alert.description,
      entity_type: alert.entityType ?? null,
      entity_id: alert.entityId ?? null,
      details: alert.details ?? {},
    }))
  );
  if (error) {
    console.error('No se pudieron registrar las alertas de cumplimiento:', error);
  }
}

export interface SanctionsHit {
  name: string;
  source: string;
  listReference: string | null;
}

/**
 * Compara nombres con las listas de sanciones cargadas. Coincidencia exacta
 * sobre el nombre normalizado (sin acentos, minúsculas, palabras ordenadas).
 * Es un mínimo: en producción debe sustituirse o completarse con un proveedor
 * de cribado con coincidencia aproximada y listas actualizadas.
 */
export async function screenNamesAgainstSanctions(adminClient: AdminClient, names: string[]): Promise<SanctionsHit[]> {
  const normalized = [...new Set(names.map(normalizePersonName).filter(Boolean))];
  if (normalized.length === 0) return [];

  const { data, error } = await adminClient
    .from('sanctions_list_entries')
    .select('full_name, normalized_name, source, list_reference')
    .in('normalized_name', normalized);

  if (error) {
    // Sin la tabla no se puede cribar: se trata como error para no dejar
    // pasar operaciones que deberían haberse comprobado.
    throw new Error(`No se pudo consultar la lista de sanciones: ${error.message}`);
  }

  return (data ?? []).map((row) => ({
    name: String(row.full_name),
    source: String(row.source),
    listReference: row.list_reference ? String(row.list_reference) : null,
  }));
}

interface SenderTotals {
  sentToday: number;
  sentThisMonth: number;
  recentAmounts24h: number[];
}

/** Lo que el cliente ya ha enviado hoy, este mes y en las últimas 24 h. */
export async function getWalletSenderTotals(adminClient: AdminClient, senderId: string, now = new Date()): Promise<SenderTotals> {
  const { dayStart, monthStart } = getLimitWindows(now);
  const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const since = last24h < monthStart ? last24h : monthStart;

  const { data, error } = await adminClient
    .from('wallet_transfers')
    .select('amount, status, created_at')
    .eq('sender_id', senderId)
    .gte('created_at', since.toISOString())
    .in('status', ['pending', 'confirmed']);

  if (error) {
    throw new Error(`No se pudieron calcular los límites de envío: ${error.message}`);
  }

  const totals: SenderTotals = { sentToday: 0, sentThisMonth: 0, recentAmounts24h: [] };
  for (const row of data ?? []) {
    const amount = Number(row.amount) || 0;
    const createdAt = new Date(String(row.created_at));
    if (createdAt >= monthStart) totals.sentThisMonth += amount;
    if (createdAt >= dayStart) totals.sentToday += amount;
    if (createdAt >= last24h) totals.recentAmounts24h.push(amount);
  }
  return totals;
}

export interface WalletPreflight {
  limitCheck: LimitCheck;
  kycLevel: KycLevel;
  sanctionsHits: SanctionsHit[];
  /** Se calculan antes de liquidar y se registran después, con el id del envío. */
  amlSignals: AmlSignal[];
}

/**
 * Comprobaciones de cumplimiento previas a un envío entre billeteras:
 * verificación del emisor, límites por nivel, cribado de sanciones y señales
 * AML.
 */
export async function runWalletTransferPreflight(
  adminClient: AdminClient,
  params: { sender: { id: string; name: string; kyc_level?: unknown }; receiverName: string; amount: number }
): Promise<WalletPreflight> {
  const kycLevel = normalizeKycLevel(params.sender.kyc_level);
  const totals = await getWalletSenderTotals(adminClient, params.sender.id);
  const limitCheck = evaluateTransferLimits({
    kycLevel,
    amount: params.amount,
    sentToday: totals.sentToday,
    sentThisMonth: totals.sentThisMonth,
  });

  if (!limitCheck.ok) {
    return { limitCheck, kycLevel, sanctionsHits: [], amlSignals: [] };
  }

  const sanctionsHits = await screenNamesAgainstSanctions(adminClient, [params.sender.name, params.receiverName]);
  const amlSignals = evaluateAmlSignals({
    amount: params.amount,
    recentAmounts24h: totals.recentAmounts24h,
    perOperationLimit: limitCheck.limits.perOperation,
  });

  return { limitCheck, kycLevel, sanctionsHits, amlSignals };
}

/** Alerta de bloqueo por coincidencia con una lista de sanciones. */
export function sanctionsAlert(
  hits: SanctionsHit[],
  subject: { userId: string | null; name?: string | null; phone?: string | null },
  context: Record<string, unknown>
): ComplianceAlertInput {
  return {
    userId: subject.userId,
    subjectName: subject.name,
    subjectPhone: subject.phone,
    rule: 'sanctions_match',
    severity: 'block',
    description: `Coincidencia con lista de sanciones: ${hits.map((hit) => `${hit.name} (${hit.source})`).join(', ')}.`,
    details: { ...context, hits },
  };
}

/**
 * Controles de un envío en efectivo registrado por un gestor: el ordenante
 * debe quedar identificado con su documento, y ordenante y beneficiario se
 * criban contra las listas de sanciones antes de crear la orden.
 */
export async function screenAgentTransfer(
  adminClient: AdminClient,
  params: {
    agentId: string;
    senderName: string;
    senderPhone?: string | null;
    senderDocumentType?: string | null;
    senderDocumentNumber?: string | null;
    receiverName: string;
    amount: number;
    channel: string;
  }
): Promise<{ ok: true } | { ok: false; status: number; code: 'sender_document_required' | 'compliance_blocked'; error: string }> {
  if (!params.senderDocumentType?.trim() || !params.senderDocumentNumber?.trim()) {
    return {
      ok: false,
      status: 400,
      code: 'sender_document_required',
      error: 'El tipo y número de documento del ordenante son obligatorios para registrar un envío.',
    };
  }

  const hits = await screenNamesAgainstSanctions(adminClient, [params.senderName, params.receiverName]);
  if (hits.length > 0) {
    await recordComplianceAlerts(adminClient, [
      sanctionsAlert(
        hits,
        { userId: params.agentId, name: params.senderName, phone: params.senderPhone },
        { receiver_name: params.receiverName, amount: params.amount, channel: params.channel, registered_by: params.agentId }
      ),
    ]);
    return {
      ok: false,
      status: 422,
      code: 'compliance_blocked',
      error: 'No podemos procesar esta operación en este momento. Contacta con soporte.',
    };
  }

  return { ok: true };
}

/** Alerta por importe elevado de un envío ya creado por un gestor. */
export async function recordAgentTransferSignals(
  adminClient: AdminClient,
  params: { agentId: string; transferId: string; senderName: string; senderPhone?: string | null; amount: number; channel: string }
) {
  const signals = evaluateAmlSignals({ amount: params.amount, recentAmounts24h: [] }).filter(
    (signal) => signal.rule === 'large_amount'
  );
  await recordComplianceAlerts(
    adminClient,
    signals.map((signal) => ({
      userId: params.agentId,
      subjectName: params.senderName,
      subjectPhone: params.senderPhone,
      rule: signal.rule,
      severity: signal.severity,
      description: signal.description,
      entityType: 'agent_transfer',
      entityId: params.transferId,
      details: { ...signal.details, channel: params.channel },
    }))
  );
}
