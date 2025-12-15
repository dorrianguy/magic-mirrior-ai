// Magic Mirror AI - Abuse Detection & Prevention
// ================================================
// Detects and prevents abusive behavior patterns

import { createClient } from '@/lib/supabase';

// ==========================================
// TYPES
// ==========================================

export interface AbuseRecord {
  violations: ViolationRecord[];
  banUntil: number | null; // Timestamp when ban expires
  totalViolations: number;
  firstViolation: number;
  lastViolation: number;
}

export interface ViolationRecord {
  type: ViolationType;
  timestamp: number;
  endpoint: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

export type ViolationType =
  | 'rapid_fire' // Too many requests in short time
  | 'rate_limit_exceeded' // Hit rate limit multiple times
  | 'suspicious_pattern' // Unusual access pattern
  | 'invalid_requests' // Multiple invalid/malformed requests
  | 'authentication_abuse' // Failed login attempts
  | 'resource_abuse'; // Excessive resource usage

export interface AbuseCheckResult {
  allowed: boolean;
  reason?: string;
  banUntil?: Date;
  severity?: 'low' | 'medium' | 'high' | 'critical';
}

// ==========================================
// CONFIGURATION
// ==========================================

const ABUSE_CONFIG = {
  // Rapid-fire detection: >10 requests in 10 seconds
  rapidFire: {
    threshold: 10,
    windowMs: 10 * 1000,
    severity: 'high' as const,
  },

  // Rate limit violations: 3 rate limit hits in 5 minutes = 1 hour ban
  rateLimitAbuse: {
    threshold: 3,
    windowMs: 5 * 60 * 1000,
    banDuration: 60 * 60 * 1000, // 1 hour
    severity: 'high' as const,
  },

  // Invalid requests: 5 bad requests in 1 minute
  invalidRequests: {
    threshold: 5,
    windowMs: 60 * 1000,
    severity: 'medium' as const,
  },

  // Authentication abuse: 5 failed attempts in 5 minutes = 15 min ban
  authAbuse: {
    threshold: 5,
    windowMs: 5 * 60 * 1000,
    banDuration: 15 * 60 * 1000, // 15 minutes
    severity: 'critical' as const,
  },

  // Auto-ban durations based on violation count
  banDurations: {
    first: 60 * 60 * 1000, // 1 hour
    second: 4 * 60 * 60 * 1000, // 4 hours
    third: 24 * 60 * 60 * 1000, // 24 hours
    fourth: 7 * 24 * 60 * 60 * 1000, // 7 days
  },

  // Cleanup: Remove records after 24 hours of no violations
  cleanupAfter: 24 * 60 * 60 * 1000,
};

// ==========================================
// IN-MEMORY STORAGE
// ==========================================

// Store abuse records by IP and user ID
const abuseRecordsByIP = new Map<string, AbuseRecord>();
const abuseRecordsByUser = new Map<string, AbuseRecord>();

// Request timestamps for rapid-fire detection
const recentRequestsByIP = new Map<string, number[]>();
const recentRequestsByUser = new Map<string, number[]>();

// Last cleanup time
let lastCleanup = Date.now();
const CLEANUP_INTERVAL = 10 * 60 * 1000; // 10 minutes

// ==========================================
// CORE ABUSE DETECTION
// ==========================================

/**
 * Check if request should be blocked due to abuse
 */
export function checkAbuse(
  identifier: string,
  endpoint: string,
  type: 'ip' | 'user' = 'ip'
): AbuseCheckResult {
  const storage = type === 'ip' ? abuseRecordsByIP : abuseRecordsByUser;
  const record = storage.get(identifier);

  // Check if currently banned
  if (record?.banUntil && Date.now() < record.banUntil) {
    return {
      allowed: false,
      reason: 'Account temporarily banned due to suspicious activity',
      banUntil: new Date(record.banUntil),
    };
  }

  // Check for rapid-fire requests
  const rapidFireResult = checkRapidFire(identifier, type);
  if (!rapidFireResult.allowed) {
    recordViolation(identifier, 'rapid_fire', endpoint, 'high', type);
    return rapidFireResult;
  }

  // Perform cleanup if needed
  performCleanup();

  return { allowed: true };
}

/**
 * Record a violation (rate limit exceeded, invalid request, etc.)
 */
export function recordViolation(
  identifier: string,
  violationType: ViolationType,
  endpoint: string,
  severity: 'low' | 'medium' | 'high' | 'critical',
  type: 'ip' | 'user' = 'ip'
): void {
  const storage = type === 'ip' ? abuseRecordsByIP : abuseRecordsByUser;
  const now = Date.now();

  // Get or create abuse record
  let record = storage.get(identifier);
  if (!record) {
    record = {
      violations: [],
      banUntil: null,
      totalViolations: 0,
      firstViolation: now,
      lastViolation: now,
    };
    storage.set(identifier, record);
  }

  // Add violation
  record.violations.push({
    type: violationType,
    timestamp: now,
    endpoint,
    severity,
  });
  record.totalViolations++;
  record.lastViolation = now;

  // Check if should auto-ban
  checkAndApplyBan(identifier, record, violationType, type);

  // Log to Supabase for persistent tracking
  logViolationToDatabase(identifier, violationType, endpoint, severity, type).catch(err =>
    console.error('Failed to log violation to database:', err)
  );
}

/**
 * Check for rapid-fire requests
 */
function checkRapidFire(identifier: string, type: 'ip' | 'user'): AbuseCheckResult {
  const storage = type === 'ip' ? recentRequestsByIP : recentRequestsByUser;
  const now = Date.now();
  const windowStart = now - ABUSE_CONFIG.rapidFire.windowMs;

  // Get recent requests
  let timestamps = storage.get(identifier) || [];

  // Remove old timestamps
  timestamps = timestamps.filter(ts => ts > windowStart);

  // Add current timestamp
  timestamps.push(now);
  storage.set(identifier, timestamps);

  // Check if threshold exceeded
  if (timestamps.length > ABUSE_CONFIG.rapidFire.threshold) {
    return {
      allowed: false,
      reason: 'Too many requests in a short time. Please slow down.',
      severity: 'high',
    };
  }

  return { allowed: true };
}

/**
 * Check if should apply ban based on violation patterns
 */
function checkAndApplyBan(
  identifier: string,
  record: AbuseRecord,
  violationType: ViolationType,
  type: 'ip' | 'user'
): void {
  const now = Date.now();

  // Check rate limit abuse (multiple rate limit violations)
  if (violationType === 'rate_limit_exceeded') {
    const recentRateLimitViolations = record.violations.filter(
      v => v.type === 'rate_limit_exceeded' &&
           now - v.timestamp < ABUSE_CONFIG.rateLimitAbuse.windowMs
    ).length;

    if (recentRateLimitViolations >= ABUSE_CONFIG.rateLimitAbuse.threshold) {
      applyBan(identifier, record, ABUSE_CONFIG.rateLimitAbuse.banDuration, type);
      return;
    }
  }

  // Check authentication abuse
  if (violationType === 'authentication_abuse') {
    const recentAuthViolations = record.violations.filter(
      v => v.type === 'authentication_abuse' &&
           now - v.timestamp < ABUSE_CONFIG.authAbuse.windowMs
    ).length;

    if (recentAuthViolations >= ABUSE_CONFIG.authAbuse.threshold) {
      applyBan(identifier, record, ABUSE_CONFIG.authAbuse.banDuration, type);
      return;
    }
  }

  // Check for repeated violations (escalating bans)
  const criticalViolations = record.violations.filter(v => v.severity === 'critical').length;
  const highViolations = record.violations.filter(v => v.severity === 'high').length;

  if (criticalViolations >= 3 || highViolations >= 5) {
    const banCount = Math.floor(record.totalViolations / 5);
    let banDuration: number;

    if (banCount === 0) {
      banDuration = ABUSE_CONFIG.banDurations.first;
    } else if (banCount === 1) {
      banDuration = ABUSE_CONFIG.banDurations.second;
    } else if (banCount === 2) {
      banDuration = ABUSE_CONFIG.banDurations.third;
    } else {
      banDuration = ABUSE_CONFIG.banDurations.fourth;
    }

    applyBan(identifier, record, banDuration, type);
  }
}

/**
 * Apply a ban to an identifier
 */
function applyBan(
  identifier: string,
  record: AbuseRecord,
  duration: number,
  type: 'ip' | 'user'
): void {
  const now = Date.now();
  record.banUntil = now + duration;

  console.warn(`[ABUSE] Banned ${type} ${identifier} until ${new Date(record.banUntil).toISOString()}`);

  // Log ban to database
  logBanToDatabase(identifier, duration, type).catch(err =>
    console.error('Failed to log ban to database:', err)
  );
}

/**
 * Clear ban for an identifier (admin override)
 */
export function clearBan(identifier: string, type: 'ip' | 'user' = 'ip'): void {
  const storage = type === 'ip' ? abuseRecordsByIP : abuseRecordsByUser;
  const record = storage.get(identifier);

  if (record) {
    record.banUntil = null;
    console.log(`[ABUSE] Cleared ban for ${type} ${identifier}`);
  }
}

/**
 * Get abuse statistics for an identifier
 */
export function getAbuseStats(identifier: string, type: 'ip' | 'user' = 'ip'): AbuseRecord | null {
  const storage = type === 'ip' ? abuseRecordsByIP : abuseRecordsByUser;
  return storage.get(identifier) || null;
}

/**
 * Clear all abuse records (testing only)
 */
export function clearAllAbuseRecords(): void {
  abuseRecordsByIP.clear();
  abuseRecordsByUser.clear();
  recentRequestsByIP.clear();
  recentRequestsByUser.clear();
}

// ==========================================
// CLEANUP
// ==========================================

/**
 * Perform periodic cleanup of old records
 */
function performCleanup(): void {
  const now = Date.now();

  if (now - lastCleanup < CLEANUP_INTERVAL) {
    return;
  }

  lastCleanup = now;

  // Cleanup IP records
  cleanupAbuseRecords(abuseRecordsByIP, now);
  cleanupRecentRequests(recentRequestsByIP, now);

  // Cleanup user records
  cleanupAbuseRecords(abuseRecordsByUser, now);
  cleanupRecentRequests(recentRequestsByUser, now);
}

/**
 * Remove old abuse records
 */
function cleanupAbuseRecords(storage: Map<string, AbuseRecord>, now: number): void {
  for (const [key, record] of Array.from(storage.entries())) {
    // Remove if no recent violations and not banned
    if (!record.banUntil &&
        now - record.lastViolation > ABUSE_CONFIG.cleanupAfter) {
      storage.delete(key);
    }
  }
}

/**
 * Remove old request timestamps
 */
function cleanupRecentRequests(storage: Map<string, number[]>, now: number): void {
  const maxAge = ABUSE_CONFIG.rapidFire.windowMs;

  for (const [key, timestamps] of Array.from(storage.entries())) {
    const recent = timestamps.filter(ts => now - ts < maxAge);

    if (recent.length === 0) {
      storage.delete(key);
    } else {
      storage.set(key, recent);
    }
  }
}

// ==========================================
// DATABASE LOGGING (PERSISTENT TRACKING)
// ==========================================

/**
 * Log violation to database for persistent tracking
 */
async function logViolationToDatabase(
  identifier: string,
  violationType: ViolationType,
  endpoint: string,
  severity: string,
  type: 'ip' | 'user'
): Promise<void> {
  try {
    const supabase = createClient();

    // Create a simple log entry
    // Note: You may want to create a dedicated 'abuse_logs' table
    const logEntry = {
      identifier,
      identifier_type: type,
      violation_type: violationType,
      endpoint,
      severity,
      timestamp: new Date().toISOString(),
    };

    console.warn(`[ABUSE] ${type} ${identifier}: ${violationType} on ${endpoint} (severity: ${severity})`);

    // TODO: Insert into database if you have an abuse_logs table
    // await supabase.from('abuse_logs').insert(logEntry);
  } catch (error) {
    console.error('Error logging violation:', error);
  }
}

/**
 * Log ban to database
 */
async function logBanToDatabase(
  identifier: string,
  duration: number,
  type: 'ip' | 'user'
): Promise<void> {
  try {
    const supabase = createClient();

    const banEntry = {
      identifier,
      identifier_type: type,
      ban_duration_ms: duration,
      ban_until: new Date(Date.now() + duration).toISOString(),
      timestamp: new Date().toISOString(),
    };

    console.warn(`[ABUSE] BAN: ${type} ${identifier} for ${duration}ms`);

    // TODO: Insert into database if you have a bans table
    // await supabase.from('abuse_bans').insert(banEntry);
  } catch (error) {
    console.error('Error logging ban:', error);
  }
}

// ==========================================
// MONITORING
// ==========================================

/**
 * Get global abuse statistics
 */
export function getGlobalAbuseStats() {
  const ipBans = Array.from(abuseRecordsByIP.values()).filter(r => r.banUntil && Date.now() < r.banUntil).length;
  const userBans = Array.from(abuseRecordsByUser.values()).filter(r => r.banUntil && Date.now() < r.banUntil).length;

  return {
    totalIPRecords: abuseRecordsByIP.size,
    totalUserRecords: abuseRecordsByUser.size,
    activeIPBans: ipBans,
    activeUserBans: userBans,
    lastCleanup: new Date(lastCleanup),
  };
}
