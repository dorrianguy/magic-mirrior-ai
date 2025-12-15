// Magic Mirror AI - HIPAA Audit Logging
// =====================================
// Immutable audit trail for all PHI (Protected Health Information) access
// Complies with HIPAA § 164.312(b) - Audit Controls

import { createClient } from '@supabase/supabase-js';
import type { Database } from '../../types/database';

// PHI Access Event Types
export type AuditEventType =
  | 'phi_access'           // Viewing PHI data
  | 'phi_create'           // Creating new PHI record
  | 'phi_update'           // Modifying PHI data
  | 'phi_delete'           // Deleting PHI data
  | 'phi_export'           // Exporting PHI (download, PDF, share)
  | 'phi_share'            // Sharing PHI with clinic/provider
  | 'consent_given'        // User gave HIPAA consent
  | 'consent_withdrawn'    // User withdrew HIPAA consent
  | 'data_export_request'  // User requested full data export
  | 'data_deletion_request' // User requested data deletion
  | 'encryption_key_access' // Encryption key accessed
  | 'breach_attempt';      // Unauthorized access attempt

export interface AuditLogEntry {
  event_type: AuditEventType;
  user_id: string;
  actor_id?: string;        // Who performed the action (may differ from user_id for admin access)
  resource_type: string;    // e.g., 'mirror_card', 'body_measurement', 'user_profile'
  resource_id: string;      // ID of the resource accessed
  action_details?: Record<string, unknown>; // Additional context
  ip_address?: string;
  user_agent?: string;
  access_reason?: string;   // Why was PHI accessed (treatment, payment, operations, etc.)
  success: boolean;         // Whether the action succeeded
  error_message?: string;   // If failed, why?
}

/**
 * Log PHI access event to immutable audit trail
 * This is critical for HIPAA compliance - logs CANNOT be deleted
 */
export async function logAuditEvent(
  supabase: ReturnType<typeof createClient<Database>>,
  entry: AuditLogEntry
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await (supabase as any)
      .from('hipaa_audit_logs')
      .insert({
        event_type: entry.event_type,
        user_id: entry.user_id,
        actor_id: entry.actor_id || entry.user_id,
        resource_type: entry.resource_type,
        resource_id: entry.resource_id,
        action_details: entry.action_details || {},
        ip_address: entry.ip_address,
        user_agent: entry.user_agent,
        access_reason: entry.access_reason,
        success: entry.success,
        error_message: entry.error_message
      });

    if (error) {
      console.error('[HIPAA Audit] Failed to log event:', error);
      // This is critical - if we can't audit, we should fail the operation
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err) {
    console.error('[HIPAA Audit] Exception logging event:', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown error'
    };
  }
}

/**
 * Helper: Log PHI access (viewing)
 */
export async function logPHIAccess(
  supabase: ReturnType<typeof createClient<Database>>,
  userId: string,
  resourceType: string,
  resourceId: string,
  options?: {
    actorId?: string;
    ipAddress?: string;
    userAgent?: string;
    reason?: string;
  }
): Promise<void> {
  await logAuditEvent(supabase, {
    event_type: 'phi_access',
    user_id: userId,
    actor_id: options?.actorId,
    resource_type: resourceType,
    resource_id: resourceId,
    ip_address: options?.ipAddress,
    user_agent: options?.userAgent,
    access_reason: options?.reason,
    success: true
  });
}

/**
 * Helper: Log PHI creation
 */
export async function logPHICreate(
  supabase: ReturnType<typeof createClient<Database>>,
  userId: string,
  resourceType: string,
  resourceId: string,
  details?: Record<string, unknown>,
  options?: {
    ipAddress?: string;
    userAgent?: string;
  }
): Promise<void> {
  await logAuditEvent(supabase, {
    event_type: 'phi_create',
    user_id: userId,
    resource_type: resourceType,
    resource_id: resourceId,
    action_details: details,
    ip_address: options?.ipAddress,
    user_agent: options?.userAgent,
    success: true
  });
}

/**
 * Helper: Log PHI update
 */
export async function logPHIUpdate(
  supabase: ReturnType<typeof createClient<Database>>,
  userId: string,
  resourceType: string,
  resourceId: string,
  details?: Record<string, unknown>,
  options?: {
    ipAddress?: string;
    userAgent?: string;
  }
): Promise<void> {
  await logAuditEvent(supabase, {
    event_type: 'phi_update',
    user_id: userId,
    resource_type: resourceType,
    resource_id: resourceId,
    action_details: details,
    ip_address: options?.ipAddress,
    user_agent: options?.userAgent,
    success: true
  });
}

/**
 * Helper: Log PHI deletion
 */
export async function logPHIDeletion(
  supabase: ReturnType<typeof createClient<Database>>,
  userId: string,
  resourceType: string,
  resourceId: string,
  options?: {
    ipAddress?: string;
    userAgent?: string;
    reason?: string;
  }
): Promise<void> {
  await logAuditEvent(supabase, {
    event_type: 'phi_delete',
    user_id: userId,
    resource_type: resourceType,
    resource_id: resourceId,
    ip_address: options?.ipAddress,
    user_agent: options?.userAgent,
    access_reason: options?.reason,
    success: true
  });
}

/**
 * Helper: Log PHI export (PDF, download, etc.)
 */
export async function logPHIExport(
  supabase: ReturnType<typeof createClient<Database>>,
  userId: string,
  resourceType: string,
  resourceId: string,
  exportType: string,
  options?: {
    ipAddress?: string;
    userAgent?: string;
    recipientEmail?: string;
  }
): Promise<void> {
  await logAuditEvent(supabase, {
    event_type: 'phi_export',
    user_id: userId,
    resource_type: resourceType,
    resource_id: resourceId,
    action_details: {
      export_type: exportType,
      recipient_email: options?.recipientEmail
    },
    ip_address: options?.ipAddress,
    user_agent: options?.userAgent,
    success: true
  });
}

/**
 * Helper: Log HIPAA consent
 */
export async function logConsentGiven(
  supabase: ReturnType<typeof createClient<Database>>,
  userId: string,
  consentVersion: string,
  options?: {
    ipAddress?: string;
    userAgent?: string;
    signatureData?: string;
  }
): Promise<void> {
  await logAuditEvent(supabase, {
    event_type: 'consent_given',
    user_id: userId,
    resource_type: 'consent_record',
    resource_id: userId,
    action_details: {
      consent_version: consentVersion,
      signature_provided: !!options?.signatureData
    },
    ip_address: options?.ipAddress,
    user_agent: options?.userAgent,
    success: true
  });
}

/**
 * Helper: Log consent withdrawal
 */
export async function logConsentWithdrawn(
  supabase: ReturnType<typeof createClient<Database>>,
  userId: string,
  reason?: string,
  options?: {
    ipAddress?: string;
    userAgent?: string;
  }
): Promise<void> {
  await logAuditEvent(supabase, {
    event_type: 'consent_withdrawn',
    user_id: userId,
    resource_type: 'consent_record',
    resource_id: userId,
    action_details: { withdrawal_reason: reason },
    ip_address: options?.ipAddress,
    user_agent: options?.userAgent,
    success: true
  });
}

/**
 * Helper: Log unauthorized access attempt (security)
 */
export async function logBreachAttempt(
  supabase: ReturnType<typeof createClient<Database>>,
  userId: string,
  resourceType: string,
  resourceId: string,
  reason: string,
  options?: {
    actorId?: string;
    ipAddress?: string;
    userAgent?: string;
  }
): Promise<void> {
  await logAuditEvent(supabase, {
    event_type: 'breach_attempt',
    user_id: userId,
    actor_id: options?.actorId,
    resource_type: resourceType,
    resource_id: resourceId,
    error_message: reason,
    ip_address: options?.ipAddress,
    user_agent: options?.userAgent,
    success: false
  });
}

/**
 * Retrieve audit logs for a user (clinic admin view)
 * IMPORTANT: This itself is a PHI access event and should be logged
 */
export async function getAuditLogs(
  supabase: ReturnType<typeof createClient<Database>>,
  filters: {
    userId?: string;
    resourceType?: string;
    eventType?: AuditEventType;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
  }
): Promise<{
  data: Array<{
    id: string;
    event_type: AuditEventType;
    user_id: string;
    actor_id: string;
    resource_type: string;
    resource_id: string;
    action_details: Record<string, unknown>;
    ip_address: string | null;
    user_agent: string | null;
    access_reason: string | null;
    success: boolean;
    error_message: string | null;
    created_at: string;
  }> | null;
  error: Error | null;
}> {
  try {
    let query = supabase
      .from('hipaa_audit_logs')
      .select('*')
      .order('created_at', { ascending: false });

    if (filters.userId) {
      query = query.eq('user_id', filters.userId);
    }

    if (filters.resourceType) {
      query = query.eq('resource_type', filters.resourceType);
    }

    if (filters.eventType) {
      query = query.eq('event_type', filters.eventType);
    }

    if (filters.startDate) {
      query = query.gte('created_at', filters.startDate.toISOString());
    }

    if (filters.endDate) {
      query = query.lte('created_at', filters.endDate.toISOString());
    }

    if (filters.limit) {
      query = query.limit(filters.limit);
    }

    const { data, error } = await query;

    if (error) {
      console.error('[HIPAA Audit] Failed to retrieve audit logs:', error);
      return { data: null, error };
    }

    return { data, error: null };
  } catch (err) {
    console.error('[HIPAA Audit] Exception retrieving audit logs:', err);
    return {
      data: null,
      error: err instanceof Error ? err : new Error('Unknown error')
    };
  }
}

/**
 * Generate audit log report (CSV export for compliance)
 */
export function generateAuditReport(
  logs: Array<{
    event_type: string;
    user_id: string;
    actor_id: string;
    resource_type: string;
    resource_id: string;
    created_at: string;
    ip_address: string | null;
    success: boolean;
  }>
): string {
  const headers = [
    'Timestamp',
    'Event Type',
    'User ID',
    'Actor ID',
    'Resource Type',
    'Resource ID',
    'IP Address',
    'Success'
  ];

  const rows = logs.map(log => [
    log.created_at,
    log.event_type,
    log.user_id,
    log.actor_id,
    log.resource_type,
    log.resource_id,
    log.ip_address || 'N/A',
    log.success ? 'Yes' : 'No'
  ]);

  const csv = [headers, ...rows]
    .map(row => row.map(cell => `"${cell}"`).join(','))
    .join('\n');

  return csv;
}

export default {
  logAuditEvent,
  logPHIAccess,
  logPHICreate,
  logPHIUpdate,
  logPHIDeletion,
  logPHIExport,
  logConsentGiven,
  logConsentWithdrawn,
  logBreachAttempt,
  getAuditLogs,
  generateAuditReport
};
