import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import {
  AML_LARGE_AMOUNT_XAF,
  TRANSFER_LIMITS_XAF,
  evaluateAmlSignals,
  evaluateTransferLimits,
  getLimitWindows,
  maskDocumentNumber,
  normalizeKycLevel,
  normalizePersonName,
  validateKycSubmission,
} from '../../lib/compliance-rules.ts';
import { legalDocuments } from '../../lib/legal-content.ts';

const root = new URL('../../', import.meta.url);
const load = (path: string) => readFile(new URL(path, root), 'utf8');

test('un cliente sin verificar no puede enviar dinero', () => {
  const result = evaluateTransferLimits({ kycLevel: 0, amount: 1, sentToday: 0, sentThisMonth: 0 });
  assert.equal(result.ok, false);
  assert.equal(!result.ok && result.reason, 'kyc_required');
});

test('los límites se aplican por operación, día y mes', () => {
  const limits = TRANSFER_LIMITS_XAF[1];
  assert.equal(evaluateTransferLimits({ kycLevel: 1, amount: limits.perOperation, sentToday: 0, sentThisMonth: 0 }).ok, true);

  const perOp = evaluateTransferLimits({ kycLevel: 1, amount: limits.perOperation + 1, sentToday: 0, sentThisMonth: 0 });
  assert.equal(!perOp.ok && perOp.reason, 'per_operation');

  const daily = evaluateTransferLimits({ kycLevel: 1, amount: 100_000, sentToday: limits.daily - 50_000, sentThisMonth: 0 });
  assert.equal(!daily.ok && daily.reason, 'daily');
  assert.match(!daily.ok ? daily.message : '', /50\D?000 XAF/);

  const monthly = evaluateTransferLimits({ kycLevel: 1, amount: 100_000, sentToday: 0, sentThisMonth: limits.monthly });
  assert.equal(!monthly.ok && monthly.reason, 'monthly');
});

test('el nivel 2 amplía los límites del nivel 1', () => {
  assert.ok(TRANSFER_LIMITS_XAF[2].perOperation > TRANSFER_LIMITS_XAF[1].perOperation);
  assert.equal(evaluateTransferLimits({ kycLevel: 2, amount: 1_000_000, sentToday: 0, sentThisMonth: 0 }).ok, true);
});

test('un nivel desconocido o ausente cuenta como sin verificar', () => {
  assert.equal(normalizeKycLevel(undefined), 0);
  assert.equal(normalizeKycLevel('3'), 0);
  assert.equal(normalizeKycLevel('2'), 2);
});

test('las ventanas de límite empiezan a medianoche y el día 1 en UTC', () => {
  const { dayStart, monthStart } = getLimitWindows(new Date('2026-12-08T15:30:00Z'));
  assert.equal(dayStart.toISOString(), '2026-12-08T00:00:00.000Z');
  assert.equal(monthStart.toISOString(), '2026-12-01T00:00:00.000Z');
});

test('señales AML: importe elevado, velocidad y fraccionamiento', () => {
  assert.deepEqual(evaluateAmlSignals({ amount: 1000, recentAmounts24h: [] }), []);

  const large = evaluateAmlSignals({ amount: AML_LARGE_AMOUNT_XAF, recentAmounts24h: [] });
  assert.deepEqual(large.map((signal) => signal.rule), ['large_amount']);

  const velocity = evaluateAmlSignals({ amount: 1000, recentAmounts24h: Array(9).fill(1000) });
  assert.ok(velocity.some((signal) => signal.rule === 'high_velocity'));

  const structuring = evaluateAmlSignals({ amount: 240_000, recentAmounts24h: [245_000, 230_000], perOperationLimit: 250_000 });
  assert.ok(structuring.some((signal) => signal.rule === 'possible_structuring'));
  assert.ok(structuring.every((signal) => signal.severity === 'review'));
});

test('los nombres se comparan sin acentos, mayúsculas ni orden', () => {
  assert.equal(normalizePersonName('Obiang  NGUEMA, José'), normalizePersonName('jose obiang nguema'));
});

test('la verificación exige documento válido, mayoría de edad y domicilio', () => {
  const base = { documentType: 'dni', documentNumber: 'ab-12345', dateOfBirth: '1990-05-01', nationality: 'Ecuatoguineana', address: 'Calle Nkrumah, Malabo' };
  const ok = validateKycSubmission(base);
  assert.equal(ok.ok, true);
  assert.equal(ok.ok && ok.value.documentNumber, 'AB-12345');

  assert.equal(validateKycSubmission({ ...base, documentType: 'carnet_club' }).ok, false);
  assert.equal(validateKycSubmission({ ...base, documentNumber: '1' }).ok, false);
  assert.equal(validateKycSubmission({ ...base, dateOfBirth: '2015-01-01', now: new Date('2026-12-08') }).ok, false);
  assert.equal(validateKycSubmission({ ...base, address: '' }).ok, false);
});

test('el documento se muestra enmascarado', () => {
  assert.equal(maskDocumentNumber('AB123456'), '••••3456');
});

test('el envío entre billeteras aplica verificación, límites y sanciones antes de liquidar', async () => {
  const service = await load('services/wallet-transfer.ts');
  const preflight = service.indexOf('runWalletTransferPreflight(');
  const settle = service.indexOf('createWalletTransferSettledOperation({');
  assert.ok(preflight > 0 && preflight < settle, 'los controles deben ir antes de mover dinero');
  assert.match(service, /'kyc_required'/);
  assert.match(service, /'compliance_blocked'/);
  // El mensaje de bloqueo no revela que hay una revisión de sanciones.
  assert.doesNotMatch(service, /error: '[^']*sanci/i);
});

test('los envíos de gestor exigen el documento del ordenante', async () => {
  const external = await load('app/api/external/transfer/route.ts');
  assert.match(external, /sender_document_number: z\.string\(\)\.trim\(\)\.min\(1/);
  assert.match(external, /screenAgentTransfer\(/);
  const dashboard = await load('app/api/transfers/route.ts');
  assert.match(dashboard, /screenAgentTransfer\(/);
});

test('la migración conserva los registros de cumplimiento 10 años', async () => {
  const migration = await load('supabase/migrations/20261208_kyc_limits_aml.sql');
  assert.match(migration, /BEFORE DELETE ON public\.compliance_events/);
  assert.match(migration, /BEFORE TRUNCATE ON public\.compliance_events/);
  assert.match(migration, /BEFORE DELETE ON public\.users/);
  assert.match(migration, /kyc_document_number_encrypted/);
  const reset = await load('supabase/reset_transactional_data.sql');
  assert.match(reset, /Vaciado bloqueado/);
});

test('los textos legales citan Clerk y la conservación de 10 años', () => {
  const privacy = JSON.stringify(legalDocuments.privacidad);
  const cookies = JSON.stringify(legalDocuments.cookies);
  const terms = JSON.stringify(legalDocuments.terminos);
  assert.doesNotMatch(privacy, /autenticación gestionados por Supabase/);
  assert.match(privacy, /Clerk/);
  assert.match(privacy, /10 años/);
  assert.match(privacy, /secreto profesional/);
  assert.match(cookies, /__session/);
  assert.doesNotMatch(cookies, /Sesión Supabase/);
  assert.match(terms, /no es una entidad de crédito/);
  assert.match(terms, /Cierre de cuenta/);
  assert.match(terms, /un mes de antelación/);
});

test('el SMS de saldo bajo usa la divisa de la plataforma', async () => {
  const sms = await load('services/sms.ts');
  assert.doesNotMatch(sms, /\bEUR\b/);
});
