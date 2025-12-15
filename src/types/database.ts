// Magic Mirror AI - Database Types
// =================================
// Auto-generated types for Supabase tables

export interface Database {
  public: {
    Tables: {
      user_profiles: {
        Row: {
          id: string;
          email: string | null;
          name: string | null;
          avatar_url: string | null;
          body_type: 'ectomorph' | 'mesomorph' | 'endomorph' | 'combination' | null;
          body_shape: 'hourglass' | 'pear' | 'apple' | 'rectangle' | 'inverted-triangle' | null;
          preferred_style: 'athletic' | 'curvy' | 'slim' | 'natural' | null;
          measurement_unit: 'imperial' | 'metric';
          privacy_mode: boolean;
          save_to_cloud: boolean;
          voice_enabled: boolean;
          auto_speak: boolean;
          subscription_tier: 'free' | 'basic' | 'pro' | 'clinic';
          stripe_customer_id: string | null;
          session_count: number;
          transformations_today: number;
          last_transformation_date: string | null;
          flagged_for_wellness: boolean;
          last_wellness_check: string | null;
          wellness_score: number;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['user_profiles']['Row']> & { id: string };
        Update: Partial<Database['public']['Tables']['user_profiles']['Row']>;
      };

      body_measurements: {
        Row: {
          id: string;
          user_id: string;
          height_inches: number | null;
          weight_lbs: number | null;
          shoulder_width_inches: number | null;
          chest_inches: number | null;
          waist_inches: number | null;
          hip_inches: number | null;
          thigh_inches: number | null;
          calf_inches: number | null;
          arm_inches: number | null;
          neck_inches: number | null;
          body_fat_percent: number | null;
          waist_to_hip_ratio: number | null;
          bmi: number | null;
          is_goal: boolean;
          goal_name: string | null;
          measured_at: string;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['body_measurements']['Row']> & { user_id: string };
        Update: Partial<Database['public']['Tables']['body_measurements']['Row']>;
      };

      mirror_cards: {
        Row: {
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
          transformation_summary: Record<string, unknown>;
          before_measurements: Record<string, unknown> | null;
          after_measurements: Record<string, unknown> | null;
          notes: string | null;
          tags: string[] | null;
          favorite: boolean;
          shared: boolean;
          share_token: string | null;
          share_expires_at: string | null;
          exported_to_pdf: boolean;
          consultation_link: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['mirror_cards']['Row']> & { user_id: string };
        Update: Partial<Database['public']['Tables']['mirror_cards']['Row']>;
      };

      transformations: {
        Row: {
          id: string;
          user_id: string;
          card_id: string | null;
          type: TransformationType;
          params: Record<string, unknown>;
          intensity: number;
          target_region: string | null;
          order_index: number;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['transformations']['Row']> & {
          user_id: string;
          type: TransformationType;
        };
        Update: Partial<Database['public']['Tables']['transformations']['Row']>;
      };

      conversation_history: {
        Row: {
          id: string;
          user_id: string;
          session_id: string;
          role: 'user' | 'agent' | 'system';
          agent_type: AgentType | null;
          content: string;
          action: Record<string, unknown> | null;
          was_voice_input: boolean;
          voice_confidence: number | null;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['conversation_history']['Row']> & {
          user_id: string;
          session_id: string;
          role: 'user' | 'agent' | 'system';
          content: string;
        };
        Update: Partial<Database['public']['Tables']['conversation_history']['Row']>;
      };

      consent_records: {
        Row: {
          id: string;
          user_id: string;
          consent_type: ConsentType;
          version: string;
          consented_at: string;
          ip_address: string | null;
          user_agent: string | null;
          withdrawn_at: string | null;
          withdrawal_reason: string | null;
        };
        Insert: Partial<Database['public']['Tables']['consent_records']['Row']> & {
          user_id: string;
          consent_type: ConsentType;
          version: string;
        };
        Update: Partial<Database['public']['Tables']['consent_records']['Row']>;
      };

      inspiration_presets: {
        Row: {
          id: string;
          name: string;
          category: 'celebrity' | 'fitness' | 'athletic' | 'custom' | 'body_type' | null;
          description: string | null;
          thumbnail_url: string | null;
          reference_image_url: string | null;
          proportions: Record<string, unknown>;
          is_public: boolean;
          is_featured: boolean;
          created_by: string | null;
          use_count: number;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['inspiration_presets']['Row']> & {
          name: string;
        };
        Update: Partial<Database['public']['Tables']['inspiration_presets']['Row']>;
      };

      subscriptions: {
        Row: {
          id: string;
          user_id: string;
          stripe_subscription_id: string;
          stripe_price_id: string | null;
          plan: 'basic' | 'pro' | 'clinic';
          status: 'active' | 'canceled' | 'past_due' | 'trialing' | 'paused';
          current_period_start: string | null;
          current_period_end: string | null;
          transformations_limit: number | null;
          storage_limit_mb: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['subscriptions']['Row']> & {
          user_id: string;
          stripe_subscription_id: string;
          plan: 'basic' | 'pro' | 'clinic';
        };
        Update: Partial<Database['public']['Tables']['subscriptions']['Row']>;
      };

      clinic_exports: {
        Row: {
          id: string;
          user_id: string;
          card_id: string;
          export_type: 'pdf' | 'link' | 'email' | null;
          pdf_url: string | null;
          share_link: string | null;
          clinic_name: string | null;
          provider_email: string | null;
          patient_name: string | null;
          access_code: string | null;
          expires_at: string | null;
          access_count: number;
          max_access_count: number;
          jws_signature: string | null;
          created_at: string;
          last_accessed_at: string | null;
        };
        Insert: Partial<Database['public']['Tables']['clinic_exports']['Row']> & {
          user_id: string;
          card_id: string;
        };
        Update: Partial<Database['public']['Tables']['clinic_exports']['Row']>;
      };
    };
  };
}

// ==========================================
// ENUM TYPES
// ==========================================

export type TransformationType =
  | 'weight_change'
  | 'breast_augmentation'
  | 'breast_reduction'
  | 'glute_enhancement'
  | 'glute_reduction'
  | 'liposuction'
  | 'muscle_enhancement'
  | 'tattoo_removal'
  | 'tattoo_addition'
  | 'body_zone_adjustment'
  | 'inspiration_match'
  | 'face_symmetry'
  | 'face_contour';

export type AgentType =
  | 'mirror_guide'
  | 'style_advisor'
  | 'transformation_coach'
  | 'wellness_companion'
  | 'measurement_analyst'
  | 'comparison_expert'
  | 'consultation_assistant';

export type ConsentType =
  | 'terms_of_service'
  | 'privacy_policy'
  | 'medical_disclaimer'
  | 'image_processing'
  | 'data_storage'
  | 'marketing_emails'
  | 'age_verification';

export type SubscriptionTier = 'free' | 'basic' | 'pro' | 'clinic';

export type BodyType = 'ectomorph' | 'mesomorph' | 'endomorph' | 'combination';

export type BodyShape = 'hourglass' | 'pear' | 'apple' | 'rectangle' | 'inverted-triangle';

// ==========================================
// TRANSFORMATION PARAMS TYPES
// ==========================================

export interface WeightChangeParams {
  targetWeightLbs: number;
  currentWeightLbs: number;
  distribution: 'even' | 'upper' | 'lower' | 'midsection';
}

export interface BreastAugmentationParams {
  targetCupSize: 'AA' | 'A' | 'B' | 'C' | 'D' | 'DD' | 'E' | 'F';
  currentCupSize: 'AA' | 'A' | 'B' | 'C' | 'D' | 'DD' | 'E' | 'F';
  profile: 'natural' | 'moderate' | 'high';
  projection: 'low' | 'moderate' | 'high';
}

export interface GluteEnhancementParams {
  targetSize: 'subtle' | 'moderate' | 'enhanced' | 'dramatic';
  shape: 'round' | 'heart' | 'square' | 'v-shape';
  lift: boolean;
}

export interface LiposuctionParams {
  zones: ('abdomen' | 'flanks' | 'thighs' | 'arms' | 'chin' | 'back' | 'chest')[];
  intensityByZone: Record<string, number>;
}

export interface MuscleEnhancementParams {
  muscleGroups: ('chest' | 'shoulders' | 'arms' | 'abs' | 'back' | 'glutes' | 'legs')[];
  intensityByGroup: Record<string, number>;
  definition: 'toned' | 'athletic' | 'muscular' | 'bodybuilder';
}

export interface TattooRemovalParams {
  regions: { x: number; y: number; width: number; height: number }[];
  blendIntensity: number;
}

export interface InspirationMatchParams {
  referenceImageUrl: string;
  matchAspects: ('proportions' | 'posture' | 'muscle_definition' | 'body_fat')[];
  blendPercentage: number;
}

// ==========================================
// HELPER TYPES
// ==========================================

export type MirrorCard = Database['public']['Tables']['mirror_cards']['Row'];
export type Transformation = Database['public']['Tables']['transformations']['Row'];
export type UserProfile = Database['public']['Tables']['user_profiles']['Row'];
export type BodyMeasurement = Database['public']['Tables']['body_measurements']['Row'];
export type ConversationMessage = Database['public']['Tables']['conversation_history']['Row'];
export type ConsentRecord = Database['public']['Tables']['consent_records']['Row'];
export type InspirationPreset = Database['public']['Tables']['inspiration_presets']['Row'];
export type Subscription = Database['public']['Tables']['subscriptions']['Row'];
export type ClinicExport = Database['public']['Tables']['clinic_exports']['Row'];
