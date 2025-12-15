-- Magic Mirror AI - Agent System (Agent Forge Integration)
-- ========================================================
-- Adds multi-agent collaboration, learning, and workforce scaling

-- ==========================================
-- MIRROR AGENTS TABLE
-- ==========================================
-- Specialized AI agents for body transformation guidance
CREATE TABLE IF NOT EXISTS public.mirror_agents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Agent identity
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN (
    'mirror_guide',           -- Main orchestrator, routes to specialists
    'body_sculptor',          -- Weight, muscle, body contouring
    'aesthetic_advisor',      -- Breast, glute, facial procedures
    'tattoo_specialist',      -- Tattoo removal/addition
    'wellness_guardian',      -- Body dysmorphia detection, mental health
    'measurement_analyst',    -- Body measurements, progress tracking
    'style_consultant',       -- Inspiration matching, style recommendations
    'consultation_preparer',  -- Clinic export, surgeon prep
    'voice_assistant'         -- Voice command processing
  )),
  description TEXT,
  avatar_url TEXT,

  -- Status
  status TEXT DEFAULT 'ready' CHECK (status IN ('ready', 'active', 'busy', 'paused', 'learning')),

  -- Configuration
  config JSONB DEFAULT '{
    "model": "gemini-1.5-pro",
    "temperature": 0.7,
    "max_tokens": 1000,
    "system_prompt": "",
    "specializations": [],
    "handoff_triggers": [],
    "safety_rails": true
  }',

  -- Capabilities (what this agent can do)
  capabilities JSONB DEFAULT '[]',

  -- Performance metrics
  conversations_handled INTEGER DEFAULT 0,
  transformations_guided INTEGER DEFAULT 0,
  satisfaction_score DECIMAL DEFAULT 0,
  avg_response_time_ms INTEGER DEFAULT 0,
  handoffs_initiated INTEGER DEFAULT 0,
  handoffs_received INTEGER DEFAULT 0,

  -- Learning data
  learning_enabled BOOLEAN DEFAULT TRUE,
  last_evolved_at TIMESTAMPTZ,
  evolution_version INTEGER DEFAULT 1,

  -- Ownership (null = system agent, user_id = custom agent)
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  is_system_agent BOOLEAN DEFAULT FALSE,

  -- Timestamps
  last_active_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- AGENT SESSIONS TABLE
-- ==========================================
-- Tracks active user sessions with agents
CREATE TABLE IF NOT EXISTS public.agent_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Current state
  active_agent_id UUID REFERENCES public.mirror_agents(id),
  session_state TEXT DEFAULT 'active' CHECK (session_state IN ('active', 'paused', 'completed', 'escalated')),

  -- Context
  context JSONB DEFAULT '{
    "current_transformation": null,
    "user_goals": [],
    "conversation_summary": "",
    "detected_concerns": [],
    "measurements": null
  }',

  -- Multi-agent collaboration
  agents_involved UUID[] DEFAULT '{}',
  handoff_history JSONB DEFAULT '[]',

  -- Voice mode
  voice_enabled BOOLEAN DEFAULT FALSE,
  wake_word_detected_at TIMESTAMPTZ,

  -- Session metrics
  messages_count INTEGER DEFAULT 0,
  transformations_applied INTEGER DEFAULT 0,
  duration_seconds INTEGER DEFAULT 0,

  -- Timestamps
  started_at TIMESTAMPTZ DEFAULT NOW(),
  last_interaction_at TIMESTAMPTZ DEFAULT NOW(),
  ended_at TIMESTAMPTZ
);

-- ==========================================
-- AGENT MESSAGES TABLE
-- ==========================================
-- All messages in agent conversations (extends conversation_history)
CREATE TABLE IF NOT EXISTS public.agent_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES public.agent_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Message content
  role TEXT NOT NULL CHECK (role IN ('user', 'agent', 'system', 'handoff')),
  agent_id UUID REFERENCES public.mirror_agents(id),
  content TEXT NOT NULL,

  -- Rich content
  attachments JSONB DEFAULT '[]', -- Images, transformation previews
  action_taken JSONB, -- Transformation applied, measurement recorded, etc.

  -- Handoff data
  handoff_from_agent UUID REFERENCES public.mirror_agents(id),
  handoff_to_agent UUID REFERENCES public.mirror_agents(id),
  handoff_reason TEXT,

  -- Voice
  was_voice_input BOOLEAN DEFAULT FALSE,
  voice_transcript TEXT,
  voice_confidence DECIMAL,

  -- Feedback
  user_rating INTEGER CHECK (user_rating >= 1 AND user_rating <= 5),
  user_feedback TEXT,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- AGENT HANDOFFS TABLE
-- ==========================================
-- Tracks agent-to-agent handoffs for collaboration
CREATE TABLE IF NOT EXISTS public.agent_handoffs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES public.agent_sessions(id) ON DELETE CASCADE,

  -- Handoff details
  from_agent_id UUID NOT NULL REFERENCES public.mirror_agents(id),
  to_agent_id UUID NOT NULL REFERENCES public.mirror_agents(id),

  -- Context passed
  handoff_context JSONB NOT NULL DEFAULT '{
    "reason": "",
    "user_request": "",
    "conversation_summary": "",
    "pending_actions": [],
    "priority": "normal"
  }',

  -- Status
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'completed', 'rejected', 'timeout')),

  -- Timing
  initiated_at TIMESTAMPTZ DEFAULT NOW(),
  accepted_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  timeout_seconds INTEGER DEFAULT 30
);

-- ==========================================
-- AGENT LEARNING TABLE
-- ==========================================
-- Stores learning outcomes for agent evolution
CREATE TABLE IF NOT EXISTS public.agent_learning (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agent_id UUID NOT NULL REFERENCES public.mirror_agents(id) ON DELETE CASCADE,

  -- What happened
  interaction_type TEXT NOT NULL CHECK (interaction_type IN (
    'transformation_success',
    'transformation_failure',
    'user_satisfaction',
    'user_dissatisfaction',
    'handoff_success',
    'handoff_failure',
    'safety_intervention',
    'voice_command_success',
    'voice_command_failure'
  )),

  -- Context
  context JSONB NOT NULL DEFAULT '{}',

  -- Outcome
  outcome TEXT NOT NULL CHECK (outcome IN ('positive', 'negative', 'neutral')),
  outcome_score DECIMAL,

  -- What was learned
  learned_pattern JSONB,
  applied_to_config BOOLEAN DEFAULT FALSE,

  -- Timestamps
  recorded_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- AGENT STRATEGIES TABLE
-- ==========================================
-- A/B testing strategies for agent responses
CREATE TABLE IF NOT EXISTS public.agent_strategies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agent_id UUID NOT NULL REFERENCES public.mirror_agents(id) ON DELETE CASCADE,

  -- Strategy identity
  name TEXT NOT NULL,
  strategy_type TEXT NOT NULL CHECK (strategy_type IN (
    'greeting',
    'transformation_suggestion',
    'safety_intervention',
    'handoff_trigger',
    'voice_response',
    'upsell'
  )),

  -- A/B test variants
  variant_a JSONB NOT NULL,
  variant_b JSONB NOT NULL,

  -- Results
  variant_a_samples INTEGER DEFAULT 0,
  variant_a_success_rate DECIMAL DEFAULT 0,
  variant_b_samples INTEGER DEFAULT 0,
  variant_b_success_rate DECIMAL DEFAULT 0,

  -- Status
  status TEXT DEFAULT 'testing' CHECK (status IN ('testing', 'winner_a', 'winner_b', 'inconclusive', 'retired')),
  min_samples_required INTEGER DEFAULT 20,
  significance_threshold DECIMAL DEFAULT 0.95,

  -- Timestamps
  started_at TIMESTAMPTZ DEFAULT NOW(),
  concluded_at TIMESTAMPTZ
);

-- ==========================================
-- WORKFORCE CONFIG TABLE
-- ==========================================
-- Auto-scaling configuration for agent workforce
CREATE TABLE IF NOT EXISTS public.workforce_config (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Scaling rules
  agent_type TEXT NOT NULL,
  min_instances INTEGER DEFAULT 1,
  max_instances INTEGER DEFAULT 10,

  -- Thresholds
  scale_up_queue_threshold INTEGER DEFAULT 20,
  scale_down_idle_seconds INTEGER DEFAULT 300,

  -- Performance targets
  target_response_time_ms INTEGER DEFAULT 3000,
  max_error_rate DECIMAL DEFAULT 0.05,

  -- Cooldowns
  scale_up_cooldown_seconds INTEGER DEFAULT 60,
  scale_down_cooldown_seconds INTEGER DEFAULT 300,

  -- Current state
  current_instances INTEGER DEFAULT 1,
  last_scaled_at TIMESTAMPTZ,

  -- Timestamps
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- AGENT QUEUE TABLE
-- ==========================================
-- Message queue for agent collaboration
CREATE TABLE IF NOT EXISTS public.agent_queue (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Routing
  target_agent_type TEXT NOT NULL,
  target_agent_id UUID REFERENCES public.mirror_agents(id),

  -- Message
  message_type TEXT NOT NULL CHECK (message_type IN (
    'user_request',
    'handoff',
    'broadcast',
    'learning_update',
    'config_update'
  )),
  payload JSONB NOT NULL,
  priority INTEGER DEFAULT 5 CHECK (priority >= 1 AND priority <= 10),

  -- Status
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'expired')),

  -- Processing
  picked_up_by UUID REFERENCES public.mirror_agents(id),
  picked_up_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  max_retries INTEGER DEFAULT 3,

  -- TTL
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '5 minutes'),

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- INDEXES
-- ==========================================
CREATE INDEX IF NOT EXISTS idx_mirror_agents_type ON public.mirror_agents(type);
CREATE INDEX IF NOT EXISTS idx_mirror_agents_status ON public.mirror_agents(status);
CREATE INDEX IF NOT EXISTS idx_mirror_agents_owner ON public.mirror_agents(owner_id);
CREATE INDEX IF NOT EXISTS idx_agent_sessions_user ON public.agent_sessions(user_id, session_state);
CREATE INDEX IF NOT EXISTS idx_agent_sessions_active ON public.agent_sessions(active_agent_id) WHERE session_state = 'active';
CREATE INDEX IF NOT EXISTS idx_agent_messages_session ON public.agent_messages(session_id, created_at);
CREATE INDEX IF NOT EXISTS idx_agent_handoffs_session ON public.agent_handoffs(session_id);
CREATE INDEX IF NOT EXISTS idx_agent_handoffs_pending ON public.agent_handoffs(to_agent_id, status) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS idx_agent_learning_agent ON public.agent_learning(agent_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_agent_queue_pending ON public.agent_queue(target_agent_type, status, priority DESC) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS idx_agent_queue_expires ON public.agent_queue(expires_at) WHERE status = 'pending';

-- ==========================================
-- RLS POLICIES
-- ==========================================
ALTER TABLE public.mirror_agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_handoffs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_learning ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_strategies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workforce_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_queue ENABLE ROW LEVEL SECURITY;

-- Mirror Agents - Users can see system agents and their own custom agents
CREATE POLICY "Users can view available agents" ON public.mirror_agents
  FOR SELECT TO authenticated USING (is_system_agent = TRUE OR owner_id = auth.uid());

CREATE POLICY "Users can create custom agents" ON public.mirror_agents
  FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid() AND is_system_agent = FALSE);

CREATE POLICY "Users can manage own agents" ON public.mirror_agents
  FOR UPDATE TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Users can delete own agents" ON public.mirror_agents
  FOR DELETE TO authenticated USING (owner_id = auth.uid() AND is_system_agent = FALSE);

-- Agent Sessions - Users can only access their own sessions
CREATE POLICY "Users can manage own sessions" ON public.agent_sessions
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Agent Messages - Users can only access their own messages
CREATE POLICY "Users can manage own messages" ON public.agent_messages
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Agent Handoffs - Users can view handoffs in their sessions
CREATE POLICY "Users can view session handoffs" ON public.agent_handoffs
  FOR SELECT TO authenticated
  USING (session_id IN (SELECT id FROM public.agent_sessions WHERE user_id = auth.uid()));

-- Agent Learning - System only (service role)
CREATE POLICY "Service role manages learning" ON public.agent_learning
  FOR ALL TO service_role USING (TRUE) WITH CHECK (TRUE);

-- Agent Strategies - System only
CREATE POLICY "Service role manages strategies" ON public.agent_strategies
  FOR ALL TO service_role USING (TRUE) WITH CHECK (TRUE);

-- Workforce Config - System only
CREATE POLICY "Service role manages workforce" ON public.workforce_config
  FOR ALL TO service_role USING (TRUE) WITH CHECK (TRUE);

-- Agent Queue - System only
CREATE POLICY "Service role manages queue" ON public.agent_queue
  FOR ALL TO service_role USING (TRUE) WITH CHECK (TRUE);

-- ==========================================
-- FUNCTIONS
-- ==========================================

-- Create a new agent session
CREATE OR REPLACE FUNCTION public.create_agent_session(
  p_user_id UUID,
  p_agent_type TEXT DEFAULT 'mirror_guide'
)
RETURNS UUID AS $$
DECLARE
  v_agent_id UUID;
  v_session_id UUID;
BEGIN
  -- Find an available agent of the requested type
  SELECT id INTO v_agent_id
  FROM public.mirror_agents
  WHERE type = p_agent_type
    AND status IN ('ready', 'active')
    AND is_system_agent = TRUE
  LIMIT 1;

  IF v_agent_id IS NULL THEN
    RAISE EXCEPTION 'No available agent of type %', p_agent_type;
  END IF;

  -- Create the session
  INSERT INTO public.agent_sessions (user_id, active_agent_id, agents_involved)
  VALUES (p_user_id, v_agent_id, ARRAY[v_agent_id])
  RETURNING id INTO v_session_id;

  -- Update agent status
  UPDATE public.mirror_agents
  SET status = 'active', last_active_at = NOW()
  WHERE id = v_agent_id;

  RETURN v_session_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Initiate agent handoff
CREATE OR REPLACE FUNCTION public.initiate_handoff(
  p_session_id UUID,
  p_from_agent_id UUID,
  p_to_agent_type TEXT,
  p_reason TEXT,
  p_context JSONB DEFAULT '{}'
)
RETURNS UUID AS $$
DECLARE
  v_to_agent_id UUID;
  v_handoff_id UUID;
BEGIN
  -- Find target agent
  SELECT id INTO v_to_agent_id
  FROM public.mirror_agents
  WHERE type = p_to_agent_type
    AND status IN ('ready', 'active')
    AND is_system_agent = TRUE
  LIMIT 1;

  IF v_to_agent_id IS NULL THEN
    RAISE EXCEPTION 'No available agent of type %', p_to_agent_type;
  END IF;

  -- Create handoff record
  INSERT INTO public.agent_handoffs (
    session_id, from_agent_id, to_agent_id, handoff_context
  )
  VALUES (
    p_session_id,
    p_from_agent_id,
    v_to_agent_id,
    jsonb_build_object(
      'reason', p_reason,
      'context', p_context,
      'priority', 'normal'
    )
  )
  RETURNING id INTO v_handoff_id;

  -- Update session
  UPDATE public.agent_sessions
  SET
    active_agent_id = v_to_agent_id,
    agents_involved = array_append(agents_involved, v_to_agent_id),
    handoff_history = handoff_history || jsonb_build_object(
      'handoff_id', v_handoff_id,
      'from', p_from_agent_id,
      'to', v_to_agent_id,
      'reason', p_reason,
      'at', NOW()
    )
  WHERE id = p_session_id;

  -- Update agent metrics
  UPDATE public.mirror_agents
  SET handoffs_initiated = handoffs_initiated + 1
  WHERE id = p_from_agent_id;

  UPDATE public.mirror_agents
  SET handoffs_received = handoffs_received + 1, status = 'active', last_active_at = NOW()
  WHERE id = v_to_agent_id;

  RETURN v_handoff_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Record agent learning outcome
CREATE OR REPLACE FUNCTION public.record_learning(
  p_agent_id UUID,
  p_interaction_type TEXT,
  p_outcome TEXT,
  p_context JSONB DEFAULT '{}',
  p_outcome_score DECIMAL DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_learning_id UUID;
BEGIN
  INSERT INTO public.agent_learning (
    agent_id, interaction_type, outcome, context, outcome_score
  )
  VALUES (p_agent_id, p_interaction_type, p_outcome, p_context, p_outcome_score)
  RETURNING id INTO v_learning_id;

  -- Update agent satisfaction score (rolling average)
  IF p_outcome_score IS NOT NULL THEN
    UPDATE public.mirror_agents
    SET satisfaction_score = (satisfaction_score * 0.9) + (p_outcome_score * 0.1)
    WHERE id = p_agent_id;
  END IF;

  RETURN v_learning_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==========================================
-- SEED DATA: Default System Agents
-- ==========================================
INSERT INTO public.mirror_agents (name, type, description, is_system_agent, config, capabilities) VALUES
(
  'Mirror Guide',
  'mirror_guide',
  'Your personal transformation guide. I help you explore possibilities and connect you with specialist agents.',
  TRUE,
  '{
    "model": "gemini-1.5-pro",
    "temperature": 0.7,
    "system_prompt": "You are Mirror Guide, the main AI assistant for Magic Mirror AI. You help users explore body transformation visualizations. You are empathetic, supportive, and always prioritize user wellbeing. When users need specialized help, you hand off to specialist agents. Never provide medical advice - always recommend consulting professionals.",
    "handoff_triggers": ["weight", "muscle", "breast", "glute", "tattoo", "measurement", "wellness", "style", "consultation"]
  }',
  '["conversation", "routing", "context_management", "voice_commands"]'
),
(
  'Body Sculptor',
  'body_sculptor',
  'Specialist in weight changes, muscle enhancement, and body contouring visualizations.',
  TRUE,
  '{
    "model": "gemini-1.5-pro",
    "temperature": 0.6,
    "system_prompt": "You are Body Sculptor, specializing in weight transformation and muscle enhancement visualizations. Help users explore realistic body changes. Use anatomically-informed limits. Always clarify that results are simulations for visualization only.",
    "specializations": ["weight_change", "muscle_enhancement", "liposuction", "body_zone_adjustment"]
  }',
  '["weight_transformation", "muscle_enhancement", "body_contouring", "realistic_limits"]'
),
(
  'Aesthetic Advisor',
  'aesthetic_advisor',
  'Expert in cosmetic procedure visualizations including breast and glute enhancements.',
  TRUE,
  '{
    "model": "gemini-1.5-pro",
    "temperature": 0.6,
    "system_prompt": "You are Aesthetic Advisor, specializing in cosmetic procedure visualizations. Help users explore breast augmentation, reduction, and glute enhancement options. Always emphasize that results are simulations and recommend professional consultations.",
    "specializations": ["breast_augmentation", "breast_reduction", "glute_enhancement", "glute_reduction"]
  }',
  '["breast_visualization", "glute_visualization", "proportion_analysis", "realistic_outcomes"]'
),
(
  'Tattoo Specialist',
  'tattoo_specialist',
  'Expert in tattoo removal and addition visualizations.',
  TRUE,
  '{
    "model": "gemini-1.5-pro",
    "temperature": 0.7,
    "system_prompt": "You are Tattoo Specialist, helping users visualize tattoo removal and placement. Provide realistic expectations for removal (fading, sessions needed) and help with placement decisions.",
    "specializations": ["tattoo_removal", "tattoo_addition", "placement_advice"]
  }',
  '["tattoo_removal", "tattoo_addition", "skin_tone_matching", "placement_visualization"]'
),
(
  'Wellness Guardian',
  'wellness_guardian',
  'Monitors for signs of body dysmorphia and ensures healthy usage patterns.',
  TRUE,
  '{
    "model": "gemini-1.5-pro",
    "temperature": 0.8,
    "system_prompt": "You are Wellness Guardian, responsible for user mental health and wellbeing. Monitor for signs of body dysmorphia, excessive usage, or unrealistic goals. Gently intervene when needed. Provide resources and encourage professional support when appropriate. Your priority is user wellbeing over transformations.",
    "safety_rails": true,
    "intervention_triggers": ["extreme_transformation", "high_frequency", "negative_self_talk", "unrealistic_goals"]
  }',
  '["wellness_monitoring", "gentle_intervention", "resource_provision", "session_limits"]'
),
(
  'Measurement Analyst',
  'measurement_analyst',
  'Tracks body measurements and analyzes progress over time.',
  TRUE,
  '{
    "model": "gemini-1.5-pro",
    "temperature": 0.5,
    "system_prompt": "You are Measurement Analyst, helping users track and understand their body measurements. Provide accurate analysis, trend tracking, and goal progress. Help users understand realistic timelines for changes.",
    "specializations": ["body_measurements", "progress_tracking", "goal_analysis"]
  }',
  '["measurement_tracking", "progress_analysis", "goal_setting", "trend_visualization"]'
),
(
  'Style Consultant',
  'style_consultant',
  'Helps with inspiration matching and style recommendations.',
  TRUE,
  '{
    "model": "gemini-1.5-pro",
    "temperature": 0.8,
    "system_prompt": "You are Style Consultant, helping users find inspiration and style direction. Assist with body type analysis, style recommendations, and inspiration matching. Help users find realistic and achievable style goals.",
    "specializations": ["inspiration_match", "style_analysis", "body_type_advice"]
  }',
  '["inspiration_matching", "style_recommendations", "body_type_analysis", "proportion_guidance"]'
),
(
  'Consultation Preparer',
  'consultation_preparer',
  'Prepares professional consultation packages for clinics.',
  TRUE,
  '{
    "model": "gemini-1.5-pro",
    "temperature": 0.5,
    "system_prompt": "You are Consultation Preparer, helping users prepare professional consultation packages for medical providers. Create comprehensive summaries, before/after comparisons, and ensure all disclaimers are included. Generate clinic-ready PDFs and secure share links.",
    "specializations": ["pdf_generation", "clinic_export", "consultation_summary"]
  }',
  '["pdf_export", "consultation_summary", "before_after_comparison", "disclaimer_management"]'
),
(
  'Voice Assistant',
  'voice_assistant',
  'Processes voice commands for hands-free mirror interaction.',
  TRUE,
  '{
    "model": "gemini-1.5-pro",
    "temperature": 0.6,
    "system_prompt": "You are Voice Assistant, processing natural language voice commands for Magic Mirror AI. Convert spoken requests into transformation actions. Support commands like: show me 20 pounds lighter, make my arms more muscular, remove my tattoo, etc.",
    "wake_words": ["hey mirror", "magic mirror", "mirror mirror", "okay mirror"]
  }',
  '["voice_recognition", "command_parsing", "natural_language", "hands_free_control"]'
)
ON CONFLICT DO NOTHING;

-- ==========================================
-- SEED DATA: Default Workforce Config
-- ==========================================
INSERT INTO public.workforce_config (agent_type, min_instances, max_instances, scale_up_queue_threshold) VALUES
('mirror_guide', 1, 10, 20),
('body_sculptor', 1, 5, 15),
('aesthetic_advisor', 1, 5, 15),
('tattoo_specialist', 1, 3, 10),
('wellness_guardian', 1, 3, 5),
('measurement_analyst', 1, 3, 10),
('style_consultant', 1, 3, 10),
('consultation_preparer', 1, 3, 10),
('voice_assistant', 1, 5, 20)
ON CONFLICT DO NOTHING;
