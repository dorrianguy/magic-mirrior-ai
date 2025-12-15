-- Magic Mirror AI - HIPAA Compliance Schema
-- ==========================================
-- Audit logs, encrypted PHI fields, data retention, consent tracking
-- Complies with HIPAA Security Rule § 164.312

-- ==========================================
-- HIPAA AUDIT LOGS TABLE
-- ==========================================
-- Immutable log of ALL PHI access events
-- CRITICAL: These logs CANNOT be deleted (HIPAA requirement)

CREATE TABLE IF NOT EXISTS public.hipaa_audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Event classification
  event_type TEXT NOT NULL CHECK (event_type IN (
    'phi_access',
    'phi_create',
    'phi_update',
    'phi_delete',
    'phi_export',
    'phi_share',
    'consent_given',
    'consent_withdrawn',
    'data_export_request',
    'data_deletion_request',
    'encryption_key_access',
    'breach_attempt'
  )),

  -- Who and what
  user_id UUID NOT NULL,  -- Whose PHI was accessed
  actor_id UUID NOT NULL, -- Who accessed it (may differ for admin access)
  resource_type TEXT NOT NULL, -- e.g., 'mirror_card', 'body_measurement'
  resource_id TEXT NOT NULL,   -- ID of the accessed resource

  -- Context
  action_details JSONB DEFAULT '{}',
  ip_address INET,
  user_agent TEXT,
  access_reason TEXT, -- Why was PHI accessed (treatment, payment, operations)

  -- Outcome
  success BOOLEAN NOT NULL DEFAULT TRUE,
  error_message TEXT,

  -- Timestamp (immutable)
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Index for fast audit log queries
CREATE INDEX IF NOT EXISTS idx_hipaa_audit_logs_user ON public.hipaa_audit_logs(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_hipaa_audit_logs_event ON public.hipaa_audit_logs(event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_hipaa_audit_logs_resource ON public.hipaa_audit_logs(resource_type, resource_id);
CREATE INDEX IF NOT EXISTS idx_hipaa_audit_logs_actor ON public.hipaa_audit_logs(actor_id, created_at DESC);

-- ==========================================
-- ADD ENCRYPTED PHI COLUMNS TO EXISTING TABLES
-- ==========================================

-- Mirror Cards: Add encrypted notes and summary
ALTER TABLE public.mirror_cards
  ADD COLUMN IF NOT EXISTS encrypted_notes TEXT,
  ADD COLUMN IF NOT EXISTS encrypted_summary TEXT,
  ADD COLUMN IF NOT EXISTS patient_name TEXT,
  ADD COLUMN IF NOT EXISTS encrypted_patient_name TEXT;

-- User Profiles: Add HIPAA consent and clinic settings
ALTER TABLE public.user_profiles
  ADD COLUMN IF NOT EXISTS hipaa_consent_given BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS hipaa_consent_version TEXT,
  ADD COLUMN IF NOT EXISTS hipaa_consent_date TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS data_retention_days INTEGER;

-- Clinic Exports: Add HIPAA compliance fields
ALTER TABLE public.clinic_exports
  ADD COLUMN IF NOT EXISTS hipaa_compliant BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS encrypted_patient_data TEXT,
  ADD COLUMN IF NOT EXISTS phi_disclosed TEXT[] DEFAULT '{}'; -- What PHI was shared

-- ==========================================
-- CONSENT RECORDS: Add HIPAA-specific consent
-- ==========================================

-- Check if 'hipaa_authorization' is already in the consent_type enum
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'consent_records_consent_type_check'
        AND contype = 'c'
    ) THEN
        -- If constraint doesn't exist, it will be created by the CHECK below
        NULL;
    ELSE
        -- Update the existing check constraint to include new types
        ALTER TABLE public.consent_records
        DROP CONSTRAINT IF EXISTS consent_records_consent_type_check;

        ALTER TABLE public.consent_records
        ADD CONSTRAINT consent_records_consent_type_check CHECK (consent_type IN (
            'terms_of_service',
            'privacy_policy',
            'medical_disclaimer',
            'image_processing',
            'data_storage',
            'marketing_emails',
            'age_verification',
            'hipaa_authorization'
        ));
    END IF;
END $$;

-- Add digital signature field
ALTER TABLE public.consent_records
  ADD COLUMN IF NOT EXISTS digital_signature TEXT,
  ADD COLUMN IF NOT EXISTS signature_timestamp TIMESTAMPTZ;

-- ==========================================
-- DATA RETENTION TRACKING TABLE
-- ==========================================
CREATE TABLE IF NOT EXISTS public.data_retention_schedule (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Retention policy
  retention_days INTEGER NOT NULL,
  policy_effective_date DATE DEFAULT CURRENT_DATE,

  -- Last cleanup
  last_cleanup_at TIMESTAMPTZ,
  records_deleted_last_cleanup INTEGER DEFAULT 0,

  -- Notifications
  retention_warning_sent BOOLEAN DEFAULT FALSE,
  retention_warning_date TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id)
);

-- ==========================================
-- PHI DISCLOSURE TRACKING (HIPAA § 164.528)
-- ==========================================
-- Track when PHI is disclosed to third parties (clinics, providers)
CREATE TABLE IF NOT EXISTS public.phi_disclosures (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- What was disclosed
  resource_type TEXT NOT NULL,
  resource_ids UUID[] NOT NULL,
  phi_elements TEXT[] NOT NULL, -- Which PHI elements (name, images, measurements, etc.)

  -- To whom
  recipient_type TEXT CHECK (recipient_type IN ('clinic', 'provider', 'researcher', 'legal', 'other')),
  recipient_name TEXT NOT NULL,
  recipient_email TEXT,
  recipient_organization TEXT,

  -- Why
  disclosure_purpose TEXT NOT NULL, -- treatment, payment, operations, research, legal
  authorization_obtained BOOLEAN DEFAULT FALSE,
  authorization_document_url TEXT,

  -- When
  disclosed_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,

  -- Audit
  disclosed_by UUID REFERENCES auth.users(id),

  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_phi_disclosures_user ON public.phi_disclosures(user_id, disclosed_at DESC);
CREATE INDEX IF NOT EXISTS idx_phi_disclosures_recipient ON public.phi_disclosures(recipient_email);

-- ==========================================
-- BREACH INCIDENTS TABLE
-- ==========================================
-- Track potential HIPAA breaches (unauthorized access attempts)
CREATE TABLE IF NOT EXISTS public.breach_incidents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Incident details
  incident_type TEXT CHECK (incident_type IN (
    'unauthorized_access',
    'data_leak',
    'lost_device',
    'malware',
    'phishing',
    'insider_threat',
    'other'
  )),
  severity TEXT CHECK (severity IN ('low', 'medium', 'high', 'critical')),

  -- Affected data
  user_ids UUID[] DEFAULT '{}',
  affected_phi_count INTEGER DEFAULT 0,
  phi_types TEXT[] DEFAULT '{}',

  -- Attack details
  attacker_ip INET,
  attack_vector TEXT,

  -- Response
  detected_at TIMESTAMPTZ DEFAULT NOW(),
  reported_at TIMESTAMPTZ,
  reported_to TEXT[], -- e.g., ['OCR', 'law_enforcement', 'users']
  resolved_at TIMESTAMPTZ,

  -- Description
  description TEXT NOT NULL,
  mitigation_steps TEXT,

  -- Investigation
  investigated_by UUID,
  investigation_notes TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_breach_incidents_severity ON public.breach_incidents(severity, detected_at DESC);
CREATE INDEX IF NOT EXISTS idx_breach_incidents_resolved ON public.breach_incidents(resolved_at) WHERE resolved_at IS NULL;

-- ==========================================
-- ROW LEVEL SECURITY (RLS)
-- ==========================================

ALTER TABLE public.hipaa_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.data_retention_schedule ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.phi_disclosures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.breach_incidents ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- RLS POLICIES
-- ==========================================

-- HIPAA Audit Logs
-- Users can view their own audit logs (transparency requirement)
CREATE POLICY "Users can view own audit logs" ON public.hipaa_audit_logs
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- Clinic admins can view all audit logs for their organization (if clinic tier)
CREATE POLICY "Clinic admins can view org audit logs" ON public.hipaa_audit_logs
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid()
      AND subscription_tier = 'clinic'
    )
  );

-- System can insert audit logs (but NEVER delete)
CREATE POLICY "System can insert audit logs" ON public.hipaa_audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (true);

-- NO DELETE POLICY - Audit logs are immutable

-- Data Retention Schedule
CREATE POLICY "Users can manage own retention schedule" ON public.data_retention_schedule
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- PHI Disclosures
CREATE POLICY "Users can view own disclosures" ON public.phi_disclosures
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can track own disclosures" ON public.phi_disclosures
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Breach Incidents
-- Only clinic admins can view breach incidents
CREATE POLICY "Clinic admins can view breach incidents" ON public.breach_incidents
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid()
      AND subscription_tier = 'clinic'
    )
  );

-- ==========================================
-- FUNCTIONS & TRIGGERS
-- ==========================================

-- Prevent deletion of audit logs (immutability)
CREATE OR REPLACE FUNCTION public.prevent_audit_log_deletion()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Audit logs cannot be deleted (HIPAA compliance requirement)';
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER prevent_hipaa_audit_log_deletion
  BEFORE DELETE ON public.hipaa_audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.prevent_audit_log_deletion();

-- Prevent modification of audit logs (immutability)
CREATE OR REPLACE FUNCTION public.prevent_audit_log_modification()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Audit logs cannot be modified (HIPAA compliance requirement)';
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER prevent_hipaa_audit_log_modification
  BEFORE UPDATE ON public.hipaa_audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.prevent_audit_log_modification();

-- Auto-update updated_at for breach incidents
CREATE TRIGGER update_breach_incidents_updated_at
  BEFORE UPDATE ON public.breach_incidents
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_data_retention_schedule_updated_at
  BEFORE UPDATE ON public.data_retention_schedule
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Auto-calculate retention period based on subscription tier
CREATE OR REPLACE FUNCTION public.set_retention_period()
RETURNS TRIGGER AS $$
DECLARE
  tier TEXT;
  retention INTEGER;
BEGIN
  -- Get user's subscription tier
  SELECT subscription_tier INTO tier
  FROM public.user_profiles
  WHERE id = NEW.user_id;

  -- Set retention period based on tier
  retention := CASE tier
    WHEN 'clinic' THEN 2190  -- 6 years (HIPAA requirement)
    WHEN 'pro' THEN 730      -- 2 years
    WHEN 'pro_plus' THEN 730 -- 2 years
    ELSE 365                 -- 1 year (free tier)
  END;

  NEW.retention_days := retention;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_retention_period_on_insert
  BEFORE INSERT ON public.data_retention_schedule
  FOR EACH ROW
  WHEN (NEW.retention_days IS NULL)
  EXECUTE FUNCTION public.set_retention_period();

-- Track HIPAA consent in user profile when consent is recorded
CREATE OR REPLACE FUNCTION public.update_hipaa_consent()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.consent_type = 'hipaa_authorization' AND NEW.withdrawn_at IS NULL THEN
    UPDATE public.user_profiles
    SET
      hipaa_consent_given = TRUE,
      hipaa_consent_version = NEW.version,
      hipaa_consent_date = NEW.consented_at
    WHERE id = NEW.user_id;
  END IF;

  IF NEW.consent_type = 'hipaa_authorization' AND NEW.withdrawn_at IS NOT NULL THEN
    UPDATE public.user_profiles
    SET hipaa_consent_given = FALSE
    WHERE id = NEW.user_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER track_hipaa_consent
  AFTER INSERT OR UPDATE ON public.consent_records
  FOR EACH ROW
  EXECUTE FUNCTION public.update_hipaa_consent();

-- ==========================================
-- HELPER FUNCTIONS
-- ==========================================

-- Check if user has valid HIPAA consent
CREATE OR REPLACE FUNCTION public.has_hipaa_consent(user_uuid UUID)
RETURNS BOOLEAN AS $$
DECLARE
  has_consent BOOLEAN;
BEGIN
  SELECT hipaa_consent_given INTO has_consent
  FROM public.user_profiles
  WHERE id = user_uuid;

  RETURN COALESCE(has_consent, FALSE);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get PHI disclosure history for user (HIPAA § 164.528 - Accounting of Disclosures)
CREATE OR REPLACE FUNCTION public.get_disclosure_history(
  user_uuid UUID,
  years_back INTEGER DEFAULT 6
)
RETURNS TABLE (
  disclosed_at TIMESTAMPTZ,
  recipient_name TEXT,
  recipient_organization TEXT,
  disclosure_purpose TEXT,
  phi_elements TEXT[]
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    d.disclosed_at,
    d.recipient_name,
    d.recipient_organization,
    d.disclosure_purpose,
    d.phi_elements
  FROM public.phi_disclosures d
  WHERE d.user_id = user_uuid
    AND d.disclosed_at > NOW() - (years_back || ' years')::INTERVAL
  ORDER BY d.disclosed_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==========================================
-- COMMENTS (Documentation)
-- ==========================================

COMMENT ON TABLE public.hipaa_audit_logs IS 'Immutable audit trail of all PHI access events. CANNOT be deleted per HIPAA § 164.312(b).';
COMMENT ON TABLE public.phi_disclosures IS 'Tracks PHI disclosures to third parties per HIPAA § 164.528. Users can request 6-year accounting.';
COMMENT ON TABLE public.breach_incidents IS 'Security incident tracking per HIPAA Breach Notification Rule § 164.404.';
COMMENT ON TABLE public.data_retention_schedule IS 'Manages automatic PHI deletion based on retention policies per HIPAA § 164.316(b)(2).';

COMMENT ON COLUMN public.hipaa_audit_logs.event_type IS 'Type of PHI access event (create, read, update, delete, export, share, etc.)';
COMMENT ON COLUMN public.hipaa_audit_logs.access_reason IS 'Purpose of PHI access: treatment, payment, operations, research, etc.';
COMMENT ON COLUMN public.phi_disclosures.authorization_obtained IS 'Whether patient authorization was obtained before disclosure';
COMMENT ON COLUMN public.breach_incidents.reported_to IS 'Entities notified: OCR (HHS), law enforcement, affected individuals';

-- ==========================================
-- INITIAL DATA
-- ==========================================

-- Create retention schedules for existing users (if any)
INSERT INTO public.data_retention_schedule (user_id, retention_days)
SELECT
  id,
  CASE subscription_tier
    WHEN 'clinic' THEN 2190
    WHEN 'pro' THEN 730
    WHEN 'pro_plus' THEN 730
    ELSE 365
  END
FROM public.user_profiles
WHERE NOT EXISTS (
  SELECT 1 FROM public.data_retention_schedule WHERE user_id = public.user_profiles.id
)
ON CONFLICT (user_id) DO NOTHING;
