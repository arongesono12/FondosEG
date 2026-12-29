import { NextRequest, NextResponse } from 'next/server';
import { requireProfile, requireRole } from '@/lib/server/authz';
import { consumePublicEndpointRateLimit, readLimitedJson } from '@/lib/server/public-endpoint-security';
import { handleRouteError } from '@/lib/server/route-error';
import { lookupWalletRecipient } from '@/services/wallet-transfer';

export async function POST(request: NextRequest) {
  try {
    const profile = await requireProfile();
    requireRole(profile, 'cliente');
    const limit = await consumePublicEndpointRateLimit(request, 'wallet-recipient:' + profile.id, 10, 10);
    if (!limit.allowed) {
      return NextResponse.json({ error: 'Demasiadas búsquedas. Espera unos minutos.' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } });
    }
    const body = await readLimitedJson(request, 256).catch(() => null);
    if (typeof body?.phone !== 'string' || !/^\+?\d{7,15}$/.test(body.phone)) {
      return NextResponse.json({ error: 'Escribe el teléfono completo.' }, { status: 400 });
    }
    const recipient = await lookupWalletRecipient(profile.id, body.phone.replace(/^\+/, ''));
    return NextResponse.json({ recipient }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    return handleRouteError(error, 'POST /api/wallet-transfer/recipient');
  }
}
