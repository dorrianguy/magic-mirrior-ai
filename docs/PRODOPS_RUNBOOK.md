# Magic Mirror AI - Production Operations Runbook

**Version:** 1.0
**Last Updated:** 2025-12-14
**Owner:** Platform Engineering Team
**Status:** Production Ready

---

## Executive Summary

This runbook defines the production operations strategy for Magic Mirror AI, a body transformation visualization platform serving clinical partners and B2C users. The service runs on Vercel (Next.js 14), Supabase (PostgreSQL + Auth + Storage), Stripe (payments), and Google Cloud (Imagen 3 API).

**Critical Business Requirements:**
- Healthcare-grade reliability (medical simulation platform)
- HIPAA-adjacent compliance (patient photos, clinical data)
- Sub-3s transformation generation time
- 99.9% uptime SLA for clinical partners
- Real-time payment processing
- Zero data loss on user uploads

---

## 1. Service Level Objectives (SLOs) & Indicators (SLIs)

### 1.1 Availability SLOs

| Service Component | SLO Target | SLI Measurement | Error Budget |
|-------------------|------------|-----------------|--------------|
| **Frontend (Vercel)** | 99.95% uptime | HTTP 200 responses / total requests | 21.6 min/month |
| **API Routes** | 99.9% uptime | Successful API responses / total | 43.2 min/month |
| **Supabase Backend** | 99.9% uptime | DB query success rate | 43.2 min/month |
| **Stripe Payments** | 99.95% uptime | Payment intent success rate | 21.6 min/month |
| **Google Imagen 3 API** | 99.5% uptime | Image generation success rate | 3.6 hours/month |
| **Auth System** | 99.95% uptime | Login success rate | 21.6 min/month |

**Measurement Method:**
```typescript
// SLI tracking in middleware.ts
export const sliMetrics = {
  totalRequests: counter('http_requests_total'),
  successfulRequests: counter('http_requests_success'),
  latencyHistogram: histogram('http_request_duration_ms'),
  errorRate: gauge('http_error_rate_percent')
};

// Error budget calculation
const errorBudget = (1 - SLO) * totalRequests;
const currentErrors = totalRequests - successfulRequests;
const errorBudgetRemaining = errorBudget - currentErrors;
```

### 1.2 Performance SLOs

| Metric | Target | P50 | P95 | P99 | Measurement |
|--------|--------|-----|-----|-----|-------------|
| **Page Load (FCP)** | < 1.5s | 800ms | 1.2s | 1.5s | Vercel Analytics + RUM |
| **Page Load (LCP)** | < 2.5s | 1.5s | 2.0s | 2.5s | Core Web Vitals |
| **Transformation API** | < 3.0s | 2.0s | 2.8s | 3.0s | Custom timing headers |
| **Image Upload** | < 2.0s | 1.0s | 1.5s | 2.0s | Client-side timing |
| **Auth Flows** | < 1.0s | 500ms | 800ms | 1.0s | Supabase metrics |
| **Database Queries** | < 200ms | 50ms | 150ms | 200ms | Supabase Dashboard |
| **Payment Processing** | < 5.0s | 2.5s | 4.0s | 5.0s | Stripe webhooks |

**Performance Budget:**
```javascript
// performance-budget.config.js
module.exports = {
  budgets: [
    {
      resourceType: 'script',
      budget: 300, // KB
    },
    {
      resourceType: 'image',
      budget: 500, // KB per image
    },
    {
      resourceType: 'total',
      budget: 1000, // KB total initial load
    },
    {
      timings: {
        fcp: 1500, // ms
        lcp: 2500, // ms
        tti: 3500, // ms
        tbt: 300,  // ms
        cls: 0.1   // score
      }
    }
  ]
};
```

### 1.3 Quality SLOs

| Metric | Target | Threshold | Impact |
|--------|--------|-----------|--------|
| **Error Rate** | < 0.1% | > 0.5% triggers alert | User experience degradation |
| **Transformation Quality** | > 95% satisfaction | < 90% triggers review | Clinical partner churn risk |
| **Image Generation Success** | > 98% | < 95% triggers incident | Core feature failure |
| **Payment Success Rate** | > 99% | < 97% triggers escalation | Revenue loss |
| **Data Loss Rate** | 0% | Any loss = P0 incident | HIPAA violation risk |

### 1.4 Business Metrics SLIs

| Metric | Target | Warning | Critical |
|--------|--------|---------|----------|
| **Signup Conversion** | > 5% | < 3% | < 1% |
| **Free → Paid Conversion** | > 15% | < 10% | < 5% |
| **Clinical Partner Retention** | > 95% | < 90% | < 85% |
| **Average Session Duration** | > 8 min | < 5 min | < 3 min |
| **Transformation Completions** | > 80% | < 60% | < 40% |

---

## 2. Monitoring & Alerting Strategy

### 2.1 Error Tracking: Sentry Setup

**Installation:**
```bash
npm install --save @sentry/nextjs
npx @sentry/wizard@latest -i nextjs
```

**Configuration: `sentry.client.config.ts`**
```typescript
import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  // Performance monitoring
  tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,

  // Session replay for error debugging
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,

  environment: process.env.VERCEL_ENV || 'development',

  // Ignore expected errors
  ignoreErrors: [
    'ResizeObserver loop limit exceeded',
    'Non-Error promise rejection captured',
    'ChunkLoadError'
  ],

  // PII filtering for HIPAA compliance
  beforeSend(event, hint) {
    // Strip sensitive data from errors
    if (event.request) {
      delete event.request.cookies;
      delete event.request.headers;
    }

    // Remove user emails from breadcrumbs
    if (event.breadcrumbs) {
      event.breadcrumbs = event.breadcrumbs.map(breadcrumb => {
        if (breadcrumb.data) {
          delete breadcrumb.data.email;
          delete breadcrumb.data.name;
        }
        return breadcrumb;
      });
    }

    return event;
  },

  // Tag critical operations
  beforeSendTransaction(event) {
    if (event.transaction?.includes('/api/transform')) {
      event.tags = { ...event.tags, critical: true };
    }
    return event;
  }
});
```

**Server Configuration: `sentry.server.config.ts`**
```typescript
import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 0.1,

  integrations: [
    new Sentry.Integrations.Postgres({ usePgNative: false }),
  ],

  // Server-specific error handling
  beforeSend(event) {
    // Redact API keys from error contexts
    if (event.exception) {
      const exceptions = event.exception.values || [];
      exceptions.forEach(exception => {
        if (exception.value) {
          exception.value = exception.value
            .replace(/sk_live_\w+/g, '[STRIPE_KEY_REDACTED]')
            .replace(/sk-ant-\w+/g, '[ANTHROPIC_KEY_REDACTED]');
        }
      });
    }
    return event;
  }
});
```

**Critical Error Alerting:**
```typescript
// lib/monitoring/alerts.ts
import * as Sentry from '@sentry/nextjs';

export const criticalErrorAlert = (error: Error, context: Record<string, any>) => {
  Sentry.captureException(error, {
    level: 'error',
    tags: {
      critical: true,
      service: context.service,
      endpoint: context.endpoint
    },
    extra: context,
    fingerprint: [context.service, error.message]
  });

  // Slack webhook for P0 incidents
  if (context.severity === 'P0') {
    fetch(process.env.SLACK_ALERT_WEBHOOK!, {
      method: 'POST',
      body: JSON.stringify({
        text: `🚨 P0 INCIDENT: ${error.message}`,
        attachments: [{
          color: 'danger',
          fields: [
            { title: 'Service', value: context.service, short: true },
            { title: 'Error', value: error.message, short: false }
          ]
        }]
      })
    });
  }
};
```

### 2.2 Application Performance Monitoring (APM)

**Vercel Analytics Integration:**
```typescript
// app/layout.tsx
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/next';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
```

**Custom Performance Tracking:**
```typescript
// lib/monitoring/performance.ts
export class PerformanceMonitor {
  static trackTransformation(startTime: number, success: boolean) {
    const duration = Date.now() - startTime;

    // Send to analytics
    fetch('/api/metrics/track', {
      method: 'POST',
      body: JSON.stringify({
        metric: 'transformation_duration',
        value: duration,
        success,
        timestamp: Date.now()
      })
    });

    // Alert if over SLO
    if (duration > 3000) {
      Sentry.captureMessage('Transformation SLO breach', {
        level: 'warning',
        extra: { duration, slo: 3000 }
      });
    }
  }

  static trackImageUpload(fileSize: number, duration: number) {
    const throughput = fileSize / duration; // bytes/ms

    if (duration > 2000) {
      Sentry.captureMessage('Upload performance degraded', {
        level: 'warning',
        extra: { fileSize, duration, throughput }
      });
    }
  }
}
```

### 2.3 Infrastructure Monitoring

**Vercel Deployment Monitoring:**
```javascript
// Monitor deployment health
// Check: https://vercel.com/your-team/magic-mirror-ai/analytics

// Key metrics to track:
// - Edge function invocations
// - Edge function errors
// - Edge function duration
// - Bandwidth usage
// - Build duration
```

**Supabase Monitoring Dashboard:**
```sql
-- Database performance queries
-- Run in Supabase SQL Editor

-- Slow queries (> 200ms)
SELECT
  query,
  mean_exec_time,
  calls,
  total_exec_time
FROM pg_stat_statements
WHERE mean_exec_time > 200
ORDER BY mean_exec_time DESC
LIMIT 20;

-- Table sizes and bloat
SELECT
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- Connection pool status
SELECT count(*) as connections, state
FROM pg_stat_activity
GROUP BY state;
```

**Google Cloud Monitoring (Imagen 3):**
```bash
# Setup Cloud Monitoring alerts
gcloud alpha monitoring policies create \
  --notification-channels=CHANNEL_ID \
  --display-name="Imagen 3 API Errors" \
  --condition-display-name="Error rate > 5%" \
  --condition-threshold-value=0.05 \
  --condition-threshold-duration=300s
```

### 2.4 Alert Routing Matrix

| Alert Type | Severity | Destination | Response Time | Escalation |
|------------|----------|-------------|---------------|------------|
| **P0: Service Down** | Critical | PagerDuty + SMS | 5 min | On-call engineer → CTO |
| **P1: SLO Breach** | High | Slack #incidents | 15 min | Team lead → On-call |
| **P2: Performance Degradation** | Medium | Slack #alerts | 1 hour | Team rotation |
| **P3: Warning Threshold** | Low | Email digest | 24 hours | Weekly review |
| **Payment Failures** | Critical | Slack #revenue + PagerDuty | 5 min | Payment team |
| **Security Events** | Critical | Security team + CTO | Immediate | Security protocol |

**Alert Configuration (Sentry):**
```yaml
# .sentry/alerts.yaml
alerts:
  - name: "P0: API Route Failures"
    conditions:
      - event.type: error
      - event.tags.critical: true
      - event.count: > 10 in 5m
    actions:
      - pagerduty: on-call-engineering
      - slack: "#incidents"

  - name: "P1: Transformation SLO Breach"
    conditions:
      - event.transaction: "/api/transform"
      - event.duration: > 3000ms
      - event.count: > 50 in 10m
    actions:
      - slack: "#alerts"
      - email: engineering-team

  - name: "Revenue: Payment Processing Errors"
    conditions:
      - event.message: contains "stripe"
      - event.level: error
      - event.count: > 5 in 5m
    actions:
      - pagerduty: payment-oncall
      - slack: "#revenue"
```

---

## 3. Performance Budgets

### 3.1 Frontend Performance Budget

```javascript
// lighthouse-budget.json
{
  "budgets": [
    {
      "path": "/*",
      "resourceSizes": [
        { "resourceType": "script", "budget": 300 },
        { "resourceType": "stylesheet", "budget": 50 },
        { "resourceType": "image", "budget": 500 },
        { "resourceType": "font", "budget": 100 },
        { "resourceType": "total", "budget": 1000 }
      ],
      "resourceCounts": [
        { "resourceType": "script", "budget": 15 },
        { "resourceType": "stylesheet", "budget": 5 },
        { "resourceType": "third-party", "budget": 10 }
      ],
      "timings": [
        { "metric": "first-contentful-paint", "budget": 1500 },
        { "metric": "largest-contentful-paint", "budget": 2500 },
        { "metric": "interactive", "budget": 3500 },
        { "metric": "total-blocking-time", "budget": 300 },
        { "metric": "cumulative-layout-shift", "budget": 0.1 }
      ]
    },
    {
      "path": "/dashboard/*",
      "resourceSizes": [
        { "resourceType": "script", "budget": 400 },
        { "resourceType": "total", "budget": 1200 }
      ]
    }
  ]
}
```

**Enforcement in CI/CD:**
```json
// package.json
{
  "scripts": {
    "perf:audit": "lighthouse-ci --budget-path=lighthouse-budget.json",
    "perf:monitor": "npx unlighthouse-ci --site https://magic-mirror-ai.vercel.app"
  }
}
```

### 3.2 API Performance Budget

```typescript
// lib/monitoring/api-budget.ts
export const API_PERFORMANCE_BUDGET = {
  '/api/auth/login': { p95: 800, p99: 1000 },
  '/api/auth/signup': { p95: 1000, p99: 1500 },
  '/api/transform': { p95: 2800, p99: 3000 },
  '/api/upload': { p95: 1500, p99: 2000 },
  '/api/subscriptions/create': { p95: 4000, p99: 5000 },
  '/api/images/generate': { p95: 2500, p99: 3000 },
  '/api/user/profile': { p95: 200, p99: 500 }
};

export function checkPerformanceBudget(
  endpoint: string,
  duration: number,
  percentile: 'p95' | 'p99'
) {
  const budget = API_PERFORMANCE_BUDGET[endpoint]?.[percentile];
  if (budget && duration > budget) {
    Sentry.captureMessage(`Performance budget exceeded: ${endpoint}`, {
      level: 'warning',
      extra: { endpoint, duration, budget, percentile, overage: duration - budget }
    });
  }
}
```

### 3.3 Database Query Budget

```typescript
// lib/db/query-monitor.ts
const QUERY_BUDGET_MS = 200;

export async function monitoredQuery<T>(
  queryName: string,
  queryFn: () => Promise<T>
): Promise<T> {
  const start = performance.now();

  try {
    const result = await queryFn();
    const duration = performance.now() - start;

    if (duration > QUERY_BUDGET_MS) {
      console.warn(`Slow query detected: ${queryName} (${duration.toFixed(2)}ms)`);

      Sentry.captureMessage('Database query exceeded budget', {
        level: 'warning',
        extra: { queryName, duration, budget: QUERY_BUDGET_MS }
      });
    }

    return result;
  } catch (error) {
    Sentry.captureException(error, {
      tags: { queryName, dbOperation: true }
    });
    throw error;
  }
}
```

---

## 4. Logging Strategy

### 4.1 Structured Logging Framework

```typescript
// lib/logging/logger.ts
import * as Sentry from '@sentry/nextjs';

export enum LogLevel {
  DEBUG = 'debug',
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error',
  CRITICAL = 'critical'
}

export interface LogContext {
  userId?: string;
  sessionId?: string;
  requestId?: string;
  endpoint?: string;
  action?: string;
  metadata?: Record<string, any>;
}

export class Logger {
  private static instance: Logger;

  static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  log(level: LogLevel, message: string, context?: LogContext) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      ...context,
      environment: process.env.VERCEL_ENV || 'development'
    };

    // Console output with formatting
    if (process.env.NODE_ENV === 'development') {
      console.log(JSON.stringify(logEntry, null, 2));
    } else {
      console.log(JSON.stringify(logEntry)); // Structured for log aggregation
    }

    // Send to Sentry for error/critical
    if (level === LogLevel.ERROR || level === LogLevel.CRITICAL) {
      Sentry.captureMessage(message, {
        level: level === LogLevel.CRITICAL ? 'fatal' : 'error',
        extra: context
      });
    }

    // Send to external logging service (e.g., Datadog, Logtail)
    if (process.env.LOGTAIL_TOKEN) {
      fetch('https://in.logtail.com/', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.LOGTAIL_TOKEN}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(logEntry)
      }).catch(err => console.error('Failed to send log to Logtail:', err));
    }
  }

  info(message: string, context?: LogContext) {
    this.log(LogLevel.INFO, message, context);
  }

  warn(message: string, context?: LogContext) {
    this.log(LogLevel.WARN, message, context);
  }

  error(message: string, context?: LogContext) {
    this.log(LogLevel.ERROR, message, context);
  }

  critical(message: string, context?: LogContext) {
    this.log(LogLevel.CRITICAL, message, context);
  }
}

export const logger = Logger.getInstance();
```

### 4.2 Log Retention Policy

| Log Type | Retention | Storage | Purpose |
|----------|-----------|---------|---------|
| **Application Logs** | 30 days | Vercel Logs + Logtail | Debugging, audit |
| **Error Logs** | 90 days | Sentry | Error analysis, trends |
| **Performance Metrics** | 90 days | Vercel Analytics | Optimization |
| **Audit Logs** | 7 years | Supabase + S3 | Compliance (HIPAA) |
| **Payment Logs** | 7 years | Stripe + S3 | Financial compliance |
| **User Activity** | 1 year | Supabase | Product analytics |
| **Security Events** | 1 year | Supabase + SIEM | Security investigations |

### 4.3 Critical Events to Log

```typescript
// lib/logging/events.ts
export enum CriticalEvent {
  USER_SIGNUP = 'user.signup',
  USER_LOGIN = 'user.login',
  USER_LOGOUT = 'user.logout',
  SUBSCRIPTION_CREATED = 'subscription.created',
  SUBSCRIPTION_CANCELLED = 'subscription.cancelled',
  PAYMENT_SUCCESS = 'payment.success',
  PAYMENT_FAILED = 'payment.failed',
  TRANSFORMATION_STARTED = 'transformation.started',
  TRANSFORMATION_COMPLETED = 'transformation.completed',
  TRANSFORMATION_FAILED = 'transformation.failed',
  IMAGE_UPLOADED = 'image.uploaded',
  IMAGE_DELETED = 'image.deleted',
  API_KEY_ROTATION = 'security.api_key_rotation',
  UNAUTHORIZED_ACCESS = 'security.unauthorized_access',
  DATA_EXPORT = 'compliance.data_export',
  DATA_DELETION = 'compliance.data_deletion'
}

export function logCriticalEvent(
  event: CriticalEvent,
  context: LogContext
) {
  logger.info(`Critical Event: ${event}`, {
    ...context,
    eventType: event,
    critical: true
  });

  // Store in audit log table
  supabase.from('audit_logs').insert({
    event_type: event,
    user_id: context.userId,
    session_id: context.sessionId,
    metadata: context.metadata,
    timestamp: new Date().toISOString()
  });
}
```

---

## 5. Rollout & Deployment Strategy

### 5.1 Deployment Pipeline

```yaml
# .github/workflows/deploy.yml
name: Production Deployment

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Install dependencies
        run: npm ci
      - name: Run tests
        run: npm test
      - name: Run E2E tests
        run: npm run test:e2e
      - name: Lighthouse CI
        run: npm run perf:audit

  security:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Run Snyk security scan
        run: npx snyk test
      - name: Check for secrets
        run: npx gitleaks detect

  deploy-preview:
    needs: [test, security]
    if: github.event_name == 'pull_request'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to Vercel Preview
        run: vercel deploy --prebuilt
        env:
          VERCEL_TOKEN: ${{ secrets.VERCEL_TOKEN }}

  deploy-production:
    needs: [test, security]
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to Vercel Production
        run: vercel deploy --prod --prebuilt
        env:
          VERCEL_TOKEN: ${{ secrets.VERCEL_TOKEN }}
      - name: Run smoke tests
        run: npm run test:smoke
      - name: Notify Slack
        run: |
          curl -X POST ${{ secrets.SLACK_WEBHOOK }} \
            -H 'Content-Type: application/json' \
            -d '{"text":"✅ Production deployment successful"}'
```

### 5.2 Progressive Rollout Strategy

**Phase 1: Canary Deployment (5% traffic)**
```typescript
// middleware.ts
export function middleware(request: NextRequest) {
  const canaryPercent = 5;
  const random = Math.random() * 100;

  if (random < canaryPercent) {
    // Route to canary deployment
    return NextResponse.rewrite(
      new URL('/canary' + request.nextUrl.pathname, request.url)
    );
  }

  return NextResponse.next();
}
```

**Phase 2: Gradual Rollout Schedule**
| Time | Traffic % | Duration | Rollback Trigger |
|------|-----------|----------|------------------|
| T+0 | 5% | 30 min | Error rate > 0.5% |
| T+30m | 25% | 1 hour | Error rate > 0.3% |
| T+90m | 50% | 2 hours | Error rate > 0.2% |
| T+3h | 100% | N/A | Error rate > 0.1% |

**Automated Rollback:**
```typescript
// scripts/auto-rollback.ts
async function monitorDeployment(deploymentId: string) {
  const errorThreshold = 0.005; // 0.5%
  const checkInterval = 60000; // 1 minute

  const interval = setInterval(async () => {
    const metrics = await fetchDeploymentMetrics(deploymentId);

    if (metrics.errorRate > errorThreshold) {
      console.error(`Error rate ${metrics.errorRate} exceeds threshold ${errorThreshold}`);
      await rollbackDeployment(deploymentId);
      await notifyTeam('Automatic rollback triggered', metrics);
      clearInterval(interval);
    }
  }, checkInterval);
}
```

### 5.3 Feature Flags

```typescript
// lib/feature-flags.ts
export enum Feature {
  VOICE_TRANSFORMATION = 'voice_transformation',
  CAPTURE_360 = '360_capture',
  CLINIC_EXPORT = 'clinic_export',
  LIVE_AR = 'live_ar',
  NEW_PRICING = 'new_pricing_structure'
}

export class FeatureFlags {
  static async isEnabled(
    feature: Feature,
    userId?: string
  ): Promise<boolean> {
    // Check environment override
    const envKey = `NEXT_PUBLIC_ENABLE_${feature.toUpperCase()}`;
    if (process.env[envKey] === 'false') return false;

    // Check remote config (e.g., LaunchDarkly, Vercel Edge Config)
    const edgeConfig = await fetch(
      `https://edge-config.vercel.com/${process.env.EDGE_CONFIG_ID}/item/features`,
      { headers: { Authorization: `Bearer ${process.env.EDGE_CONFIG_TOKEN}` } }
    ).then(r => r.json());

    const featureConfig = edgeConfig[feature];

    // Percentage rollout
    if (featureConfig.rolloutPercent < 100 && userId) {
      const hash = hashUserId(userId);
      return hash % 100 < featureConfig.rolloutPercent;
    }

    return featureConfig.enabled;
  }
}
```

### 5.4 Database Migration Strategy

```typescript
// supabase/migrations/run-migration.ts
async function runMigration(migrationName: string) {
  // Step 1: Backup database
  await backupDatabase();

  // Step 2: Run migration in transaction
  const { error } = await supabase.rpc('run_migration', {
    migration_sql: fs.readFileSync(`./migrations/${migrationName}.sql`, 'utf8')
  });

  if (error) {
    console.error('Migration failed, rolling back...', error);
    await restoreDatabase();
    throw error;
  }

  // Step 3: Verify data integrity
  const integrityCheck = await verifyDataIntegrity();
  if (!integrityCheck.passed) {
    await restoreDatabase();
    throw new Error('Data integrity check failed');
  }

  console.log('Migration successful');
}
```

---

## 6. Disaster Recovery Plan

### 6.1 Recovery Time Objectives (RTO) & Recovery Point Objectives (RPO)

| Component | RTO | RPO | Recovery Strategy |
|-----------|-----|-----|-------------------|
| **Frontend (Vercel)** | 5 min | 0 min | Automatic failover, instant rollback |
| **Database (Supabase)** | 30 min | 5 min | Point-in-time recovery, hourly backups |
| **File Storage** | 1 hour | 15 min | Multi-region replication |
| **Payment System** | 15 min | 0 min | Stripe redundancy, webhook replay |
| **Auth System** | 15 min | 0 min | Supabase Auth redundancy |

### 6.2 Backup Strategy

**Database Backups:**
```sql
-- Automated daily backups via Supabase
-- Manual backup script for critical operations
-- supabase/scripts/backup.sh

#!/bin/bash
BACKUP_DIR="./backups/$(date +%Y%m%d_%H%M%S)"
mkdir -p "$BACKUP_DIR"

# Backup database schema
pg_dump -h $SUPABASE_HOST -U postgres -s -f "$BACKUP_DIR/schema.sql" postgres

# Backup data
pg_dump -h $SUPABASE_HOST -U postgres -a -f "$BACKUP_DIR/data.sql" postgres

# Upload to S3 for redundancy
aws s3 cp "$BACKUP_DIR" "s3://magic-mirror-backups/db/" --recursive

echo "Backup completed: $BACKUP_DIR"
```

**File Storage Backups:**
```typescript
// scripts/backup-storage.ts
async function backupStorageBucket() {
  const { data: files } = await supabase.storage
    .from('transformations')
    .list();

  for (const file of files) {
    const { data } = await supabase.storage
      .from('transformations')
      .download(file.name);

    // Upload to S3 backup bucket
    await s3.upload({
      Bucket: 'magic-mirror-backup-storage',
      Key: `transformations/${file.name}`,
      Body: data
    }).promise();
  }
}

// Run daily via cron
// 0 2 * * * node scripts/backup-storage.ts
```

### 6.3 Incident Response Procedures

**P0 Incident: Complete Service Outage**

1. **Detection** (0-2 min)
   - Monitoring alerts trigger
   - PagerDuty notifies on-call engineer
   - Auto-create incident in Slack #incidents

2. **Initial Response** (2-5 min)
   - On-call engineer acknowledges
   - Create status page update: "Investigating"
   - Assemble incident team via Slack

3. **Diagnosis** (5-15 min)
   - Check Vercel deployment status
   - Review Sentry error spike
   - Query Supabase health dashboard
   - Check external service status (Stripe, Google Cloud)

4. **Mitigation** (15-30 min)
   - If deployment issue: Rollback to previous version
   - If database issue: Failover to replica
   - If API dependency: Enable circuit breaker, degraded mode

5. **Recovery** (30-60 min)
   - Verify service restoration
   - Monitor error rates return to baseline
   - Update status page: "Resolved"

6. **Post-Incident** (24-48 hours)
   - Write incident report
   - Root cause analysis
   - Create follow-up tasks
   - Update runbooks

**Rollback Playbook:**
```bash
# Immediate rollback to previous Vercel deployment
vercel rollback

# Or rollback to specific deployment
vercel rollback [deployment-url]

# Database rollback (if migration failed)
supabase db reset --db-url $DATABASE_URL
supabase db push --dry-run # verify
supabase db push

# Verify rollback
curl https://magic-mirror-ai.vercel.app/api/health
```

### 6.4 Data Loss Prevention

**Critical Data Protection:**
```typescript
// lib/data-protection.ts
export async function protectedDelete(
  table: string,
  id: string,
  userId: string
) {
  // Step 1: Create backup before deletion
  const { data: record } = await supabase
    .from(table)
    .select('*')
    .eq('id', id)
    .single();

  if (record) {
    await supabase.from('deleted_records_backup').insert({
      original_table: table,
      original_id: id,
      data: record,
      deleted_by: userId,
      deleted_at: new Date().toISOString(),
      retention_until: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000) // 90 days
    });
  }

  // Step 2: Soft delete (mark as deleted, don't actually remove)
  const { error } = await supabase
    .from(table)
    .update({ deleted: true, deleted_at: new Date().toISOString() })
    .eq('id', id);

  if (error) {
    logger.error('Protected delete failed', { table, id, error });
    throw error;
  }

  // Step 3: Log audit trail
  logCriticalEvent(CriticalEvent.DATA_DELETION, {
    userId,
    metadata: { table, id }
  });
}
```

### 6.5 Service Dependency Failover

**Stripe Payment Failover:**
```typescript
// lib/payments/failover.ts
async function processPaymentWithFailover(paymentIntent: string) {
  try {
    return await stripe.paymentIntents.confirm(paymentIntent);
  } catch (error) {
    // If Stripe is down, queue payment for retry
    await supabase.from('payment_queue').insert({
      payment_intent_id: paymentIntent,
      status: 'pending_retry',
      retry_count: 0,
      created_at: new Date().toISOString()
    });

    // Notify user
    return {
      status: 'processing',
      message: 'Payment is being processed. You will receive confirmation shortly.'
    };
  }
}

// Background job to retry queued payments
async function retryQueuedPayments() {
  const { data: queuedPayments } = await supabase
    .from('payment_queue')
    .select('*')
    .eq('status', 'pending_retry')
    .lt('retry_count', 3);

  for (const payment of queuedPayments) {
    try {
      await stripe.paymentIntents.confirm(payment.payment_intent_id);
      await supabase
        .from('payment_queue')
        .update({ status: 'completed' })
        .eq('id', payment.id);
    } catch (error) {
      await supabase
        .from('payment_queue')
        .update({ retry_count: payment.retry_count + 1 })
        .eq('id', payment.id);
    }
  }
}
```

**Google Imagen 3 API Failover:**
```typescript
// lib/ai/failover.ts
async function generateImageWithFailover(prompt: string) {
  try {
    return await generateWithImagen3(prompt);
  } catch (error) {
    logger.warn('Imagen 3 API failed, falling back to DALL-E', { error });

    // Fallback to OpenAI DALL-E
    try {
      return await generateWithDALLE(prompt);
    } catch (fallbackError) {
      // Queue for later processing
      await supabase.from('image_generation_queue').insert({
        prompt,
        status: 'queued',
        user_id: getCurrentUserId()
      });

      throw new Error('Image generation temporarily unavailable');
    }
  }
}
```

---

## 7. Cost Optimization Recommendations

### 7.1 Infrastructure Cost Analysis

**Current Monthly Projections (10,000 users):**
| Service | Usage | Cost | Optimization |
|---------|-------|------|--------------|
| **Vercel** | 1M requests, 100GB bandwidth | $20 Pro | Optimize images, enable compression |
| **Supabase** | 50GB storage, 500GB transfer | $25 Pro | Archive old transformations, optimize queries |
| **Stripe** | 500 transactions @ 2.9% + $0.30 | $435 | Volume pricing at 1000+/mo |
| **Google Cloud (Imagen 3)** | 5000 generations @ $0.04/img | $200 | Cache results, batch processing |
| **Sentry** | 50K events/mo | $26 | Filter noisy errors, sampling |
| **Total** | | **$706/mo** | Target: $500/mo |

### 7.2 Cost Optimization Strategies

**1. Image Storage Optimization:**
```typescript
// lib/storage/optimization.ts
async function optimizeStorageCosts() {
  // Move transformations older than 90 days to cold storage
  const { data: oldImages } = await supabase
    .from('transformations')
    .select('id, storage_path')
    .lt('created_at', new Date(Date.now() - 90 * 24 * 60 * 60 * 1000));

  for (const image of oldImages) {
    // Download from Supabase Storage
    const { data } = await supabase.storage
      .from('transformations')
      .download(image.storage_path);

    // Upload to S3 Glacier (cheaper long-term storage)
    await s3.upload({
      Bucket: 'magic-mirror-archive',
      Key: image.storage_path,
      Body: data,
      StorageClass: 'GLACIER'
    }).promise();

    // Delete from Supabase
    await supabase.storage
      .from('transformations')
      .remove([image.storage_path]);

    // Update database reference
    await supabase
      .from('transformations')
      .update({
        storage_location: 'glacier',
        archived: true
      })
      .eq('id', image.id);
  }
}

// Run weekly via cron
// 0 3 * * 0 node scripts/archive-old-images.ts
```

**2. AI Generation Cost Reduction:**
```typescript
// lib/ai/cost-optimization.ts
export class AIGenerationOptimizer {
  // Cache generated images by prompt hash
  static async getCachedOrGenerate(prompt: string, userId: string) {
    const promptHash = hashPrompt(prompt);

    // Check cache first
    const cached = await redis.get(`ai:cache:${promptHash}`);
    if (cached) {
      logger.info('AI cache hit', { promptHash, savings: 0.04 });
      return JSON.parse(cached);
    }

    // Generate new image
    const result = await generateImage(prompt);

    // Cache for 7 days (balance freshness vs cost)
    await redis.setex(`ai:cache:${promptHash}`, 7 * 24 * 60 * 60, JSON.stringify(result));

    return result;
  }

  // Batch processing for bulk transformations
  static async batchGenerate(requests: Array<{ prompt: string; userId: string }>) {
    // Google Cloud offers volume discounts for batch requests
    const batchSize = 10;
    const batches = chunk(requests, batchSize);

    const results = [];
    for (const batch of batches) {
      const batchResults = await Promise.all(
        batch.map(req => this.getCachedOrGenerate(req.prompt, req.userId))
      );
      results.push(...batchResults);
    }

    return results;
  }
}
```

**3. Database Query Optimization:**
```sql
-- Add indexes for frequently queried fields
CREATE INDEX idx_transformations_user_created ON transformations(user_id, created_at DESC);
CREATE INDEX idx_subscriptions_status ON subscriptions(status) WHERE status = 'active';
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp DESC);

-- Materialized view for analytics (reduce query load)
CREATE MATERIALIZED VIEW user_stats AS
SELECT
  user_id,
  COUNT(*) as total_transformations,
  MAX(created_at) as last_transformation,
  SUM(CASE WHEN created_at > NOW() - INTERVAL '30 days' THEN 1 ELSE 0 END) as transformations_30d
FROM transformations
GROUP BY user_id;

-- Refresh hourly via cron
REFRESH MATERIALIZED VIEW user_stats;
```

**4. Bandwidth Optimization:**
```typescript
// next.config.js
module.exports = {
  images: {
    formats: ['image/avif', 'image/webp'], // Modern formats = 50% smaller
    deviceSizes: [640, 750, 828, 1080, 1200],
    minimumCacheTTL: 31536000, // 1 year for static assets
  },

  compress: true, // Gzip/Brotli compression

  // Enable Vercel's Edge Middleware caching
  experimental: {
    runtime: 'edge',
  },

  // CDN cache headers
  async headers() {
    return [
      {
        source: '/assets/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
};
```

**5. Error Tracking Cost Reduction:**
```typescript
// sentry.config.ts
Sentry.init({
  // Sample non-critical errors
  beforeSend(event, hint) {
    // Always send critical errors
    if (event.level === 'fatal' || event.tags?.critical) {
      return event;
    }

    // Sample 10% of warnings
    if (event.level === 'warning' && Math.random() > 0.1) {
      return null;
    }

    // Filter noisy errors
    const noisyErrors = [
      'ResizeObserver loop',
      'Script error',
      'Network request failed' // Often user network issues
    ];

    if (noisyErrors.some(err => event.message?.includes(err))) {
      return null;
    }

    return event;
  }
});
```

### 7.3 Cost Alerting

```typescript
// scripts/cost-monitoring.ts
async function monitorMonthlyCosts() {
  const budget = 500; // $500/month target

  // Fetch current month costs from billing APIs
  const vercelCost = await fetchVercelCost();
  const supabaseCost = await fetchSupabaseCost();
  const stripeCost = await fetchStripeFees();
  const googleCloudCost = await fetchGoogleCloudCost();

  const totalCost = vercelCost + supabaseCost + stripeCost + googleCloudCost;
  const projectedMonthly = (totalCost / new Date().getDate()) * 30;

  if (projectedMonthly > budget * 1.2) {
    await notifyTeam({
      title: '💸 Budget Alert',
      message: `Projected monthly cost: $${projectedMonthly.toFixed(2)} (20% over budget)`,
      breakdown: { vercelCost, supabaseCost, stripeCost, googleCloudCost }
    });
  }
}

// Run daily at 9am
// 0 9 * * * node scripts/cost-monitoring.ts
```

---

## 8. Runbook Quick Reference

### 8.1 Common Operations

**Check Service Health:**
```bash
# Frontend health
curl https://magic-mirror-ai.vercel.app/api/health

# Database connection
psql -h YOUR_SUPABASE_HOST -U postgres -c "SELECT 1"

# Stripe connectivity
stripe status

# Google Cloud quota
gcloud compute project-info describe --project=YOUR_PROJECT_ID
```

**View Real-Time Logs:**
```bash
# Vercel logs (last 100 lines)
vercel logs --follow --limit 100

# Supabase logs
supabase logs --tail

# Sentry errors (last hour)
sentry-cli issues list --status unresolved --since 1h
```

**Emergency Rollback:**
```bash
# 1. Rollback Vercel deployment
vercel rollback

# 2. Verify rollback
curl https://magic-mirror-ai.vercel.app/api/health

# 3. Notify team
curl -X POST $SLACK_WEBHOOK -d '{"text":"Emergency rollback executed"}'
```

**Database Emergency Procedures:**
```sql
-- Kill long-running queries (> 5 minutes)
SELECT pg_terminate_backend(pid)
FROM pg_stat_activity
WHERE state = 'active'
  AND query_start < NOW() - INTERVAL '5 minutes'
  AND query NOT LIKE '%pg_stat_activity%';

-- Check for locks
SELECT * FROM pg_locks WHERE NOT granted;

-- Vacuum bloated tables
VACUUM ANALYZE transformations;
```

### 8.2 On-Call Checklist

**Daily:**
- [ ] Review Sentry dashboard for error trends
- [ ] Check Vercel Analytics for performance regressions
- [ ] Monitor Stripe payment success rate
- [ ] Review Supabase database size and connection pool

**Weekly:**
- [ ] Audit cost projections vs budget
- [ ] Review slow query log
- [ ] Check SSL certificate expiration
- [ ] Test backup restoration procedure

**Monthly:**
- [ ] Conduct disaster recovery drill
- [ ] Review and update SLOs based on trends
- [ ] Audit user access and permissions
- [ ] Update dependencies and security patches

### 8.3 Escalation Contacts

| Issue Type | Primary | Secondary | Critical |
|------------|---------|-----------|----------|
| **Infrastructure** | DevOps Team | CTO | Vercel Support |
| **Database** | Backend Team | DBA | Supabase Support |
| **Payments** | Finance Team | CTO | Stripe Support |
| **Security** | Security Team | CTO | External Security Firm |
| **AI/ML** | ML Team | CTO | Google Cloud Support |

---

## 9. Compliance & Security Operations

### 9.1 HIPAA-Adjacent Requirements

**Data Encryption:**
```typescript
// All patient photos must be encrypted at rest
// Supabase storage bucket configuration
await supabase.storage.createBucket('patient-images', {
  public: false,
  fileSizeLimit: 10485760, // 10MB
  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/heic']
});

// Enable RLS (Row Level Security)
await supabase.rpc('enable_rls', { table_name: 'patient_data' });
```

**Access Logging:**
```typescript
// Log all access to sensitive data
export async function auditDataAccess(
  userId: string,
  action: 'read' | 'write' | 'delete',
  resource: string
) {
  await supabase.from('audit_logs').insert({
    user_id: userId,
    action,
    resource,
    ip_address: getClientIP(),
    timestamp: new Date().toISOString(),
    retention_period: '7_years' // HIPAA requirement
  });
}
```

### 9.2 Security Monitoring

**Suspicious Activity Detection:**
```typescript
// lib/security/anomaly-detection.ts
export async function detectAnomalies(userId: string) {
  const recentActions = await getUserActions(userId, '1 hour');

  // Too many API calls in short period
  if (recentActions.length > 100) {
    await flagSuspiciousActivity(userId, 'rate_limit_exceeded');
  }

  // Access from multiple IPs
  const uniqueIPs = new Set(recentActions.map(a => a.ip_address));
  if (uniqueIPs.size > 3) {
    await flagSuspiciousActivity(userId, 'multiple_ips');
  }

  // Failed login attempts
  const failedLogins = recentActions.filter(a =>
    a.action === 'login_failed'
  ).length;
  if (failedLogins > 5) {
    await lockAccount(userId, '15 minutes');
  }
}
```

---

## Appendix

### A. Monitoring Dashboard URLs

- **Vercel Dashboard:** https://vercel.com/magic-mirror-ai
- **Supabase Dashboard:** https://supabase.com/dashboard/project/YOUR_PROJECT
- **Sentry Dashboard:** https://sentry.io/organizations/YOUR_ORG/issues/
- **Stripe Dashboard:** https://dashboard.stripe.com/
- **Google Cloud Console:** https://console.cloud.google.com/
- **Status Page:** https://status.magic-mirror-ai.com (TODO: Setup)

### B. Runbook Changelog

| Date | Version | Changes | Author |
|------|---------|---------|--------|
| 2025-12-14 | 1.0 | Initial production runbook | Platform Team |

### C. Related Documentation

- [Security Threat Model](./SECURITY_THREAT_MODEL.md) (TODO)
- [API Documentation](./API_DOCS.md) (TODO)
- [Architecture Decision Records](./adr/) (TODO)
- [Disaster Recovery Procedures](./DR_PROCEDURES.md) (TODO)

---

**Document Status:** ✅ Ready for Production
**Next Review:** 2025-01-14 (30 days)
**Maintained By:** Platform Engineering Team
