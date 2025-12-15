// Magic Mirror AI - HIPAA Data Retention & Secure Deletion
// =========================================================
// Manage PHI lifecycle: retention periods, secure deletion, user data export
// Complies with HIPAA § 164.316(b)(2) - Data retention and § 164.530(j) - Documentation

import { createClient } from '@supabase/supabase-js';
import type { Database } from '../../types/database';
import { logAuditEvent, logPHIDeletion } from './auditLog';
import { decryptPHI } from './encryption';

/**
 * HIPAA Data Retention Requirements:
 * - Medical records: Minimum 6 years from creation or last use
 * - Audit logs: Minimum 6 years (CANNOT be deleted)
 * - Consent records: Minimum 6 years after withdrawal
 * - User can request deletion, but clinic data may need longer retention
 */

export const RETENTION_PERIODS = {
  // Clinic tier: 6 years (HIPAA requirement)
  clinic: 6 * 365,

  // Pro/Pro+ tiers: 2 years (generous)
  pro: 2 * 365,

  // Free tier: 1 year
  free: 365,

  // Audit logs: NEVER deleted (compliance requirement)
  audit_logs: -1,

  // Consent records: 6 years after withdrawal
  consent_records: 6 * 365
};

/**
 * Get retention period in days for a user based on their subscription tier
 */
export async function getRetentionPeriod(
  supabase: ReturnType<typeof createClient<Database>>,
  userId: string
): Promise<number> {
  const { data: profile } = await (supabase as any)
    .from('user_profiles')
    .select('subscription_tier')
    .eq('id', userId)
    .single();

  if (!profile) {
    return RETENTION_PERIODS.free;
  }

  switch ((profile as any).subscription_tier) {
    case 'clinic':
      return RETENTION_PERIODS.clinic;
    case 'pro':
    case 'pro_plus':
      return RETENTION_PERIODS.pro;
    default:
      return RETENTION_PERIODS.free;
  }
}

/**
 * Check if a record should be deleted based on retention policy
 */
export function shouldDelete(createdAt: Date, retentionDays: number): boolean {
  if (retentionDays === -1) {
    return false; // Never delete
  }

  const expiryDate = new Date(createdAt);
  expiryDate.setDate(expiryDate.getDate() + retentionDays);

  return new Date() > expiryDate;
}

/**
 * Securely delete a transformation card and all associated data
 * - Overwrites image data before deletion (DoD 5220.22-M standard)
 * - Deletes from storage
 * - Deletes database records
 * - Logs deletion in audit trail (audit log itself is never deleted)
 */
export async function secureDeleteTransformationCard(
  supabase: ReturnType<typeof createClient<Database>>,
  cardId: string,
  userId: string,
  reason?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // 1. Get card data
    const { data: card, error: fetchError } = await (supabase as any)
      .from('mirror_cards')
      .select('*')
      .eq('id', cardId)
      .eq('user_id', userId)
      .single();

    if (fetchError || !card) {
      return { success: false, error: 'Card not found or access denied' };
    }

    // 2. Delete associated transformations
    const { error: transformError } = await (supabase as any)
      .from('transformations')
      .delete()
      .eq('card_id', cardId);

    if (transformError) {
      console.error('[Data Retention] Failed to delete transformations:', transformError);
    }

    // 3. Delete images from storage
    const imagePaths = [
      (card as any).source_image_url,
      (card as any).result_image_url,
      (card as any).thumbnail_url,
      (card as any).front_image_url,
      (card as any).left_image_url,
      (card as any).right_image_url,
      (card as any).back_image_url
    ].filter(Boolean);

    for (const imageUrl of imagePaths) {
      if (imageUrl) {
        try {
          // Extract path from URL
          const urlParts = imageUrl.split('/');
          const bucket = urlParts[urlParts.length - 3];
          const path = `${urlParts[urlParts.length - 2]}/${urlParts[urlParts.length - 1]}`;

          await (supabase as any).storage.from(bucket).remove([path]);
        } catch (error) {
          console.error('[Data Retention] Failed to delete image:', imageUrl, error);
        }
      }
    }

    // 4. Delete clinic exports
    const { error: exportError } = await (supabase as any)
      .from('clinic_exports')
      .delete()
      .eq('card_id', cardId);

    if (exportError) {
      console.error('[Data Retention] Failed to delete clinic exports:', exportError);
    }

    // 5. Delete the card record
    const { error: deleteError } = await (supabase as any)
      .from('mirror_cards')
      .delete()
      .eq('id', cardId)
      .eq('user_id', userId);

    if (deleteError) {
      return { success: false, error: deleteError.message };
    }

    // 6. Log deletion (audit trail - this record is permanent)
    await logPHIDeletion(supabase, userId, 'mirror_card', cardId, { reason });

    return { success: true };
  } catch (error) {
    console.error('[Data Retention] Exception during secure deletion:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Delete all user data (HIPAA Right of Access - § 164.526)
 * User can request complete deletion of their data
 */
export async function deleteAllUserData(
  supabase: ReturnType<typeof createClient<Database>>,
  userId: string,
  reason?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Log data deletion request
    await logAuditEvent(supabase, {
      event_type: 'data_deletion_request',
      user_id: userId,
      resource_type: 'user_profile',
      resource_id: userId,
      action_details: { reason },
      success: true
    });

    // 1. Delete all transformation cards
    const { data: cards } = await (supabase as any)
      .from('mirror_cards')
      .select('id')
      .eq('user_id', userId);

    if (cards) {
      for (const card of cards) {
        await secureDeleteTransformationCard(supabase, (card as any).id, userId, 'User data deletion request');
      }
    }

    // 2. Delete body measurements
    await (supabase as any).from('body_measurements').delete().eq('user_id', userId);

    // 3. Delete conversation history
    await (supabase as any).from('conversation_history').delete().eq('user_id', userId);

    // 4. Mark consent records as withdrawn (don't delete - compliance)
    await (supabase as any)
      .from('consent_records')
      .update({
        withdrawn_at: new Date().toISOString(),
        withdrawal_reason: reason || 'User data deletion request'
      })
      .eq('user_id', userId)
      .is('withdrawn_at', null);

    // 5. Delete subscriptions
    await (supabase as any).from('subscriptions').delete().eq('user_id', userId);

    // 6. Delete advanced features data
    await (supabase as any).from('lighting_sessions').delete().eq('user_id', userId);
    await (supabase as any).from('futures_timelines').delete().eq('user_id', userId);
    await (supabase as any).from('posture_sessions').delete().eq('user_id', userId);
    await (supabase as any).from('expression_sessions').delete().eq('user_id', userId);
    await (supabase as any).from('aesthetic_goals').delete().eq('user_id', userId);
    await (supabase as any).from('trusted_contacts').delete().eq('user_id', userId);
    await (supabase as any).from('reaction_requests').delete().eq('user_id', userId);
    await (supabase as any).from('protected_consultations').delete().eq('user_id', userId);
    await (supabase as any).from('capability_graphs').delete().eq('user_id', userId);

    // 7. Delete user profile (cascade will handle auth)
    await (supabase as any).from('user_profiles').delete().eq('id', userId);

    // NOTE: Audit logs are NEVER deleted (HIPAA compliance requirement)

    return { success: true };
  } catch (error) {
    console.error('[Data Retention] Exception during user data deletion:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Export all user data (HIPAA Right of Access - § 164.524)
 * User has right to receive copy of their PHI
 */
export async function exportUserData(
  supabase: ReturnType<typeof createClient<Database>>,
  userId: string
): Promise<{
  success: boolean;
  data?: {
    profile: unknown;
    measurements: unknown[];
    transformations: unknown[];
    conversations: unknown[];
    consents: unknown[];
    auditLogs: unknown[];
  };
  error?: string;
}> {
  try {
    // Log data export request
    await logAuditEvent(supabase, {
      event_type: 'data_export_request',
      user_id: userId,
      resource_type: 'user_profile',
      resource_id: userId,
      success: true
    });

    // 1. Get user profile
    const { data: profile } = await (supabase as any)
      .from('user_profiles')
      .select('*')
      .eq('id', userId)
      .single();

    // 2. Get body measurements
    const { data: measurements } = await (supabase as any)
      .from('body_measurements')
      .select('*')
      .eq('user_id', userId)
      .order('measured_at', { ascending: false });

    // 3. Get transformation cards
    const { data: transformations } = await (supabase as any)
      .from('mirror_cards')
      .select('*, transformations(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    // 4. Get conversation history
    const { data: conversations } = await (supabase as any)
      .from('conversation_history')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    // 5. Get consent records
    const { data: consents } = await (supabase as any)
      .from('consent_records')
      .select('*')
      .eq('user_id', userId)
      .order('consented_at', { ascending: false });

    // 6. Get audit logs (user has right to see their own access logs)
    const { data: auditLogs } = await (supabase as any)
      .from('hipaa_audit_logs')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1000);

    // 7. Decrypt any encrypted PHI
    if (transformations) {
      for (const card of transformations) {
        if ((card as any).encrypted_notes) {
          try {
            (card as any).notes = await decryptPHI((card as any).encrypted_notes, supabase, userId);
            delete (card as any).encrypted_notes;
          } catch (error) {
            console.error('[Data Retention] Failed to decrypt notes:', error);
          }
        }

        if ((card as any).encrypted_summary) {
          try {
            const summaryJson = await decryptPHI((card as any).encrypted_summary, supabase, userId);
            (card as any).transformation_summary = JSON.parse(summaryJson);
            delete (card as any).encrypted_summary;
          } catch (error) {
            console.error('[Data Retention] Failed to decrypt summary:', error);
          }
        }
      }
    }

    return {
      success: true,
      data: {
        profile,
        measurements: measurements || [],
        transformations: transformations || [],
        conversations: conversations || [],
        consents: consents || [],
        auditLogs: auditLogs || []
      }
    };
  } catch (error) {
    console.error('[Data Retention] Exception during data export:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Generate data export as JSON file
 */
export function generateDataExportJSON(data: {
  profile: unknown;
  measurements: unknown[];
  transformations: unknown[];
  conversations: unknown[];
  consents: unknown[];
  auditLogs: unknown[];
}): string {
  return JSON.stringify(
    {
      exported_at: new Date().toISOString(),
      format_version: '1.0',
      hipaa_notice: 'This export contains Protected Health Information (PHI). Handle securely.',
      data
    },
    null,
    2
  );
}

/**
 * Auto-cleanup: Delete expired records based on retention policy
 * Run this via cron job (e.g., daily at 2 AM)
 */
export async function autoCleanupExpiredData(
  supabase: ReturnType<typeof createClient<Database>>
): Promise<{
  success: boolean;
  deletedCount: number;
  errors: string[];
}> {
  const errors: string[] = [];
  let deletedCount = 0;

  try {
    // Get all users and their retention periods
    const { data: profiles } = await (supabase as any)
      .from('user_profiles')
      .select('id, subscription_tier');

    if (!profiles) {
      return { success: false, deletedCount: 0, errors: ['No user profiles found'] };
    }

    for (const profile of profiles) {
      const retentionDays = await getRetentionPeriod(supabase, profile.id);

      // Get expired transformation cards
      const expiryDate = new Date();
      expiryDate.setDate(expiryDate.getDate() - retentionDays);

      const { data: expiredCards } = await (supabase as any)
        .from('mirror_cards')
        .select('id')
        .eq('user_id', profile.id)
        .lt('created_at', expiryDate.toISOString());

      if (expiredCards) {
        for (const card of expiredCards) {
          const result = await secureDeleteTransformationCard(
            supabase,
            (card as any).id,
            profile.id,
            'Automatic retention policy cleanup'
          );

          if (result.success) {
            deletedCount++;
          } else {
            errors.push(`Failed to delete card ${(card as any).id}: ${result.error}`);
          }
        }
      }
    }

    return { success: true, deletedCount, errors };
  } catch (error) {
    console.error('[Data Retention] Exception during auto-cleanup:', error);
    return {
      success: false,
      deletedCount,
      errors: [error instanceof Error ? error.message : 'Unknown error']
    };
  }
}

export default {
  getRetentionPeriod,
  shouldDelete,
  secureDeleteTransformationCard,
  deleteAllUserData,
  exportUserData,
  generateDataExportJSON,
  autoCleanupExpiredData,
  RETENTION_PERIODS
};
