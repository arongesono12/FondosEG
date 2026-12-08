import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { AuthzError, requireProfile, requireRole } from '@/lib/server/authz';

const OPEN_STATUSES = ['open', 'reviewing', 'escalated'];

/**
 * Cola de alertas de cumplimiento. Por defecto, las que siguen abiertas;
 * con `?status=all`, también las cerradas (registro del art. 65).
 */
export async function GET(request: NextRequest) {
  try {
    const profile = await requireProfile();
    requireRole(profile, 'admin');

    const showAll = request.nextUrl.searchParams.get('status') === 'all';
    const adminClient = createAdminClient();
    let query = adminClient
      .from('compliance_alerts')
      .select('id, user_id, subject_name, subject_phone, rule_code, severity, status, entity_type, entity_id, description, details, reviewed_at, resolution_note, created_at')
      .order('created_at', { ascending: false })
      .limit(200);
    if (!showAll) query = query.in('status', OPEN_STATUSES);

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: 'Las alertas de cumplimiento todavía no están habilitadas en la base de datos.' }, { status: 503 });
    }
    return NextResponse.json({ alerts: data ?? [] });
  } catch (error) {
    if (error instanceof AuthzError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('[GET /api/staff/compliance-alerts]', error);
    return NextResponse.json({ error: 'No se pudieron cargar las alertas.' }, { status: 500 });
  }
}

const reviewSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(['reviewing', 'dismissed', 'escalated', 'reported']),
  note: z.string().trim().min(5, 'Explica la decisión').max(1000),
});

/**
 * Registra la revisión de una alerta. `reported` significa que se ha
 * comunicado a la ANIF; esa comunicación se hace fuera de la plataforma.
 */
export async function PATCH(request: NextRequest) {
  try {
    const profile = await requireProfile();
    requireRole(profile, 'admin');

    const parsed = reviewSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? 'Revisión no válida.';
      return NextResponse.json({ success: false, error: message }, { status: 400 });
    }

    const adminClient = createAdminClient();
    const { data, error } = await adminClient
      .from('compliance_alerts')
      .update({
        status: parsed.data.status,
        resolution_note: parsed.data.note,
        reviewed_by: profile.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', parsed.data.id)
      .select('id')
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json({ success: false, error: 'No se pudo guardar la revisión.' }, { status: error ? 500 : 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof AuthzError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    }
    console.error('[PATCH /api/staff/compliance-alerts]', error);
    return NextResponse.json({ success: false, error: 'No se pudo guardar la revisión.' }, { status: 500 });
  }
}
