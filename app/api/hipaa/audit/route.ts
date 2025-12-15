// Magic Mirror AI - HIPAA Audit Logs API
// =======================================
// View and export audit logs (clinic admin only)

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/src/types/database';
import { getAuditLogs, generateAuditReport, logPHIAccess } from '@/src/lib/hipaa/auditLog';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-key';

/**
 * GET /api/hipaa/audit
 * Retrieve audit logs (clinic admin only)
 *
 * Query params:
 * - userId: Filter by user ID
 * - eventType: Filter by event type
 * - startDate: Filter start date (ISO string)
 * - endDate: Filter end date (ISO string)
 * - limit: Max records to return
 * - format: 'json' or 'csv'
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

    // Create Supabase client with user's auth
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

    // Check if user is clinic admin
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('subscription_tier')
      .eq('id', user.id)
      .single();

    if (!profile || (profile as any).subscription_tier !== 'clinic') {
      return NextResponse.json(
        { error: 'Forbidden - Clinic tier required to access audit logs' },
        { status: 403 }
      );
    }

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const filters = {
      userId: searchParams.get('userId') || undefined,
      eventType: searchParams.get('eventType') as any || undefined,
      startDate: searchParams.get('startDate') ? new Date(searchParams.get('startDate')!) : undefined,
      endDate: searchParams.get('endDate') ? new Date(searchParams.get('endDate')!) : undefined,
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 100
    };

    const format = searchParams.get('format') || 'json';

    // Get audit logs
    const { data: logs, error: fetchError } = await getAuditLogs(supabase, filters);

    if (fetchError || !logs) {
      return NextResponse.json(
        { error: 'Failed to retrieve audit logs', details: fetchError?.message },
        { status: 500 }
      );
    }

    // Log this audit log access (meta-logging)
    await logPHIAccess(
      supabase,
      filters.userId || user.id,
      'hipaa_audit_logs',
      'audit_log_access',
      {
        actorId: user.id,
        ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || undefined,
        userAgent: request.headers.get('user-agent') || undefined,
        reason: 'Clinic admin reviewing audit logs'
      }
    );

    // Return in requested format
    if (format === 'csv') {
      const csv = generateAuditReport(logs);

      return new NextResponse(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="audit-logs-${new Date().toISOString().split('T')[0]}.csv"`
        }
      });
    }

    return NextResponse.json({
      success: true,
      logs,
      count: logs.length,
      filters
    });
  } catch (error) {
    console.error('[HIPAA Audit API] Exception:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/hipaa/audit
 * Export audit logs for compliance reporting
 *
 * Body:
 * {
 *   userId?: string,
 *   startDate?: string,
 *   endDate?: string,
 *   format: 'json' | 'csv'
 * }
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

    // Check if user is clinic admin
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('subscription_tier')
      .eq('id', user.id)
      .single();

    if (!profile || (profile as any).subscription_tier !== 'clinic') {
      return NextResponse.json(
        { error: 'Forbidden - Clinic tier required' },
        { status: 403 }
      );
    }

    // Parse request body
    const body = await request.json();
    const { userId, startDate, endDate, format = 'json' } = body;

    // Get audit logs
    const { data: logs, error: fetchError } = await getAuditLogs(supabase, {
      userId,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      limit: 10000 // Large limit for export
    });

    if (fetchError || !logs) {
      return NextResponse.json(
        { error: 'Failed to retrieve audit logs', details: fetchError?.message },
        { status: 500 }
      );
    }

    // Log the export
    await logPHIAccess(
      supabase,
      userId || user.id,
      'hipaa_audit_logs',
      'audit_export',
      {
        actorId: user.id,
        ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || undefined,
        userAgent: request.headers.get('user-agent') || undefined,
        reason: 'Compliance reporting'
      }
    );

    // Generate export
    if (format === 'csv') {
      const csv = generateAuditReport(logs);

      return new NextResponse(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="audit-export-${new Date().toISOString().split('T')[0]}.csv"`
        }
      });
    }

    return NextResponse.json({
      success: true,
      logs,
      count: logs.length,
      exported_at: new Date().toISOString()
    });
  } catch (error) {
    console.error('[HIPAA Audit API] Exception:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
