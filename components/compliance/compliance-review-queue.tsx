'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

interface KycRequest {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  kyc_level: number;
  kyc_document_type: string | null;
  kyc_document_last4: string | null;
  date_of_birth: string | null;
  nationality: string | null;
  address: string | null;
  kyc_submitted_at: string | null;
}

interface ComplianceAlert {
  id: string;
  subject_name: string | null;
  subject_phone: string | null;
  rule_code: string;
  severity: 'review' | 'block';
  status: string;
  entity_type: string | null;
  description: string;
  created_at: string;
}

const RULE_LABELS: Record<string, string> = {
  large_amount: 'Importe elevado',
  high_velocity: 'Velocidad anómala',
  possible_structuring: 'Posible fraccionamiento',
  sanctions_match: 'Lista de sanciones',
  duplicate_document: 'Documento duplicado',
};

const ALERT_ACTIONS = [
  { status: 'dismissed', label: 'Descartar' },
  { status: 'escalated', label: 'Escalar' },
  { status: 'reported', label: 'Comunicada a la ANIF' },
] as const;

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

async function readJson<T>(response: Response): Promise<T & { error?: string }> {
  return (await response.json().catch(() => ({}))) as T & { error?: string };
}

/** Cola del equipo de cumplimiento: verificaciones de identidad y alertas AML. */
export function ComplianceReviewQueue() {
  const [requests, setRequests] = useState<KycRequest[] | null>(null);
  const [alerts, setAlerts] = useState<ComplianceAlert[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    try {
      const [kycResponse, alertsResponse] = await Promise.all([
        fetch('/api/staff/kyc'),
        fetch('/api/staff/compliance-alerts'),
      ]);
      const kyc = await readJson<{ requests?: KycRequest[] }>(kycResponse);
      const alertData = await readJson<{ alerts?: ComplianceAlert[] }>(alertsResponse);
      setRequests(kyc.requests ?? []);
      setAlerts(alertData.alerts ?? []);
      setError(!kycResponse.ok ? kyc.error ?? null : !alertsResponse.ok ? alertData.error ?? null : null);
    } catch {
      setError('Sin conexión. No se pudo cargar la cola de revisión.');
      setRequests([]);
      setAlerts([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function decideKyc(userId: string, body: Record<string, unknown>) {
    setBusyId(userId);
    try {
      const response = await fetch('/api/staff/kyc', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, ...body }),
      });
      const result = await readJson<{ success?: boolean }>(response);
      if (!response.ok) {
        setError(result.error || 'No se pudo guardar la decisión.');
        return;
      }
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function reviewAlert(id: string, status: string) {
    const note = notes[id]?.trim() ?? '';
    if (note.length < 5) {
      setError('Escribe una nota que explique la decisión antes de cerrar la alerta.');
      return;
    }
    setBusyId(id);
    try {
      const response = await fetch('/api/staff/compliance-alerts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status, note }),
      });
      const result = await readJson<{ success?: boolean }>(response);
      if (!response.ok) {
        setError(result.error || 'No se pudo guardar la revisión.');
        return;
      }
      setError(null);
      await load();
    } finally {
      setBusyId(null);
    }
  }

  const rejectKyc = (userId: string) => {
    const reason = notes[userId]?.trim() ?? '';
    if (reason.length < 5) {
      setError('Escribe el motivo del rechazo; el cliente lo verá en su perfil.');
      return;
    }
    void decideKyc(userId, { decision: 'reject', reason });
  };

  return (
    <div className="space-y-6">
      {error && <p className="text-sm font-semibold text-destructive" role="alert">{error}</p>}

      <Card className="text-card-foreground">
        <CardHeader>
          <h2 className="text-xl font-semibold text-foreground">Verificaciones pendientes</h2>
          <CardDescription>Comprueba el documento con el cliente antes de aprobar. La decisión queda registrada con tu usuario.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {requests === null ? (
            <p className="text-sm text-muted-foreground">Cargando…</p>
          ) : requests.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hay verificaciones pendientes.</p>
          ) : (
            requests.map((request) => (
              <div key={request.id} className="space-y-3 rounded-xl border border-border/20 bg-background/80 p-4 dark:bg-slate-900/60">
                <div className="grid gap-1 text-sm sm:grid-cols-2">
                  <p className="font-semibold text-foreground">{request.name}</p>
                  <p className="text-muted-foreground sm:text-right">Enviada {formatDate(request.kyc_submitted_at)}</p>
                  <p className="text-muted-foreground">{request.phone ?? 'Sin teléfono'} · {request.email ?? 'Sin correo'}</p>
                  <p className="text-muted-foreground sm:text-right">
                    {request.kyc_document_type ?? 'Documento'} terminado en {request.kyc_document_last4 ?? '—'}
                  </p>
                  <p className="text-muted-foreground">Nacimiento: {request.date_of_birth ?? '—'} · {request.nationality ?? '—'}</p>
                  <p className="text-muted-foreground sm:text-right">{request.address ?? '—'}</p>
                </div>
                <Input
                  aria-label={`Motivo del rechazo de ${request.name}`}
                  placeholder="Motivo si la rechazas"
                  value={notes[request.id] ?? ''}
                  onChange={(event) => setNotes({ ...notes, [request.id]: event.target.value })}
                  className="h-10 rounded-xl"
                />
                <div className="flex flex-wrap gap-2">
                  <Button type="button" size="sm" className="rounded-xl" disabled={busyId === request.id} onClick={() => decideKyc(request.id, { decision: 'approve', level: 1 })}>
                    Aprobar básica
                  </Button>
                  <Button type="button" size="sm" variant="outline" className="rounded-xl" disabled={busyId === request.id} onClick={() => decideKyc(request.id, { decision: 'approve', level: 2 })}>
                    Aprobar completa
                  </Button>
                  <Button type="button" size="sm" variant="outline" className="rounded-xl" disabled={busyId === request.id} onClick={() => rejectKyc(request.id)}>
                    Rechazar
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card className="text-card-foreground">
        <CardHeader>
          <h2 className="text-xl font-semibold text-foreground">Alertas de cumplimiento</h2>
          <CardDescription>
            Señales de blanqueo, sanciones y documentos duplicados. No informes al cliente de una alerta: la ley lo prohíbe.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {alerts === null ? (
            <p className="text-sm text-muted-foreground">Cargando…</p>
          ) : alerts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hay alertas abiertas.</p>
          ) : (
            alerts.map((alert) => (
              <div key={alert.id} className="space-y-3 rounded-xl border border-border/20 bg-background/80 p-4 dark:bg-slate-900/60">
                <div className="flex flex-col gap-1 text-sm sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="font-semibold text-foreground">
                      {RULE_LABELS[alert.rule_code] ?? alert.rule_code}
                      {alert.severity === 'block' && <span className="ml-2 text-rose-600 dark:text-rose-300">· Operación bloqueada</span>}
                    </p>
                    <p className="text-muted-foreground">{alert.description}</p>
                    <p className="text-muted-foreground">
                      {alert.subject_name ?? 'Sin nombre'} {alert.subject_phone ? `· ${alert.subject_phone}` : ''}
                    </p>
                  </div>
                  <p className="shrink-0 text-muted-foreground">{formatDate(alert.created_at)}</p>
                </div>
                <Input
                  aria-label="Nota de revisión"
                  placeholder="Nota de revisión (obligatoria)"
                  value={notes[alert.id] ?? ''}
                  onChange={(event) => setNotes({ ...notes, [alert.id]: event.target.value })}
                  className="h-10 rounded-xl"
                />
                <div className="flex flex-wrap gap-2">
                  {ALERT_ACTIONS.map((action) => (
                    <Button
                      key={action.status}
                      type="button"
                      size="sm"
                      variant="outline"
                      className="rounded-xl"
                      disabled={busyId === alert.id}
                      onClick={() => reviewAlert(alert.id, action.status)}
                    >
                      {action.label}
                    </Button>
                  ))}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
