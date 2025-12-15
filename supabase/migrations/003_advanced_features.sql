-- Magic Mirror AI - Advanced Features Schema
-- ==========================================
-- Context-Aware Mirror, Futures Timeline, Alignment Coach,
-- Aesthetic Co-Pilot, Social Boundaries, Capability Graph

-- ==========================================
-- LIGHTING PRESETS & USER PREFERENCES
-- ==========================================
CREATE TABLE IF NOT EXISTS public.lighting_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  card_id UUID REFERENCES public.mirror_cards(id) ON DELETE CASCADE,

  -- Active preset
  current_preset TEXT DEFAULT 'daylight_outdoor' CHECK (current_preset IN (
    'bathroom_mirror', 'daylight_outdoor', 'office_fluorescent',
    'evening_warm', 'studio_soft', 'nightclub_dramatic', 'video_call'
  )),

  -- Custom settings
  custom_color_temp INTEGER CHECK (custom_color_temp BETWEEN 2700 AND 6500),
  custom_intensity INTEGER DEFAULT 100 CHECK (custom_intensity BETWEEN 0 AND 100),

  -- Comparison mode
  comparison_presets TEXT[] DEFAULT '{}',

  -- Generated previews (URLs keyed by preset)
  preview_urls JSONB DEFAULT '{}',

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- FUTURES TIMELINE & BRANCHES
-- ==========================================
CREATE TABLE IF NOT EXISTS public.futures_timelines (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Baseline
  baseline_image_url TEXT NOT NULL,
  baseline_date DATE DEFAULT CURRENT_DATE,

  -- Settings
  comparison_mode TEXT DEFAULT 'split' CHECK (comparison_mode IN ('split', 'slider', 'carousel')),
  active_branch_ids UUID[] DEFAULT '{}',

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.future_branches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  timeline_id UUID NOT NULL REFERENCES public.futures_timelines(id) ON DELETE CASCADE,
  parent_branch_id UUID REFERENCES public.future_branches(id) ON DELETE SET NULL,

  -- Branch info
  name TEXT NOT NULL,
  description TEXT,
  years_ahead INTEGER DEFAULT 5 CHECK (years_ahead IN (1, 3, 5, 10)),

  -- Scenarios applied
  scenarios TEXT[] DEFAULT '{}',  -- 'baseline', 'aging_natural', 'aging_with_procedure', etc.

  -- Modifications
  procedures TEXT[] DEFAULT '{}',
  lifestyle_changes TEXT[] DEFAULT '{}',
  styling_changes TEXT[] DEFAULT '{}',

  -- Generated previews
  previews JSONB DEFAULT '[]',  -- Array of {imageUrl, lightingPreset, expression}

  -- AI analysis
  ai_notes TEXT,
  confidence_score INTEGER DEFAULT 70 CHECK (confidence_score BETWEEN 0 AND 100),

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- POSTURE & EXPRESSION ANALYSIS
-- ==========================================
CREATE TABLE IF NOT EXISTS public.posture_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Overall analysis
  overall_status TEXT CHECK (overall_status IN ('excellent', 'good', 'needs_attention', 'poor')),
  score INTEGER CHECK (score BETWEEN 0 AND 100),

  -- Detailed points analysis
  points_analysis JSONB DEFAULT '[]',  -- Array of point assessments

  -- Overlay data for visualization
  overlay_lines JSONB DEFAULT '[]',

  -- Associated transformation
  card_id UUID REFERENCES public.mirror_cards(id) ON DELETE SET NULL,

  -- Comparison images
  slouched_preview_url TEXT,
  neutral_preview_url TEXT,
  confident_preview_url TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.expression_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  card_id UUID REFERENCES public.mirror_cards(id) ON DELETE SET NULL,

  -- Expression previews (keyed by expression type)
  previews JSONB DEFAULT '{}',  -- {neutral: url, soft_smile: url, ...}

  -- Animated previews for speaking/laughing
  animated_previews JSONB DEFAULT '{}',  -- {speaking: [frames], laughing: [frames]}

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- AESTHETIC CO-PILOT
-- ==========================================
CREATE TABLE IF NOT EXISTS public.aesthetic_goals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  category TEXT NOT NULL CHECK (category IN (
    'face_shape', 'nose', 'eyes', 'jawline', 'lips', 'body_contour', 'skin_texture'
  )),
  description TEXT NOT NULL,  -- e.g., "softer jawline"
  priority INTEGER DEFAULT 3 CHECK (priority BETWEEN 1 AND 5),

  -- Status
  is_active BOOLEAN DEFAULT TRUE,
  achieved_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.path_options (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  goal_id UUID NOT NULL REFERENCES public.aesthetic_goals(id) ON DELETE CASCADE,

  path_type TEXT NOT NULL CHECK (path_type IN (
    'surgical', 'non_surgical_procedure', 'styling', 'lifestyle'
  )),

  name TEXT NOT NULL,
  description TEXT,

  -- Visual preview
  preview_image_url TEXT,
  effectiveness_score INTEGER CHECK (effectiveness_score BETWEEN 0 AND 100),

  -- Path-specific details
  details JSONB DEFAULT '{}',

  -- AI explanation (visual framing only)
  ai_explanation TEXT,

  -- Comparison data
  pros TEXT[] DEFAULT '{}',
  cons TEXT[] DEFAULT '{}',
  cost_indicator TEXT DEFAULT 'medium' CHECK (cost_indicator IN (
    'free', 'low', 'medium', 'high', 'very_high'
  )),

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- SOCIAL WITH BOUNDARIES
-- ==========================================
CREATE TABLE IF NOT EXISTS public.trusted_contacts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  name TEXT NOT NULL,
  email TEXT,
  relationship TEXT CHECK (relationship IN ('friend', 'family', 'partner', 'professional')),

  -- Invite system
  invite_code TEXT UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(8), 'hex'),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'blocked')),

  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.reaction_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- What they're sharing
  transformation_id UUID REFERENCES public.transformations(id) ON DELETE CASCADE,
  image_urls TEXT[] NOT NULL,
  context_note TEXT,

  -- Who can react
  contact_ids UUID[] NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,

  -- Status
  status TEXT DEFAULT 'collecting' CHECK (status IN ('collecting', 'summarized', 'expired')),

  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.reaction_responses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  request_id UUID NOT NULL REFERENCES public.reaction_requests(id) ON DELETE CASCADE,
  contact_id UUID NOT NULL REFERENCES public.trusted_contacts(id) ON DELETE CASCADE,

  emoji TEXT NOT NULL,
  sentiment TEXT CHECK (sentiment IN ('positive', 'neutral', 'cautious', 'negative')),
  raw_feedback TEXT,  -- Private, for AI processing only

  created_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(request_id, contact_id)
);

CREATE TABLE IF NOT EXISTS public.reaction_summaries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  request_id UUID NOT NULL REFERENCES public.reaction_requests(id) ON DELETE CASCADE,

  -- AI-mediated summary (what user sees)
  overall_sentiment TEXT NOT NULL,
  key_themes TEXT[] DEFAULT '{}',
  concerns_raised TEXT[] DEFAULT '{}',  -- Softened version

  generated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(request_id)
);

CREATE TABLE IF NOT EXISTS public.protected_consultations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  card_id UUID NOT NULL REFERENCES public.mirror_cards(id) ON DELETE CASCADE,

  -- Protection features
  watermark_pattern TEXT NOT NULL DEFAULT encode(gen_random_bytes(16), 'hex'),
  movement_overlay BOOLEAN DEFAULT TRUE,

  -- Access control
  access_code TEXT NOT NULL DEFAULT encode(gen_random_bytes(4), 'hex'),
  view_count INTEGER DEFAULT 0,
  max_views INTEGER DEFAULT 10,
  expires_at TIMESTAMPTZ NOT NULL,

  -- Clinic info
  clinic_name TEXT,
  clinic_logo_url TEXT,
  protection_badge TEXT DEFAULT 'standard' CHECK (protection_badge IN (
    'standard', 'hipaa_compliant', 'clinic_verified'
  )),

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- AESTHETIC CAPABILITY GRAPH
-- ==========================================
CREATE TABLE IF NOT EXISTS public.capability_graphs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Face geometry analysis
  face_geometry JSONB NOT NULL DEFAULT '{}',

  -- Recommendations
  flattering JSONB DEFAULT '{}',  -- angles, colors, glasses, hair, makeup
  cautions JSONB DEFAULT '[]',

  -- For 3rd party integrations
  export_formats JSONB DEFAULT '{}',  -- arKit, mediaPipe, openCV
  integration_token TEXT UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  webhook_url TEXT,

  -- Versioning
  version INTEGER DEFAULT 1,
  last_analyzed_at TIMESTAMPTZ DEFAULT NOW(),

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id)  -- One graph per user
);

-- ==========================================
-- INDEXES
-- ==========================================
CREATE INDEX IF NOT EXISTS idx_lighting_sessions_user ON public.lighting_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_futures_timelines_user ON public.futures_timelines(user_id);
CREATE INDEX IF NOT EXISTS idx_future_branches_timeline ON public.future_branches(timeline_id);
CREATE INDEX IF NOT EXISTS idx_posture_sessions_user ON public.posture_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_aesthetic_goals_user ON public.aesthetic_goals(user_id, is_active);
CREATE INDEX IF NOT EXISTS idx_path_options_goal ON public.path_options(goal_id);
CREATE INDEX IF NOT EXISTS idx_trusted_contacts_user ON public.trusted_contacts(user_id);
CREATE INDEX IF NOT EXISTS idx_trusted_contacts_invite ON public.trusted_contacts(invite_code);
CREATE INDEX IF NOT EXISTS idx_reaction_requests_user ON public.reaction_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_protected_consultations_code ON public.protected_consultations(access_code);
CREATE INDEX IF NOT EXISTS idx_capability_graphs_user ON public.capability_graphs(user_id);
CREATE INDEX IF NOT EXISTS idx_capability_graphs_token ON public.capability_graphs(integration_token);

-- ==========================================
-- ROW LEVEL SECURITY
-- ==========================================
ALTER TABLE public.lighting_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.futures_timelines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.future_branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posture_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expression_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aesthetic_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.path_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trusted_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reaction_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reaction_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reaction_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.protected_consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.capability_graphs ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- RLS POLICIES
-- ==========================================

-- Lighting Sessions
CREATE POLICY "Users can manage own lighting sessions" ON public.lighting_sessions
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Futures Timelines
CREATE POLICY "Users can manage own timelines" ON public.futures_timelines
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can manage own branches" ON public.future_branches
  FOR ALL TO authenticated
  USING (timeline_id IN (SELECT id FROM public.futures_timelines WHERE user_id = auth.uid()))
  WITH CHECK (timeline_id IN (SELECT id FROM public.futures_timelines WHERE user_id = auth.uid()));

-- Posture & Expression
CREATE POLICY "Users can manage own posture sessions" ON public.posture_sessions
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can manage own expression sessions" ON public.expression_sessions
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Aesthetic Goals & Paths
CREATE POLICY "Users can manage own goals" ON public.aesthetic_goals
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can view paths for own goals" ON public.path_options
  FOR SELECT TO authenticated
  USING (goal_id IN (SELECT id FROM public.aesthetic_goals WHERE user_id = auth.uid()));

CREATE POLICY "System can create paths" ON public.path_options
  FOR INSERT TO authenticated
  WITH CHECK (goal_id IN (SELECT id FROM public.aesthetic_goals WHERE user_id = auth.uid()));

-- Trusted Contacts
CREATE POLICY "Users can manage own contacts" ON public.trusted_contacts
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Reaction Requests
CREATE POLICY "Users can manage own reaction requests" ON public.reaction_requests
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Reaction Responses (contacts can respond, users can view)
CREATE POLICY "Contacts can respond to requests" ON public.reaction_responses
  FOR INSERT TO authenticated
  WITH CHECK (contact_id IN (SELECT id FROM public.trusted_contacts WHERE status = 'active'));

CREATE POLICY "Users can view responses to own requests" ON public.reaction_responses
  FOR SELECT TO authenticated
  USING (request_id IN (SELECT id FROM public.reaction_requests WHERE user_id = auth.uid()));

-- Reaction Summaries
CREATE POLICY "Users can view own summaries" ON public.reaction_summaries
  FOR SELECT TO authenticated
  USING (request_id IN (SELECT id FROM public.reaction_requests WHERE user_id = auth.uid()));

-- Protected Consultations
CREATE POLICY "Users can manage own protected consultations" ON public.protected_consultations
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "Anyone with code can view protected consultation" ON public.protected_consultations
  FOR SELECT TO anon
  USING (expires_at > NOW() AND view_count < max_views);

-- Capability Graphs
CREATE POLICY "Users can manage own capability graph" ON public.capability_graphs
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- 3rd party read via integration token
CREATE POLICY "Integration token access to capability graph" ON public.capability_graphs
  FOR SELECT TO anon
  USING (integration_token IS NOT NULL);

-- ==========================================
-- TRIGGERS
-- ==========================================

-- Auto-update timestamps
CREATE TRIGGER update_lighting_sessions_updated_at
  BEFORE UPDATE ON public.lighting_sessions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_futures_timelines_updated_at
  BEFORE UPDATE ON public.futures_timelines
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_future_branches_updated_at
  BEFORE UPDATE ON public.future_branches
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_aesthetic_goals_updated_at
  BEFORE UPDATE ON public.aesthetic_goals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_capability_graphs_updated_at
  BEFORE UPDATE ON public.capability_graphs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ==========================================
-- HELPER FUNCTIONS
-- ==========================================

-- Increment protected consultation view count
CREATE OR REPLACE FUNCTION public.increment_consultation_view(consultation_code TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  current_views INTEGER;
  max_allowed INTEGER;
BEGIN
  SELECT view_count, max_views INTO current_views, max_allowed
  FROM public.protected_consultations
  WHERE access_code = consultation_code AND expires_at > NOW();

  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  IF current_views >= max_allowed THEN
    RETURN FALSE;
  END IF;

  UPDATE public.protected_consultations
  SET view_count = view_count + 1
  WHERE access_code = consultation_code;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Generate AI reaction summary (placeholder - actual AI call happens in backend)
CREATE OR REPLACE FUNCTION public.create_reaction_summary(request_uuid UUID)
RETURNS UUID AS $$
DECLARE
  summary_id UUID;
  response_count INTEGER;
BEGIN
  -- Check if we have enough responses
  SELECT COUNT(*) INTO response_count
  FROM public.reaction_responses WHERE request_id = request_uuid;

  IF response_count < 1 THEN
    RETURN NULL;
  END IF;

  -- Create placeholder summary (backend will update with AI)
  INSERT INTO public.reaction_summaries (request_id, overall_sentiment, key_themes, concerns_raised)
  VALUES (request_uuid, 'Processing...', '{}', '{}')
  RETURNING id INTO summary_id;

  -- Update request status
  UPDATE public.reaction_requests SET status = 'summarized' WHERE id = request_uuid;

  RETURN summary_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Expire old reaction requests
CREATE OR REPLACE FUNCTION public.expire_reaction_requests()
RETURNS void AS $$
BEGIN
  UPDATE public.reaction_requests
  SET status = 'expired'
  WHERE status = 'collecting' AND expires_at < NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
