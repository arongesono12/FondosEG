-- ============================================================================
-- Verificación de identidad (KYC), límites, alertas AML y conservación
-- ============================================================================
--
-- 1. `users` recibe el nivel y estado de verificación. El número de documento
--    se guarda CIFRADO por la aplicación (AES-256-GCM, DATA_ENCRYPTION_KEY) y
--    con una huella HMAC para detectar el mismo documento en dos cuentas. La
--    columna heredada `document_number` deja de usarse para clientes.
-- 2. `compliance_alerts`: cola de revisión de señales AML, coincidencias con
--    listas de sanciones y documentos duplicados. También sirve de registro
--    de fraudes y reclamaciones del art. 65 del Reglamento 04/18.
-- 3. `sanctions_list_entries`: listas de sanciones cargadas por el operador
--    (ONU, UE, nacionales). La app compara nombres normalizados.
-- 4. Conservación de 10 años (Reglamento 02/24/CEMAC/UMAC/CM):
--    * `compliance_events` y `compliance_alerts` son de solo inserción: no se
--      pueden borrar ni vaciar salvo en un entorno de pruebas que lo autorice
--      explícitamente con `SET fondoseg.allow_reset = 'entorno-de-pruebas'`.
--    * Un usuario con operaciones o evidencias no se puede borrar: se
--      desactiva (`is_active = false`).
--
-- Los clientes existentes con `is_verified = true` pasan al nivel 1. El resto
-- queda en nivel 0 y no puede enviar dinero hasta verificar su identidad.
--
-- Ejecutar en el SQL Editor de Supabase. Idempotente.
-- ============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. Verificación de identidad en `users`
-- ---------------------------------------------------------------------------

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS kyc_level SMALLINT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS kyc_status TEXT NOT NULL DEFAULT 'unverified',
  ADD COLUMN IF NOT EXISTS kyc_document_type TEXT,
  ADD COLUMN IF NOT EXISTS kyc_document_number_encrypted TEXT,
  ADD COLUMN IF NOT EXISTS kyc_document_hash TEXT,
  ADD COLUMN IF NOT EXISTS kyc_document_last4 TEXT,
  ADD COLUMN IF NOT EXISTS date_of_birth DATE,
  ADD COLUMN IF NOT EXISTS nationality TEXT,
  ADD COLUMN IF NOT EXISTS address TEXT,
  ADD COLUMN IF NOT EXISTS kyc_submitted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS kyc_reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS kyc_reviewed_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS kyc_rejection_reason TEXT;

ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_kyc_level_check;
ALTER TABLE public.users
  ADD CONSTRAINT users_kyc_level_check CHECK (kyc_level BETWEEN 0 AND 2);

ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_kyc_status_check;
ALTER TABLE public.users
  ADD CONSTRAINT users_kyc_status_check
  CHECK (kyc_status IN ('unverified', 'pending', 'verified', 'rejected'));

CREATE INDEX IF NOT EXISTS idx_users_kyc_status ON public.users(kyc_status)
  WHERE kyc_status = 'pending';
CREATE INDEX IF NOT EXISTS idx_users_kyc_document_hash ON public.users(kyc_document_hash)
  WHERE kyc_document_hash IS NOT NULL;

UPDATE public.users
SET kyc_level = 1, kyc_status = 'verified', kyc_reviewed_at = COALESCE(kyc_reviewed_at, NOW())
WHERE is_verified IS TRUE AND kyc_level = 0;

COMMENT ON COLUMN public.users.kyc_level IS '0 sin verificar (no envía), 1 básica, 2 completa. Límites en lib/compliance-rules.ts';
COMMENT ON COLUMN public.users.kyc_document_number_encrypted IS 'AES-256-GCM con DATA_ENCRYPTION_KEY: iv.tag.payload en base64';
COMMENT ON COLUMN public.users.kyc_document_hash IS 'HMAC-SHA256 de tipo+número para detectar documentos duplicados';

-- Envíos por emisor y fecha: los límites diarios y mensuales suman sobre esto.
CREATE INDEX IF NOT EXISTS idx_wallet_transfers_sender_created
  ON public.wallet_transfers(sender_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- 2. Alertas de cumplimiento
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.compliance_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE RESTRICT,
  -- Copia del nombre y teléfono en el momento de la alerta: si la cuenta
  -- cambia, el registro sigue diciendo a quién se refería.
  subject_name TEXT,
  subject_phone TEXT,
  rule_code TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'review' CHECK (severity IN ('review', 'block')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewing', 'dismissed', 'escalated', 'reported')),
  entity_type TEXT,
  entity_id UUID,
  description TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::JSONB,
  reviewed_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  resolution_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_compliance_alerts_status_created
  ON public.compliance_alerts(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_compliance_alerts_user
  ON public.compliance_alerts(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_compliance_alerts_entity
  ON public.compliance_alerts(entity_type, entity_id);

-- Solo el servidor (service role) lee y escribe. Sin políticas: RLS niega el
-- acceso desde el navegador, también a quien es objeto de la alerta (la ley
-- prohíbe avisarle de una revisión o comunicación a la autoridad).
ALTER TABLE public.compliance_alerts ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- 3. Listas de sanciones
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.sanctions_list_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  normalized_name TEXT NOT NULL,
  source TEXT NOT NULL,
  list_reference TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sanctions_list_normalized
  ON public.sanctions_list_entries(normalized_name);

ALTER TABLE public.sanctions_list_entries ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- 4. Conservación: registros de cumplimiento de solo inserción
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.fondoseg_reset_allowed()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(current_setting('fondoseg.allow_reset', true), '') = 'entorno-de-pruebas';
$$;

CREATE OR REPLACE FUNCTION public.prevent_compliance_record_removal()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF public.fondoseg_reset_allowed() THEN
    RETURN COALESCE(OLD, NEW);
  END IF;
  RAISE EXCEPTION 'Los registros de % se conservan 10 años y no se pueden borrar', TG_TABLE_NAME
    USING ERRCODE = 'insufficient_privilege';
END;
$$;

-- Las evidencias de consentimiento no cambian nunca después de escribirse.
CREATE OR REPLACE FUNCTION public.prevent_compliance_event_update()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Las evidencias de cumplimiento no se pueden modificar'
    USING ERRCODE = 'insufficient_privilege';
END;
$$;

-- En una alerta solo cambia su revisión; lo que la originó queda fijo.
CREATE OR REPLACE FUNCTION public.restrict_compliance_alert_update()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.user_id IS DISTINCT FROM OLD.user_id
    OR NEW.rule_code IS DISTINCT FROM OLD.rule_code
    OR NEW.entity_type IS DISTINCT FROM OLD.entity_type
    OR NEW.entity_id IS DISTINCT FROM OLD.entity_id
    OR NEW.description IS DISTINCT FROM OLD.description
    OR NEW.details IS DISTINCT FROM OLD.details
    OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Solo se puede actualizar la revisión de una alerta'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS compliance_events_no_delete ON public.compliance_events;
CREATE TRIGGER compliance_events_no_delete
  BEFORE DELETE ON public.compliance_events
  FOR EACH ROW EXECUTE FUNCTION public.prevent_compliance_record_removal();

DROP TRIGGER IF EXISTS compliance_events_no_truncate ON public.compliance_events;
CREATE TRIGGER compliance_events_no_truncate
  BEFORE TRUNCATE ON public.compliance_events
  FOR EACH STATEMENT EXECUTE FUNCTION public.prevent_compliance_record_removal();

DROP TRIGGER IF EXISTS compliance_events_no_update ON public.compliance_events;
CREATE TRIGGER compliance_events_no_update
  BEFORE UPDATE ON public.compliance_events
  FOR EACH ROW EXECUTE FUNCTION public.prevent_compliance_event_update();

DROP TRIGGER IF EXISTS compliance_alerts_no_delete ON public.compliance_alerts;
CREATE TRIGGER compliance_alerts_no_delete
  BEFORE DELETE ON public.compliance_alerts
  FOR EACH ROW EXECUTE FUNCTION public.prevent_compliance_record_removal();

DROP TRIGGER IF EXISTS compliance_alerts_no_truncate ON public.compliance_alerts;
CREATE TRIGGER compliance_alerts_no_truncate
  BEFORE TRUNCATE ON public.compliance_alerts
  FOR EACH STATEMENT EXECUTE FUNCTION public.prevent_compliance_record_removal();

DROP TRIGGER IF EXISTS compliance_alerts_review_only ON public.compliance_alerts;
CREATE TRIGGER compliance_alerts_review_only
  BEFORE UPDATE ON public.compliance_alerts
  FOR EACH ROW EXECUTE FUNCTION public.restrict_compliance_alert_update();

-- Un usuario con historial financiero o de cumplimiento se desactiva, no se
-- borra: borrarlo dejaría `compliance_events.user_id` en NULL y perdería a
-- quién se refería cada evidencia.
CREATE OR REPLACE FUNCTION public.prevent_user_with_history_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF public.fondoseg_reset_allowed() THEN
    RETURN OLD;
  END IF;

  IF EXISTS (SELECT 1 FROM public.compliance_events WHERE user_id = OLD.id)
    OR EXISTS (SELECT 1 FROM public.wallet_transfers WHERE sender_id = OLD.id OR receiver_id = OLD.id)
    OR EXISTS (SELECT 1 FROM public.transfers WHERE agent_id = OLD.id) THEN
    RAISE EXCEPTION 'El usuario tiene operaciones que se conservan 10 años: desactívalo en lugar de borrarlo'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS users_keep_financial_history ON public.users;
CREATE TRIGGER users_keep_financial_history
  BEFORE DELETE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.prevent_user_with_history_delete();

COMMIT;
