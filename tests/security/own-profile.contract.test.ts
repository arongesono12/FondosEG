import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('/api/me solo entrega nombre y teléfono de la cuenta de la sesión', async () => {
  const source = await readFile(new URL('../../app/api/me/route.ts', import.meta.url), 'utf8');

  assert.match(source, /await requireProfile\(\)/);
  assert.match(source, /private, no-store/);
  // Sin parámetros ni consultas propias no hay forma de pedir otra cuenta.
  assert.match(source, /export async function GET\(\)/);
  assert.doesNotMatch(source, /searchParams|createAdminClient|\.from\(/);
  assert.doesNotMatch(source, /document_number|\.\.\.profile|email/);
});
