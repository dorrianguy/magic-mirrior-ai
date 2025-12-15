import { createClient } from './supabase';
import type { UserProfile, MirrorCard, Transformation, MirrorAgent, AgentSession } from './supabase';

const supabase = createClient();

// ================================
// AUTH FUNCTIONS
// ================================

export async function signUp(email: string, password: string, name?: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        name: name || email.split('@')[0],
      },
    },
  });

  if (error) throw error;
  return data;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw error;
  return data;
}

export async function signInWithOAuth(provider: 'google' | 'github') {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
    },
  });

  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getSession() {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) throw error;
  return session;
}

export async function getUser() {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  return user;
}

// ================================
// PROFILE FUNCTIONS
// ================================

export async function getProfile(): Promise<UserProfile | null> {
  const user = await getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (error) throw error;
  return data;
}

export async function updateProfile(updates: Partial<UserProfile>) {
  const user = await getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('user_profiles')
    .update(updates)
    .eq('id', user.id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// ================================
// MIRROR CARD FUNCTIONS
// ================================

export async function getMirrorCards(): Promise<MirrorCard[]> {
  const user = await getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('mirror_cards')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function getMirrorCard(id: string): Promise<MirrorCard | null> {
  const { data, error } = await supabase
    .from('mirror_cards')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw error;
  return data;
}

export async function createMirrorCard(card: Partial<MirrorCard>): Promise<MirrorCard> {
  const user = await getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('mirror_cards')
    .insert({
      user_id: user.id,
      ...card,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateMirrorCard(id: string, updates: Partial<MirrorCard>): Promise<MirrorCard> {
  const { data, error } = await supabase
    .from('mirror_cards')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteMirrorCard(id: string) {
  const { error } = await supabase
    .from('mirror_cards')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

export async function shareMirrorCard(id: string, expiresInHours: number = 24): Promise<string> {
  const shareToken = crypto.randomUUID().replace(/-/g, '').substring(0, 16);
  const expiresAt = new Date(Date.now() + expiresInHours * 60 * 60 * 1000).toISOString();

  const { error } = await supabase
    .from('mirror_cards')
    .update({
      shared: true,
      share_token: shareToken,
      share_expires_at: expiresAt,
    })
    .eq('id', id);

  if (error) throw error;
  return shareToken;
}

// ================================
// TRANSFORMATION FUNCTIONS
// ================================

export async function saveTransformation(transformation: Partial<Transformation>): Promise<Transformation> {
  const user = await getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('transformations')
    .insert({
      user_id: user.id,
      ...transformation,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getTransformationsForCard(cardId: string): Promise<Transformation[]> {
  const { data, error } = await supabase
    .from('transformations')
    .select('*')
    .eq('card_id', cardId)
    .order('order_index', { ascending: true });

  if (error) throw error;
  return data || [];
}

// ================================
// AGENT FUNCTIONS
// ================================

export async function getAvailableAgents(): Promise<MirrorAgent[]> {
  const { data, error } = await supabase
    .from('mirror_agents')
    .select('*')
    .eq('is_system_agent', true)
    .in('status', ['ready', 'active']);

  if (error) throw error;
  return data || [];
}

export async function startAgentSession(agentType: string = 'mirror_guide'): Promise<string> {
  const user = await getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase.rpc('create_agent_session', {
    p_user_id: user.id,
    p_agent_type: agentType,
  });

  if (error) throw error;
  return data;
}

export async function getAgentSession(sessionId: string): Promise<AgentSession | null> {
  const { data, error } = await supabase
    .from('agent_sessions')
    .select('*')
    .eq('id', sessionId)
    .single();

  if (error) throw error;
  return data;
}

export async function endAgentSession(sessionId: string) {
  const { error } = await supabase
    .from('agent_sessions')
    .update({
      session_state: 'completed',
      ended_at: new Date().toISOString(),
    })
    .eq('id', sessionId);

  if (error) throw error;
}

// ================================
// USAGE TRACKING
// ================================

export async function checkUsageLimit(): Promise<{ allowed: boolean; remaining: number; limit: number }> {
  const profile = await getProfile();
  if (!profile) {
    return { allowed: false, remaining: 0, limit: 0 };
  }

  const limits: Record<string, number> = {
    free: 3,
    basic: 20,
    pro: 100,
    clinic: 1000,
  };

  const limit = limits[profile.subscription_tier] || 3;
  const used = profile.transformations_today || 0;

  return {
    allowed: used < limit,
    remaining: Math.max(0, limit - used),
    limit,
  };
}

export async function incrementUsage(): Promise<number> {
  const user = await getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase.rpc('increment_transformation_count', {
    user_uuid: user.id,
  });

  if (error) throw error;
  return data;
}

// ================================
// PENDING TRANSFORMATION (for try-before-buy)
// ================================

export function savePendingTransformation(transformation: {
  type: string;
  params: Record<string, any>;
  previewUrl?: string;
}) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('pendingTransformation', JSON.stringify(transformation));
  }
}

export function getPendingTransformation(): { type: string; params: Record<string, any>; previewUrl?: string } | null {
  if (typeof window === 'undefined') return null;
  const data = localStorage.getItem('pendingTransformation');
  return data ? JSON.parse(data) : null;
}

export function clearPendingTransformation() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('pendingTransformation');
  }
}
