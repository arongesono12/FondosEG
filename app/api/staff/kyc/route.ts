import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { AuthzError, requireProfile, requireRole } from '@/lib/server/authz';

/** Verificaciones pendientes de revisión, las más antiguas primero. */
export async function GET() {
  try {
    const profile = await requireProfile();
    requireRole(profile, 'admin');

    const adminClient = createAdminClient();
    const { data, error } = await adminClient
      .from('users')
      .select('id, name, email, phone, role, kyc_level, kyc_status, kyc_document_type, kyc_document_last4, date_of_birth, nationality, address, kyc_submitted_at')
      .eq('kyc_status', 'pending')
      .order('kyc_submitted_at', { ascending: true })
      .limit(100);

    if (error) {
      return NextResponse.json({ error: 'La verificación de identidad todavía no está habilitada en la base de datos.' }, { status: 503 });
    }
    return NextResponse.json({ requests: data ?? [] });
  } catch (error) {
    if (error instanceof AuthzError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('[GET /api/staff/kyc]', error);
    return NextResponse.json({ error: 'No se pudieron cargar las verificaciones.' }, { status: 500 });
  }
}

const decisionSchema = z.discriminatedUnion('decision', [
  z.object({ userId: z.string().uuid(), decision: z.literal('approve'), level: z.union([z.literal(1), z.literal(2)]) }),
  z.object({ userId: z.string().uuid(), decision: z.literal('reject'), reason: z.string().trim().min(5).max(300) }),
]);

/** Aprueba (nivel 1 o 2) o rechaza una verificación. Queda registrado quién y cuándo. */
export async function PATCH(request: NextRequest) {
  try {
    const profile = await requireProfile();
    requireRole(profile, 'admin');

    const parsed = decisionSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Decisión no válida.' }, { status: 400 });
    }
    const input = parsed.data;
    if (input.userId === profile.id) {
      return NextResponse.json({ success: false, error: 'No puedes revisar tu propia verificación.' }, { status: 403 });
    }

    const now = new Date().toISOString();
    const update =
      input.decision === 'approve'
        ? { kyc_status: 'verified', kyc_level: input.level, is_verified: true, kyc_rejection_reason: null }
        : { kyc_status: 'rejected', kyc_level: 0, is_verified: false, kyc_rejection_reason: input.reason };

    const adminClient = createAdminClient();
    const { data, error } = await adminClient
      .from('users')
      .update({ ...update, kyc_reviewed_at: now, kyc_reviewed_by: profile.id, updated_at: now })
      .eq('id', input.userId)
      .select('id')
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json({ success: false, error: 'No se pudo guardar la decisión.' }, { status: error ? 500 : 404 });
    }

    await adminClient.from('activity_logs').insert({
      user_id: profile.id,
      action: input.decision === 'approve' ? 'kyc_approved' : 'kyc_rejected',
      entity_type: 'user',
      entity_id: input.userId,
      metadata: input.decision === 'approve' ? { level: input.level } : { reason: input.reason },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof AuthzError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    }
    console.error('[PATCH /api/staff/kyc]', error);
    return NextResponse.json({ success: false, error: 'No se pudo guardar la decisión.' }, { status: 500 });
  }
}
