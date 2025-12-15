// Magic Mirror AI - Onboarding Hook
// ==================================

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase';

export type UserIntent = 'cosmetic_procedures' | 'fitness_goals' | 'clinic_use' | 'exploring';

export interface OnboardingState {
  currentStep: number;
  userIntent: UserIntent | null;
  photoUploaded: boolean;
  completed: boolean;
}

export interface OnboardingData {
  user_intent?: UserIntent;
  onboarding_step?: number;
  onboarding_completed?: boolean;
  onboarding_completed_at?: string;
}

export function useOnboarding() {
  const [state, setState] = useState<OnboardingState>({
    currentStep: 0,
    userIntent: null,
    photoUploaded: false,
    completed: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient();

  // Load onboarding state from database
  useEffect(() => {
    loadOnboardingState();
  }, []);

  const loadOnboardingState = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setError('No user found');
        setLoading(false);
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profileError) {
        console.error('Error loading onboarding state:', profileError);
        setError(profileError.message);
        setLoading(false);
        return;
      }

      if (profile) {
        setState({
          currentStep: (profile as any).onboarding_step || 0,
          userIntent: (profile as any).user_intent as UserIntent || null,
          photoUploaded: false,
          completed: (profile as any).onboarding_completed || false,
        });
      }
    } catch (err) {
      console.error('Error in loadOnboardingState:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const updateOnboardingState = async (updates: OnboardingData) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        throw new Error('No user found');
      }

      const { error: updateError } = await supabase
        .from('user_profiles')
        .update(updates as any)
        .eq('id', user.id);

      if (updateError) {
        throw updateError;
      }

      setState(prev => ({
        ...prev,
        currentStep: updates.onboarding_step ?? prev.currentStep,
        userIntent: updates.user_intent ?? prev.userIntent,
        completed: updates.onboarding_completed ?? prev.completed,
      }));

      return { success: true };
    } catch (err) {
      console.error('Error updating onboarding state:', err);
      setError(err instanceof Error ? err.message : 'Failed to update onboarding state');
      return { success: false, error: err };
    }
  };

  const nextStep = async () => {
    const newStep = state.currentStep + 1;
    await updateOnboardingState({ onboarding_step: newStep });
  };

  const prevStep = async () => {
    const newStep = Math.max(0, state.currentStep - 1);
    await updateOnboardingState({ onboarding_step: newStep });
  };

  const setUserIntent = async (intent: UserIntent) => {
    await updateOnboardingState({ user_intent: intent });
  };

  const setPhotoUploaded = (uploaded: boolean) => {
    setState(prev => ({ ...prev, photoUploaded: uploaded }));
  };

  const completeOnboarding = async () => {
    const now = new Date().toISOString();
    await updateOnboardingState({
      onboarding_completed: true,
      onboarding_completed_at: now,
      onboarding_step: 4,
    });
  };

  const skipOnboarding = async () => {
    const now = new Date().toISOString();
    await updateOnboardingState({
      onboarding_completed: true,
      onboarding_completed_at: now,
    });
  };

  return {
    state,
    loading,
    error,
    nextStep,
    prevStep,
    setUserIntent,
    setPhotoUploaded,
    completeOnboarding,
    skipOnboarding,
    reload: loadOnboardingState,
  };
}
