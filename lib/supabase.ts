import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

// ==========================================
// DATABASE TYPES
// ==========================================

export interface UserProfile {
  id: string;
  email: string | null;
  name: string | null;
  avatar_url: string | null;
  body_type: 'ectomorph' | 'mesomorph' | 'endomorph' | 'combination' | null;
  body_shape: 'hourglass' | 'pear' | 'apple' | 'rectangle' | 'inverted-triangle' | null;
  subscription_tier: 'free' | 'basic' | 'pro' | 'clinic';
  stripe_customer_id: string | null;
  transformations_today: number;
  flagged_for_wellness: boolean;
  created_at: string;
  updated_at: string;
}

export interface MirrorCard {
  id: string;
  user_id: string;
  source_image_url: string | null;
  result_image_url: string | null;
  thumbnail_url: string | null;
  front_image_url: string | null;
  left_image_url: string | null;
  right_image_url: string | null;
  back_image_url: string | null;
  symmetry_score: number | null;
  emotion_balance: string | null;
  light_harmony: number | null;
  transformation_summary: Record<string, any>;
  notes: string | null;
  tags: string[] | null;
  favorite: boolean;
  shared: boolean;
  share_token: string | null;
  created_at: string;
  updated_at: string;
}

export interface Transformation {
  id: string;
  user_id: string;
  card_id: string | null;
  type: string;
  params: Record<string, any>;
  intensity: number;
  target_region: string | null;
  order_index: number;
  created_at: string;
}

export interface MirrorAgent {
  id: string;
  name: string;
  type: string;
  description: string | null;
  status: 'ready' | 'active' | 'busy' | 'paused' | 'learning';
  config: Record<string, any>;
  capabilities: string[];
  satisfaction_score: number;
  is_system_agent: boolean;
  created_at: string;
}

export interface AgentSession {
  id: string;
  user_id: string;
  active_agent_id: string;
  session_state: 'active' | 'paused' | 'completed' | 'escalated';
  context: Record<string, any>;
  agents_involved: string[];
  voice_enabled: boolean;
  messages_count: number;
  started_at: string;
}

export interface Subscription {
  id: string;
  user_id: string;
  stripe_subscription_id: string;
  plan: 'basic' | 'pro' | 'clinic';
  status: 'active' | 'canceled' | 'past_due' | 'trialing' | 'paused';
  current_period_start: string;
  current_period_end: string;
  created_at: string;
  updated_at: string;
}
