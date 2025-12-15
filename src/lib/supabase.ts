// Magic Mirror AI - Supabase Client
// ==================================

import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types/database';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase credentials not found. Running in local-only mode.');
}

export const supabase = createClient<Database>(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key',
  {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true
    }
  }
);

// ==========================================
// AUTH HELPERS
// ==========================================

export const signUp = async (email: string, password: string) => {
  const { data, error } = await (supabase as any).auth.signUp({
    email,
    password,
    options: {
      data: {
        age_verified: true,
        consents: {
          terms_v1: true,
          privacy_v1: true,
          medical_disclaimer_v1: true
        }
      }
    }
  });
  return { data, error };
};

export const signIn = async (email: string, password: string) => {
  const { data, error } = await (supabase as any).auth.signInWithPassword({
    email,
    password
  });
  return { data, error };
};

export const signOut = async () => {
  const { error } = await supabase.auth.signOut();
  return { error };
};

export const getCurrentUser = async () => {
  const { data: { user }, error } = await supabase.auth.getUser();
  return { user, error };
};

// ==========================================
// USER PROFILE HELPERS
// ==========================================

export const getUserProfile = async (userId: string) => {
  const { data, error } = await (supabase as any)
    .from('user_profiles')
    .select('*')
    .eq('id', userId)
    .single();
  return { data, error };
};

export const updateUserProfile = async (userId: string, updates: Record<string, unknown>) => {
  const { data, error } = await (supabase as any)
    .from('user_profiles')
    .update(updates)
    .eq('id', userId)
    .select()
    .single();
  return { data, error };
};

// ==========================================
// MIRROR CARDS HELPERS
// ==========================================

export const saveMirrorCard = async (card: Database['public']['Tables']['mirror_cards']['Insert']) => {
  const { data, error } = await (supabase as any)
    .from('mirror_cards')
    .insert(card)
    .select()
    .single();
  return { data, error };
};

export const getMirrorCards = async (userId: string, limit = 50) => {
  const { data, error } = await (supabase as any)
    .from('mirror_cards')
    .select('*, transformations(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);
  return { data, error };
};

export const deleteMirrorCard = async (cardId: string) => {
  const { error } = await supabase
    .from('mirror_cards')
    .delete()
    .eq('id', cardId);
  return { error };
};

export const shareMirrorCard = async (cardId: string, expiresInHours = 24) => {
  const shareToken = crypto.randomUUID().replace(/-/g, '').substring(0, 16);
  const expiresAt = new Date(Date.now() + expiresInHours * 60 * 60 * 1000).toISOString();

  const { data, error } = await (supabase as any)
    .from('mirror_cards')
    .update({
      shared: true,
      share_token: shareToken,
      share_expires_at: expiresAt
    })
    .eq('id', cardId)
    .select()
    .single();

  return { data, error, shareUrl: data ? `${window.location.origin}/share/${shareToken}` : null };
};

// ==========================================
// TRANSFORMATIONS HELPERS
// ==========================================

export const saveTransformation = async (transformation: Database['public']['Tables']['transformations']['Insert']) => {
  const { data, error } = await (supabase as any)
    .from('transformations')
    .insert(transformation)
    .select()
    .single();
  return { data, error };
};

export const getTransformationsForCard = async (cardId: string) => {
  const { data, error } = await (supabase as any)
    .from('transformations')
    .select('*')
    .eq('card_id', cardId)
    .order('order_index', { ascending: true });
  return { data, error };
};

// ==========================================
// BODY MEASUREMENTS HELPERS
// ==========================================

export const saveMeasurement = async (measurement: Database['public']['Tables']['body_measurements']['Insert']) => {
  const { data, error } = await (supabase as any)
    .from('body_measurements')
    .insert(measurement)
    .select()
    .single();
  return { data, error };
};

export const getMeasurementHistory = async (userId: string, limit = 30) => {
  const { data, error } = await (supabase as any)
    .from('body_measurements')
    .select('*')
    .eq('user_id', userId)
    .order('measured_at', { ascending: false })
    .limit(limit);
  return { data, error };
};

// ==========================================
// CONVERSATION HISTORY HELPERS
// ==========================================

export const saveConversation = async (message: Database['public']['Tables']['conversation_history']['Insert']) => {
  const { data, error } = await (supabase as any)
    .from('conversation_history')
    .insert(message)
    .select()
    .single();
  return { data, error };
};

export const getSessionHistory = async (sessionId: string) => {
  const { data, error } = await (supabase as any)
    .from('conversation_history')
    .select('*')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: true });
  return { data, error };
};

// ==========================================
// CONSENT HELPERS
// ==========================================

export const recordConsent = async (consent: Database['public']['Tables']['consent_records']['Insert']) => {
  const { data, error } = await (supabase as any)
    .from('consent_records')
    .insert(consent)
    .select()
    .single();
  return { data, error };
};

export const getUserConsents = async (userId: string) => {
  const { data, error } = await (supabase as any)
    .from('consent_records')
    .select('*')
    .eq('user_id', userId)
    .is('withdrawn_at', null);
  return { data, error };
};

// ==========================================
// STORAGE HELPERS
// ==========================================

export const uploadImage = async (
  bucket: 'user-uploads' | 'transformation-results' | 'shared-results',
  userId: string,
  file: File | Blob,
  fileName?: string
) => {
  const name = fileName || `${Date.now()}-${Math.random().toString(36).substring(7)}.png`;
  const path = `${userId}/${name}`;

  const { data, error } = await (supabase as any).storage
    .from(bucket)
    .upload(path, file, {
      cacheControl: '3600',
      upsert: false
    });

  if (error) return { url: null, error };

  const { data: urlData } = supabase.storage
    .from(bucket)
    .getPublicUrl(path);

  return { url: urlData.publicUrl, error: null };
};

export const deleteImage = async (
  bucket: 'user-uploads' | 'transformation-results' | 'shared-results',
  path: string
) => {
  const { error } = await supabase.storage
    .from(bucket)
    .remove([path]);
  return { error };
};

// ==========================================
// SUBSCRIPTION HELPERS
// ==========================================

export const getSubscription = async (userId: string) => {
  const { data, error } = await (supabase as any)
    .from('subscriptions')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'active')
    .single();
  return { data, error };
};

export const checkUsageLimit = async (userId: string): Promise<{ allowed: boolean; remaining: number; limit: number }> => {
  const { data: profile } = await getUserProfile(userId);
  const { data: subscription } = await getSubscription(userId);

  const limits: Record<string, number> = {
    free: 3,
    basic: 20,
    pro: 100,
    clinic: 1000
  };

  const tier = subscription?.plan || profile?.subscription_tier || 'free';
  const limit = limits[tier] || 3;
  const used = profile?.transformations_today || 0;

  return {
    allowed: used < limit,
    remaining: Math.max(0, limit - used),
    limit
  };
};

// ==========================================
// CLINIC EXPORT HELPERS
// ==========================================

export const createClinicExport = async (
  cardId: string,
  userId: string,
  options: {
    clinicName?: string;
    providerEmail?: string;
    expiresInDays?: number;
  } = {}
) => {
  const shareLink = crypto.randomUUID().replace(/-/g, '');
  const expiresAt = new Date(Date.now() + (options.expiresInDays || 7) * 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await (supabase as any)
    .from('clinic_exports')
    .insert({
      card_id: cardId,
      user_id: userId,
      export_type: 'link',
      share_link: shareLink,
      clinic_name: options.clinicName,
      provider_email: options.providerEmail,
      expires_at: expiresAt
    })
    .select()
    .single();

  return {
    data,
    error,
    shareUrl: data ? `${window.location.origin}/consult/${shareLink}` : null
  };
};

export default supabase;
