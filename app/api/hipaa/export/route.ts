// Magic Mirror AI - HIPAA Data Export API
// ========================================
// Export all user PHI data (HIPAA Right of Access § 164.524)

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/src/types/database';
import { exportUserData, generateDataExportJSON } from '@/src/lib/hipaa/dataRetention';
import { logAuditEvent } from '@/src/lib/hipaa/auditLog';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-key';

/**
 * POST /api/hipaa/export
 * Export all user data for HIPAA compliance
 *
 * Body:
 * {
 *   format?: 'json' | 'pdf' (default: json)
 * }
 *
 * Returns:
 * - JSON: Complete data export as JSON
 * - PDF: Formatted PDF report (future enhancement)
 */
export async function POST(request: NextRequest) {
  try {
    // Get current user
    const authHeader = request.headers.get('authorization');
    if (!authHeader) {
      return NextResponse.json(
        { error: 'Unauthorized - No auth token' },
        { status: 401 }
      );
    }

    // Create Supabase client
    const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey);

    // Get user from auth token
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized - Invalid token' },
        { status: 401 }
      );
    }

    // Parse request body
    const body = await request.json().catch(() => ({}));
    const { format = 'json' } = body;

    // Export user data
    const { success, data, error } = await exportUserData(supabase, user.id);

    if (!success || !data) {
      return NextResponse.json(
        { error: 'Failed to export user data', details: error },
        { status: 500 }
      );
    }

    // Log the export
    await logAuditEvent(supabase, {
      event_type: 'data_export_request',
      user_id: user.id,
      resource_type: 'user_profile',
      resource_id: user.id,
      action_details: { format, record_count: {
        transformations: data.transformations.length,
        measurements: data.measurements.length,
        conversations: data.conversations.length,
        consents: data.consents.length,
        audit_logs: data.auditLogs.length
      }},
      ip_address: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || undefined,
      user_agent: request.headers.get('user-agent') || undefined,
      access_reason: 'User requested data export (HIPAA Right of Access)',
      success: true
    });

    // Return in requested format
    if (format === 'json') {
      const jsonExport = generateDataExportJSON(data);

      return new NextResponse(jsonExport, {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition': `attachment; filename="my-data-${user.id}-${new Date().toISOString().split('T')[0]}.json"`
        }
      });
    }

    // PDF format (future enhancement)
    if (format === 'pdf') {
      return NextResponse.json(
        { error: 'PDF export not yet implemented. Use JSON format.' },
        { status: 501 }
      );
    }

    return NextResponse.json({
      success: true,
      data,
      exported_at: new Date().toISOString(),
      hipaa_notice: 'This export contains Protected Health Information (PHI). Store securely and delete when no longer needed.'
    });
  } catch (error) {
    console.error('[HIPAA Export API] Exception:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/hipaa/export
 * Get export status and information
 *
 * Returns information about user's data and retention policy
 */
export async function GET(request: NextRequest) {
  try {
    // Get current user
    const authHeader = request.headers.get('authorization');
    if (!authHeader) {
      return NextResponse.json(
        { error: 'Unauthorized - No auth token' },
        { status: 401 }
      );
    }

    // Create Supabase client
    const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey);

    // Get user from auth token
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized - Invalid token' },
        { status: 401 }
      );
    }

    // Get user profile and retention info
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('subscription_tier, hipaa_consent_given, created_at')
      .eq('id', user.id)
      .single();

    // Get data retention schedule
    const { data: retention } = await supabase
      .from('data_retention_schedule')
      .select('retention_days, last_cleanup_at')
      .eq('user_id', user.id)
      .single();

    // Count user's records
    const [
      { count: cardCount },
      { count: measurementCount },
      { count: conversationCount },
      { count: auditLogCount }
    ] = await Promise.all([
      supabase.from('mirror_cards').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
      supabase.from('body_measurements').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
      supabase.from('conversation_history').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
      supabase.from('hipaa_audit_logs').select('id', { count: 'exact', head: true }).eq('user_id', user.id)
    ]);

    return NextResponse.json({
      success: true,
      user_info: {
        user_id: user.id,
        email: user.email,
        subscription_tier: (profile as any)?.subscription_tier || 'free',
        hipaa_consent_given: (profile as any)?.hipaa_consent_given || false,
        account_created: (profile as any)?.created_at
      },
      data_summary: {
        transformation_cards: cardCount || 0,
        body_measurements: measurementCount || 0,
        conversations: conversationCount || 0,
        audit_logs: auditLogCount || 0
      },
      retention_policy: {
        retention_days: (retention as any)?.retention_days || 365,
        last_cleanup: (retention as any)?.last_cleanup_at,
        next_cleanup: (retention as any)?.last_cleanup_at
          ? new Date(new Date((retention as any).last_cleanup_at).getTime() + 24 * 60 * 60 * 1000).toISOString()
          : 'Not scheduled'
      },
      export_formats: ['json', 'pdf (coming soon)'],
      hipaa_rights: {
        right_of_access: 'You have the right to request a copy of your Protected Health Information (PHI) at any time.',
        right_to_amend: 'You have the right to request amendments to your PHI if you believe it is incorrect.',
        right_to_restrict: 'You have the right to request restrictions on uses and disclosures of your PHI.',
        right_to_accounting: 'You have the right to receive an accounting of disclosures of your PHI.',
        right_to_notification: 'You have the right to be notified of any breach of your unsecured PHI.'
      }
    });
  } catch (error) {
    console.error('[HIPAA Export API] Exception:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/hipaa/export
 * Request complete deletion of user data
 *
 * Body:
 * {
 *   confirm: true,
 *   reason?: string
 * }
 */
export async function DELETE(request: NextRequest) {
  try {
    // Get current user
    const authHeader = request.headers.get('authorization');
    if (!authHeader) {
      return NextResponse.json(
        { error: 'Unauthorized - No auth token' },
        { status: 401 }
      );
    }

    // Create Supabase client
    const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey);

    // Get user from auth token
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized - Invalid token' },
        { status: 401 }
      );
    }

    // Parse request body
    const body = await request.json();
    const { confirm, reason } = body;

    if (!confirm) {
      return NextResponse.json(
        { error: 'Deletion not confirmed. Set "confirm": true in request body.' },
        { status: 400 }
      );
    }

    // Log deletion request
    await logAuditEvent(supabase, {
      event_type: 'data_deletion_request',
      user_id: user.id,
      resource_type: 'user_profile',
      resource_id: user.id,
      action_details: { reason },
      ip_address: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || undefined,
      user_agent: request.headers.get('user-agent') || undefined,
      access_reason: 'User requested complete data deletion',
      success: true
    });

    // Import deletion function
    const { deleteAllUserData } = await import('@/src/lib/hipaa/dataRetention');

    // Delete all user data
    const { success, error: deleteError } = await deleteAllUserData(
      supabase,
      user.id,
      reason || 'User requested data deletion'
    );

    if (!success) {
      return NextResponse.json(
        { error: 'Failed to delete user data', details: deleteError },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'All user data has been securely deleted.',
      deleted_at: new Date().toISOString(),
      note: 'Audit logs have been retained for compliance purposes but contain no identifiable PHI.'
    });
  } catch (error) {
    console.error('[HIPAA Export API] Exception:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
