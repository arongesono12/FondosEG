'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { KYC_DOCUMENT_TYPES, KYC_STATUS_LABELS, type KycLevel, type KycStatus, type TransferLimits } from '@/lib/compliance-rules';

interface KycState {
  level: KycLevel;
  levelLabel: string;
  status: KycStatus;
  documentType: string | null;
  documentLast4: string | null;
  submittedAt: string | null;
  rejectionReason: string | null;
  limits: TransferLimits;
}

const formatXaf = (value: number) => `${new Intl.NumberFormat('es-GQ', { maximumFractionDigits: 0 }).format(value)} XAF`;

const STATUS_TONE: Record<KycStatus, string> = {
  unverified: 'border-amber-500/25 bg-amber-500/10 text-amber-800 dark:text-amber-200',
  pending: 'border-sky-500/25 bg-sky-500/10 text-sky-800 dark:text-sky-200',
  verified: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200',
  rejected: 'border-rose-500/25 bg-rose-500/10 text-rose-800 dark:text-rose-200',
};

/**
 * Verificación de identidad del cliente. Sin ella no puede enviar dinero, y
 * su nivel fija los límites por operación, día y mes.
 */
export function IdentityVerification() {
  const [state, setState] = useState<KycState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ document_type: 'dni', document_number: '', date_of_birth: '', nationality: '', address: '' });

  const load = useCallback(async () => {
    try {
      const response = await fetch('/api/kyc');
      const result = (await response.json().catch(() => ({}))) as KycState & { error?: string };
      if (!response.ok) {
        setLoadError(result.error || 'No se pudo cargar tu verificación.');
        return;
      }
      setLoadError(null);
      setState(result);
    } catch {
      setLoadError('Sin conexión. No se pudo cargar tu verificación.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      const response = await fetch('/api/kyc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const result = (await response.json().catch(() => ({}))) as { success?: boolean; error?: string };
      if (!response.ok || !result.success) {
        setFormError(result.error || 'No se pudo enviar la verificación.');
        return;
      }
      setForm((current) => ({ ...current, document_number: '' }));
      await load();
    } catch {
      setFormError('Sin conexión. No se pudo enviar la verificación.');
    } finally {
      setSubmitting(false);
    }
  }

  const canSubmit = state && (state.status === 'unverified' || state.status === 'rejected' || (state.status === 'verified' && state.level < 2));

  return (
    <Card className="text-card-foreground">
      <CardHeader>
        <h2 className="text-xl font-semibold text-foreground">Verificación de identidad</h2>
        <CardDescription>
          La normativa CEMAC exige identificar a quien envía dinero. Tus datos se guardan cifrados y solo los revisa el equipo de cumplimiento.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {loadError && <p className="text-sm font-semibold text-destructive" role="alert">{loadError}</p>}
        {!state && !loadError && <p className="text-sm text-muted-foreground">Cargando…</p>}

        {state && (
          <div className="space-y-4">
            <div className={`rounded-xl border px-4 py-3 text-sm font-medium ${STATUS_TONE[state.status]}`} role="status">
              <p className="font-semibold">
                {KYC_STATUS_LABELS[state.status]} · {state.levelLabel}
              </p>
              {state.status === 'unverified' && <p className="mt-1">Completa el formulario para poder enviar dinero.</p>}
              {state.status === 'pending' && <p className="mt-1">Estamos revisando tus datos. Mientras tanto, se mantienen tus límites actuales.</p>}
              {state.status === 'rejected' && state.rejectionReason && <p className="mt-1">Motivo: {state.rejectionReason}</p>}
              {state.documentLast4 && <p className="mt-1">Documento terminado en {state.documentLast4}</p>}
            </div>

            <dl className="grid gap-3 text-sm sm:grid-cols-3">
              {([
                ['Por operación', state.limits.perOperation],
                ['Por día', state.limits.daily],
                ['Por mes', state.limits.monthly],
              ] as const).map(([label, value]) => (
                <div key={label} className="rounded-xl border border-border/20 bg-background/80 p-3 dark:bg-slate-900/60">
                  <dt className="text-xs font-semibold uppercase text-muted-foreground">{label}</dt>
                  <dd className="mt-1 font-semibold text-foreground">{value > 0 ? formatXaf(value) : 'Sin envíos'}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {canSubmit && (
          <form onSubmit={submit} className="space-y-4">
            {state?.status === 'verified' && (
              <p className="text-sm text-muted-foreground">Para ampliar tus límites, vuelve a enviar tus datos y solicita la verificación completa.</p>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="kyc-document-type">Tipo de documento</Label>
                <select
                  id="kyc-document-type"
                  value={form.document_type}
                  onChange={(event) => setForm({ ...form, document_type: event.target.value })}
                  className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
                >
                  {KYC_DOCUMENT_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="kyc-document-number">Número de documento</Label>
                <Input
                  id="kyc-document-number"
                  value={form.document_number}
                  onChange={(event) => setForm({ ...form, document_number: event.target.value })}
                  autoComplete="off"
                  required
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="kyc-birth">Fecha de nacimiento</Label>
                <Input
                  id="kyc-birth"
                  type="date"
                  value={form.date_of_birth}
                  onChange={(event) => setForm({ ...form, date_of_birth: event.target.value })}
                  required
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="kyc-nationality">Nacionalidad</Label>
                <Input
                  id="kyc-nationality"
                  value={form.nationality}
                  onChange={(event) => setForm({ ...form, nationality: event.target.value })}
                  placeholder="Ecuatoguineana"
                  required
                  className="h-11 rounded-xl"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="kyc-address">Domicilio</Label>
              <Input
                id="kyc-address"
                value={form.address}
                onChange={(event) => setForm({ ...form, address: event.target.value })}
                placeholder="Calle, barrio y ciudad"
                autoComplete="street-address"
                required
                className="h-11 rounded-xl"
              />
            </div>
            {formError && <p className="text-sm font-semibold text-destructive" role="alert">{formError}</p>}
            <Button type="submit" disabled={submitting} className="h-11 rounded-xl">
              {submitting ? 'Enviando…' : 'Enviar para verificación'}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
