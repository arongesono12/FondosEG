/**
 * Reglas de cumplimiento sin dependencias de servidor: niveles de
 * verificación (KYC), límites por nivel y señales de alerta AML.
 *
 * Son funciones puras para poder probarlas sin base de datos y usarlas igual
 * en el panel (para explicar un límite) y en el servidor (para aplicarlo).
 *
 * Las cifras son valores de partida. Deben confirmarse con el proveedor de
 * pagos autorizado y la asesoría legal antes de operar con dinero real
 * (Reglamento 04/18/CEMAC/UMAC/COBAC y Reglamento 02/24/CEMAC/UMAC/CM).
 */

export type KycLevel = 0 | 1 | 2;
export type KycStatus = 'unverified' | 'pending' | 'verified' | 'rejected';

export const KYC_LEVEL_LABELS: Record<KycLevel, string> = {
  0: 'Sin verificar',
  1: 'Verificación básica',
  2: 'Verificación completa',
};

export const KYC_STATUS_LABELS: Record<KycStatus, string> = {
  unverified: 'Sin verificar',
  pending: 'En revisión',
  verified: 'Verificada',
  rejected: 'Rechazada',
};

export const KYC_DOCUMENT_TYPES = [
  { value: 'dni', label: 'Documento nacional de identidad' },
  { value: 'pasaporte', label: 'Pasaporte' },
  { value: 'permiso_residencia', label: 'Permiso de residencia' },
] as const;

export type KycDocumentType = (typeof KYC_DOCUMENT_TYPES)[number]['value'];

export interface TransferLimits {
  perOperation: number;
  daily: number;
  monthly: number;
}

/** Límites en XAF por nivel. El nivel 0 no puede enviar dinero. */
export const TRANSFER_LIMITS_XAF: Record<KycLevel, TransferLimits> = {
  0: { perOperation: 0, daily: 0, monthly: 0 },
  1: { perOperation: 250_000, daily: 500_000, monthly: 2_000_000 },
  2: { perOperation: 5_000_000, daily: 10_000_000, monthly: 50_000_000 },
};

/** Importe a partir del cual toda operación genera una alerta para revisión. */
export const AML_LARGE_AMOUNT_XAF = 5_000_000;
/** Operaciones en 24 h a partir de las cuales se señala velocidad anómala. */
export const AML_VELOCITY_COUNT_24H = 10;
/** Una operación «justo por debajo» es la que supera este porcentaje del límite. */
const STRUCTURING_NEAR_LIMIT_RATIO = 0.9;
const STRUCTURING_MIN_OPERATIONS = 3;

export function normalizeKycLevel(value: unknown): KycLevel {
  const level = Number(value);
  return level === 1 || level === 2 ? level : 0;
}

export type LimitCheck =
  | { ok: true; limits: TransferLimits }
  | {
      ok: false;
      reason: 'kyc_required' | 'per_operation' | 'daily' | 'monthly';
      message: string;
      limits: TransferLimits;
    };

function formatXaf(amount: number): string {
  return `${new Intl.NumberFormat('es-GQ', { maximumFractionDigits: 0 }).format(amount)} XAF`;
}

/**
 * Comprueba si un envío cabe en los límites del nivel de verificación.
 * `sentToday` y `sentThisMonth` no incluyen el importe que se va a enviar.
 */
export function evaluateTransferLimits(input: {
  kycLevel: KycLevel;
  amount: number;
  sentToday: number;
  sentThisMonth: number;
}): LimitCheck {
  const limits = TRANSFER_LIMITS_XAF[input.kycLevel];

  if (input.kycLevel === 0) {
    return {
      ok: false,
      reason: 'kyc_required',
      message: 'Verifica tu identidad en tu perfil antes de enviar dinero.',
      limits,
    };
  }

  if (input.amount > limits.perOperation) {
    return {
      ok: false,
      reason: 'per_operation',
      message: `Tu nivel de verificación permite envíos de hasta ${formatXaf(limits.perOperation)} por operación.`,
      limits,
    };
  }

  if (input.sentToday + input.amount > limits.daily) {
    const remaining = Math.max(0, limits.daily - input.sentToday);
    return {
      ok: false,
      reason: 'daily',
      message: `Superarías tu límite diario de ${formatXaf(limits.daily)}. Hoy puedes enviar ${formatXaf(remaining)} más.`,
      limits,
    };
  }

  if (input.sentThisMonth + input.amount > limits.monthly) {
    const remaining = Math.max(0, limits.monthly - input.sentThisMonth);
    return {
      ok: false,
      reason: 'monthly',
      message: `Superarías tu límite mensual de ${formatXaf(limits.monthly)}. Este mes puedes enviar ${formatXaf(remaining)} más.`,
      limits,
    };
  }

  return { ok: true, limits };
}

/** Inicio del día y del mes en UTC, para sumar lo ya enviado. */
export function getLimitWindows(now: Date): { dayStart: Date; monthStart: Date } {
  const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  return { dayStart, monthStart };
}

export type AmlRuleCode = 'large_amount' | 'high_velocity' | 'possible_structuring' | 'sanctions_match';
export type AmlSeverity = 'review' | 'block';

export interface AmlSignal {
  rule: AmlRuleCode;
  severity: AmlSeverity;
  description: string;
  details: Record<string, unknown>;
}

/**
 * Señales AML de una operación nueva frente al historial reciente del mismo
 * emisor. No bloquean: crean alertas para que una persona las revise.
 */
export function evaluateAmlSignals(input: {
  amount: number;
  /** Operaciones del emisor en las últimas 24 h, sin la actual. */
  recentAmounts24h: number[];
  perOperationLimit?: number;
}): AmlSignal[] {
  const signals: AmlSignal[] = [];

  if (input.amount >= AML_LARGE_AMOUNT_XAF) {
    signals.push({
      rule: 'large_amount',
      severity: 'review',
      description: `Operación igual o superior a ${formatXaf(AML_LARGE_AMOUNT_XAF)}.`,
      details: { amount: input.amount, threshold: AML_LARGE_AMOUNT_XAF },
    });
  }

  const count24h = input.recentAmounts24h.length + 1;
  if (count24h >= AML_VELOCITY_COUNT_24H) {
    signals.push({
      rule: 'high_velocity',
      severity: 'review',
      description: `${count24h} operaciones del mismo emisor en 24 horas.`,
      details: { operations_24h: count24h, threshold: AML_VELOCITY_COUNT_24H },
    });
  }

  if (input.perOperationLimit && input.perOperationLimit > 0) {
    const nearLimit = input.perOperationLimit * STRUCTURING_NEAR_LIMIT_RATIO;
    const nearOps = [...input.recentAmounts24h, input.amount].filter(
      (value) => value >= nearLimit && value <= input.perOperationLimit!
    );
    if (nearOps.length >= STRUCTURING_MIN_OPERATIONS) {
      signals.push({
        rule: 'possible_structuring',
        severity: 'review',
        description: `${nearOps.length} operaciones en 24 horas justo por debajo del límite por operación.`,
        details: {
          operations_near_limit: nearOps.length,
          per_operation_limit: input.perOperationLimit,
          total: nearOps.reduce((sum, value) => sum + value, 0),
        },
      });
    }
  }

  return signals;
}

/** Normaliza un nombre para compararlo con listas de sanciones. */
export function normalizePersonName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .sort()
    .join(' ');
}

/** Valida los datos de identidad que un cliente envía para su verificación. */
export function validateKycSubmission(input: {
  documentType?: unknown;
  documentNumber?: unknown;
  dateOfBirth?: unknown;
  nationality?: unknown;
  address?: unknown;
  now?: Date;
}):
  | { ok: true; value: { documentType: KycDocumentType; documentNumber: string; dateOfBirth: string; nationality: string; address: string } }
  | { ok: false; error: string } {
  const documentType = String(input.documentType ?? '');
  if (!KYC_DOCUMENT_TYPES.some((type) => type.value === documentType)) {
    return { ok: false, error: 'Selecciona un tipo de documento válido.' };
  }

  const documentNumber = String(input.documentNumber ?? '').trim().toUpperCase();
  if (!/^[A-Z0-9-]{4,30}$/.test(documentNumber)) {
    return { ok: false, error: 'El número de documento debe tener entre 4 y 30 letras o cifras.' };
  }

  const dateOfBirth = String(input.dateOfBirth ?? '');
  const birth = /^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) ? new Date(`${dateOfBirth}T00:00:00Z`) : null;
  if (!birth || Number.isNaN(birth.getTime())) {
    return { ok: false, error: 'Indica tu fecha de nacimiento.' };
  }
  const now = input.now ?? new Date();
  const adultCutoff = new Date(Date.UTC(now.getUTCFullYear() - 18, now.getUTCMonth(), now.getUTCDate()));
  if (birth > adultCutoff) {
    return { ok: false, error: 'Debes ser mayor de edad para verificar una cuenta de pagos.' };
  }

  const nationality = String(input.nationality ?? '').trim();
  if (nationality.length < 2 || nationality.length > 60) {
    return { ok: false, error: 'Indica tu nacionalidad.' };
  }

  const address = String(input.address ?? '').trim();
  if (address.length < 5 || address.length > 200) {
    return { ok: false, error: 'Indica tu domicilio completo.' };
  }

  return { ok: true, value: { documentType: documentType as KycDocumentType, documentNumber, dateOfBirth, nationality, address } };
}

/** Muestra sólo los cuatro últimos caracteres de un documento. */
export function maskDocumentNumber(documentNumber: string): string {
  const clean = documentNumber.trim();
  if (clean.length <= 4) return '••••';
  return `${'•'.repeat(Math.min(8, clean.length - 4))}${clean.slice(-4)}`;
}
