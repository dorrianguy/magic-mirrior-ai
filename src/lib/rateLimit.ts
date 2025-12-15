// Magic Mirror AI - Rate Limiting
// =================================
// Sliding window rate limiter with IP + User-based limiting

import type { SubscriptionTier } from '@/src/types/database';

// ==========================================
// TYPES
// ==========================================

export interface RateLimitConfig {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Max requests per window
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
  retryAfter?: number; // seconds
}

interface RequestRecord {
  timestamps: number[];
  lastCleanup: number;
}

// ==========================================
// RATE LIMIT CONFIGURATIONS
// ==========================================

export const RATE_LIMITS: Record<string, Record<SubscriptionTier, RateLimitConfig>> = {
  // Transformation endpoint: Most expensive operation
  '/api/transform': {
    free: { windowMs: 60 * 1000, maxRequests: 3 }, // 3 per minute
    basic: { windowMs: 60 * 1000, maxRequests: 10 }, // 10 per minute
    pro: { windowMs: 60 * 1000, maxRequests: 30 }, // 30 per minute
    clinic: { windowMs: 60 * 1000, maxRequests: 100 }, // 100 per minute
  },

  // Authentication endpoints: Prevent brute force
  '/api/auth': {
    free: { windowMs: 60 * 1000, maxRequests: 5 },
    basic: { windowMs: 60 * 1000, maxRequests: 5 },
    pro: { windowMs: 60 * 1000, maxRequests: 5 },
    clinic: { windowMs: 60 * 1000, maxRequests: 5 },
  },

  // Checkout endpoint: Prevent spam
  '/api/checkout': {
    free: { windowMs: 5 * 60 * 1000, maxRequests: 5 }, // 5 per 5 minutes
    basic: { windowMs: 5 * 60 * 1000, maxRequests: 5 },
    pro: { windowMs: 5 * 60 * 1000, maxRequests: 5 },
    clinic: { windowMs: 5 * 60 * 1000, maxRequests: 5 },
  },

  // Default for all other endpoints
  default: {
    free: { windowMs: 60 * 1000, maxRequests: 60 },
    basic: { windowMs: 60 * 1000, maxRequests: 120 },
    pro: { windowMs: 60 * 1000, maxRequests: 300 },
    clinic: { windowMs: 60 * 1000, maxRequests: 600 },
  },
};

// ==========================================
// IN-MEMORY STORAGE
// ==========================================

// Store request records by IP address and user ID
const requestsByIP = new Map<string, RequestRecord>();
const requestsByUser = new Map<string, RequestRecord>();

// Auto-cleanup interval (every 5 minutes)
const CLEANUP_INTERVAL = 5 * 60 * 1000;
let lastGlobalCleanup = Date.now();

// ==========================================
// CORE RATE LIMITER
// ==========================================

/**
 * Check if a request should be rate limited
 * Uses sliding window algorithm with both IP and user-based limiting
 */
export function checkRateLimit(
  identifier: string,
  endpoint: string,
  tier: SubscriptionTier,
  type: 'ip' | 'user' = 'ip'
): RateLimitResult {
  // Get config for endpoint
  const config = getRateLimitConfig(endpoint, tier);

  // Get storage map based on type
  const storage = type === 'ip' ? requestsByIP : requestsByUser;

  // Get or create request record
  let record = storage.get(identifier);
  if (!record) {
    record = { timestamps: [], lastCleanup: Date.now() };
    storage.set(identifier, record);
  }

  const now = Date.now();
  const windowStart = now - config.windowMs;

  // Remove timestamps outside the window (sliding window)
  record.timestamps = record.timestamps.filter(ts => ts > windowStart);
  record.lastCleanup = now;

  // Check if limit exceeded
  const requestCount = record.timestamps.length;
  const allowed = requestCount < config.maxRequests;

  // Add current timestamp if allowed
  if (allowed) {
    record.timestamps.push(now);
  }

  // Calculate reset time (end of current window)
  const oldestTimestamp = record.timestamps[0] || now;
  const resetAt = new Date(oldestTimestamp + config.windowMs);
  const retryAfter = allowed ? undefined : Math.ceil((resetAt.getTime() - now) / 1000);

  // Global cleanup if needed
  performGlobalCleanup();

  return {
    allowed,
    remaining: Math.max(0, config.maxRequests - requestCount - (allowed ? 1 : 0)),
    resetAt,
    retryAfter,
  };
}

/**
 * Get rate limit configuration for a specific endpoint and tier
 */
function getRateLimitConfig(endpoint: string, tier: SubscriptionTier): RateLimitConfig {
  // Try exact match first
  if (RATE_LIMITS[endpoint]) {
    return RATE_LIMITS[endpoint][tier];
  }

  // Try prefix match (e.g., /api/auth/* matches /api/auth)
  const matchedKey = Object.keys(RATE_LIMITS).find(key =>
    endpoint.startsWith(key) && key !== 'default'
  );

  if (matchedKey) {
    return RATE_LIMITS[matchedKey][tier];
  }

  // Fall back to default
  return RATE_LIMITS.default[tier];
}

/**
 * Clear rate limit for a specific identifier (useful for testing or manual reset)
 */
export function clearRateLimit(identifier: string, type: 'ip' | 'user' = 'ip'): void {
  const storage = type === 'ip' ? requestsByIP : requestsByUser;
  storage.delete(identifier);
}

/**
 * Clear all rate limits (useful for testing)
 */
export function clearAllRateLimits(): void {
  requestsByIP.clear();
  requestsByUser.clear();
  lastGlobalCleanup = Date.now();
}

/**
 * Perform global cleanup to remove stale entries
 */
function performGlobalCleanup(): void {
  const now = Date.now();

  // Only run cleanup every CLEANUP_INTERVAL
  if (now - lastGlobalCleanup < CLEANUP_INTERVAL) {
    return;
  }

  lastGlobalCleanup = now;

  // Cleanup IP-based records
  cleanupStorage(requestsByIP, now);

  // Cleanup user-based records
  cleanupStorage(requestsByUser, now);
}

/**
 * Remove stale entries from storage
 */
function cleanupStorage(storage: Map<string, RequestRecord>, now: number): void {
  const maxAge = 60 * 60 * 1000; // 1 hour

  for (const [key, record] of Array.from(storage.entries())) {
    // Remove if no requests in the last hour
    if (record.timestamps.length === 0 ||
        now - record.lastCleanup > maxAge) {
      storage.delete(key);
    }
  }
}

/**
 * Get current rate limit stats (useful for monitoring)
 */
export function getRateLimitStats() {
  return {
    totalIPRecords: requestsByIP.size,
    totalUserRecords: requestsByUser.size,
    lastCleanup: new Date(lastGlobalCleanup),
  };
}

// ==========================================
// HELPER: EXTRACT IP FROM REQUEST
// ==========================================

/**
 * Extract client IP address from request headers
 * Handles various proxy scenarios (Cloudflare, AWS, etc.)
 */
export function getClientIP(request: Request): string {
  // Try common proxy headers first
  const headers = request.headers;

  // Cloudflare
  const cfIP = headers.get('cf-connecting-ip');
  if (cfIP) return cfIP;

  // Standard forwarded header
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const ips = forwarded.split(',');
    return ips[0].trim();
  }

  // Other common headers
  const realIP = headers.get('x-real-ip');
  if (realIP) return realIP;

  // Fallback to 'unknown' if no IP found
  return 'unknown';
}

// ==========================================
// MIDDLEWARE HELPER
// ==========================================

/**
 * Create a rate limit response with proper headers
 */
export function createRateLimitResponse(result: RateLimitResult): Response {
  const headers = new Headers({
    'Content-Type': 'application/json',
    'X-RateLimit-Remaining': result.remaining.toString(),
    'X-RateLimit-Reset': result.resetAt.toISOString(),
  });

  if (result.retryAfter) {
    headers.set('Retry-After', result.retryAfter.toString());
  }

  return new Response(
    JSON.stringify({
      error: 'Too many requests',
      message: `Rate limit exceeded. Please try again in ${result.retryAfter} seconds.`,
      retryAfter: result.retryAfter,
      resetAt: result.resetAt.toISOString(),
    }),
    {
      status: 429,
      headers,
    }
  );
}

/**
 * Add rate limit headers to a successful response
 */
export function addRateLimitHeaders(response: Response, result: RateLimitResult): Response {
  const newHeaders = new Headers(response.headers);
  newHeaders.set('X-RateLimit-Remaining', result.remaining.toString());
  newHeaders.set('X-RateLimit-Reset', result.resetAt.toISOString());

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: newHeaders,
  });
}
