import { NextResponse } from 'next/server';
import { requireProfile } from '@/lib/server/authz';
import { handleRouteError } from '@/lib/server/route-error';

/**
 * Datos con los que un cliente recibe dinero: los envíos entre billeteras se
 * abonan por el teléfono registrado. Siempre es la cuenta de la sesión; no
 * acepta identificadores para que nadie consulte el teléfono de otra persona.
 */
export async function GET() {
  try {
    const profile = await requireProfile();

    return NextResponse.json(
      { name: profile.name, phone: profile.phone?.trim() || null },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (err) {
    return handleRouteError(err, 'GET /api/me');
  }
}
