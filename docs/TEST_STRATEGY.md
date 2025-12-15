# Magic Mirror AI - Test Strategy

## Executive Summary

This document outlines the comprehensive testing strategy for Magic Mirror AI, a body transformation visualization SaaS platform. The strategy covers unit, integration, end-to-end, and performance testing to ensure reliability, security, and quality across all critical user flows.

**Last Updated:** 2025-12-14
**Version:** 1.0
**Owner:** QA Engineering Team

---

## Table of Contents

1. [Testing Philosophy](#testing-philosophy)
2. [Test Pyramid Strategy](#test-pyramid-strategy)
3. [Testing Scope](#testing-scope)
4. [Unit Testing Strategy](#unit-testing-strategy)
5. [Integration Testing Strategy](#integration-testing-strategy)
6. [End-to-End Testing Strategy](#end-to-end-testing-strategy)
7. [API Testing Strategy](#api-testing-strategy)
8. [Security Testing](#security-testing)
9. [Performance Testing](#performance-testing)
10. [CI/CD Quality Gates](#cicd-quality-gates)
11. [Test Data Management](#test-data-management)
12. [Test Environment Strategy](#test-environment-strategy)
13. [Monitoring and Reporting](#monitoring-and-reporting)

---

## Testing Philosophy

### Core Principles

1. **Shift Left Testing** - Test early, test often
2. **Automation First** - Automate repetitive tests
3. **Risk-Based Testing** - Focus on critical paths
4. **Fast Feedback** - Quick test execution for rapid iteration
5. **Comprehensive Coverage** - Cover happy paths, edge cases, and failure scenarios

### Quality Goals

- **Code Coverage:** Minimum 80% for critical paths, 60% overall
- **Test Execution Time:** Unit tests < 30 seconds, Integration tests < 5 minutes
- **Bug Escape Rate:** < 5% of bugs reach production
- **Test Flakiness:** < 2% flaky test rate

---

## Test Pyramid Strategy

```
         /\
        /  \  E2E (10%)
       /____\
      /      \  Integration (30%)
     /________\
    /          \  Unit (60%)
   /____________\
```

### Distribution

- **Unit Tests (60%):** Fast, isolated component and function tests
- **Integration Tests (30%):** API, database, and service integration tests
- **E2E Tests (10%):** Critical user journey tests

---

## Testing Scope

### In Scope

#### Critical User Flows
1. **Authentication & Authorization**
   - Email/password signup
   - OAuth (Google, GitHub) authentication
   - Password reset flow
   - Session management
   - Protected route access

2. **Payment & Subscription**
   - Stripe checkout session creation
   - Subscription tier upgrades/downgrades
   - Webhook event processing
   - Payment failure handling
   - Usage limit enforcement

3. **Image Transformation**
   - Image upload validation
   - Transformation processing (Google Imagen 3)
   - Result storage and retrieval
   - Usage tracking
   - Error handling for API failures

4. **User Dashboard**
   - Mirror card CRUD operations
   - Gallery viewing
   - Usage statistics display
   - Subscription status display

5. **Feature Components**
   - LightingLens
   - AestheticCoPilot
   - FuturesTimeline
   - PostureOverlay
   - ExpressionMirror
   - PrivateReactionRoom

### Out of Scope (Manual Testing)
- Visual design QA
- Cross-browser compatibility (beyond Chrome/Firefox)
- Mobile device testing (initial release)
- Accessibility testing (WCAG compliance)

---

## Unit Testing Strategy

### Tools & Frameworks
- **Test Runner:** Jest
- **React Testing:** React Testing Library
- **Mocking:** Jest mocks, MSW (Mock Service Worker)
- **Coverage:** Istanbul (built into Jest)

### What to Test

#### React Components
```typescript
// Test file structure: ComponentName.test.tsx
- Rendering with default props
- Rendering with different prop combinations
- User interactions (clicks, inputs, form submissions)
- Conditional rendering logic
- Error states
- Loading states
- Accessibility (basic ARIA attributes)
```

#### Service Functions
```typescript
// Test file structure: serviceName.test.ts
- Happy path scenarios
- Error handling
- Input validation
- Edge cases (null, undefined, empty)
- Business logic correctness
- Mock external dependencies
```

#### Utility Functions
```typescript
// Test file structure: utilName.test.ts
- Pure function outputs
- Edge cases
- Error handling
- Type safety
```

### Unit Test Examples

#### Component Testing
```typescript
// __tests__/unit/components/LoginForm.test.tsx
- Should render login form with email and password inputs
- Should show validation errors for invalid email
- Should call onSubmit with form data when submitted
- Should disable submit button while loading
- Should display error message on auth failure
- Should redirect to OAuth provider on OAuth button click
```

#### Service Testing
```typescript
// __tests__/unit/services/lightingService.test.ts
- Should return all lighting presets
- Should create lighting session with default values
- Should throw error for invalid color temperature
- Should generate preview URL for valid preset
- Should handle API errors gracefully
```

### Coverage Requirements
- **Critical Components:** 90% coverage (auth, payment, transformation)
- **Standard Components:** 80% coverage
- **Utility Functions:** 100% coverage

---

## Integration Testing Strategy

### Tools & Frameworks
- **API Testing:** Supertest (for API routes)
- **Database:** Supabase Test Client with seeded data
- **Mocking:** Stripe Test Mode, Google API mocks

### What to Test

#### API Routes
```typescript
// Test file structure: route.integration.test.ts
- Request/response validation
- Authentication middleware
- Database operations
- Third-party API integration
- Error responses
- Rate limiting
```

#### Database Operations
```typescript
// Test user profile creation, updates, deletions
// Test subscription lifecycle
// Test transformation card CRUD
// Test usage tracking
// Test foreign key constraints
// Test database triggers
```

#### Third-Party Integrations
```typescript
// Supabase Auth
- User signup flow
- User login flow
- Session refresh
- OAuth flow

// Stripe
- Checkout session creation
- Webhook processing
- Customer creation
- Subscription updates

// Google Imagen 3 API
- Image transformation requests
- Error handling
- Rate limiting
- Response parsing
```

### Integration Test Examples

#### Auth Flow Integration
```typescript
// __tests__/integration/auth/signup.integration.test.ts
- Should create user in Supabase on successful signup
- Should create user_profile record
- Should send confirmation email
- Should reject duplicate email addresses
- Should validate password strength
```

#### Payment Flow Integration
```typescript
// __tests__/integration/payment/checkout.integration.test.ts
- Should create Stripe customer for new user
- Should create checkout session with correct price
- Should update user_profile with subscription tier on webhook
- Should handle failed payment webhook
- Should enforce usage limits based on tier
```

#### Transformation API Integration
```typescript
// __tests__/integration/transform/api.integration.test.ts
- Should validate image format and size
- Should enforce usage limits
- Should call Google Imagen 3 API
- Should store result in Supabase storage
- Should create transformation card record
- Should increment usage counter
```

---

## End-to-End Testing Strategy

### Tools & Frameworks
- **E2E Framework:** Playwright
- **Browser Coverage:** Chrome, Firefox
- **Test Data:** Seeded test users in staging environment

### Critical User Journeys

#### Journey 1: New User Onboarding
```gherkin
Given I am a new user
When I visit the homepage
And I click "Sign Up"
And I enter valid email and password
And I submit the form
Then I should be redirected to the dashboard
And I should see the welcome message
And I should see my free tier plan status
```

#### Journey 2: Complete Transformation Flow
```gherkin
Given I am a logged-in user
When I navigate to "New Transformation"
And I upload a valid image
And I select transformation type "Weight Loss"
And I set intensity to 50%
And I click "Generate Transformation"
Then I should see a loading state
And the transformation should complete within 30 seconds
And I should see the before/after comparison
And I should be able to save the mirror card
```

#### Journey 3: Subscription Upgrade
```gherkin
Given I am a logged-in free tier user
When I navigate to the pricing page
And I click "Upgrade to Pro"
And I complete the Stripe checkout
And I return to the dashboard
Then my plan should show "Pro"
And my usage limits should be updated
And I should see the pro features unlocked
```

#### Journey 4: Usage Limit Enforcement
```gherkin
Given I am a free tier user with 0 transforms remaining
When I attempt to create a new transformation
Then I should see an upgrade prompt
And the transformation should not be processed
And I should be redirected to the pricing page
```

### E2E Test Examples

```typescript
// __tests__/e2e/auth/complete-auth-flow.e2e.test.ts
test('should complete full signup and login flow', async ({ page }) => {
  // Signup
  await page.goto('/signup')
  await page.fill('[name="email"]', 'test@example.com')
  await page.fill('[name="password"]', 'SecurePass123!')
  await page.click('[type="submit"]')

  // Verify redirect to dashboard
  await expect(page).toHaveURL('/dashboard')

  // Logout
  await page.click('[aria-label="User menu"]')
  await page.click('text=Sign Out')

  // Login
  await page.goto('/login')
  await page.fill('[name="email"]', 'test@example.com')
  await page.fill('[name="password"]', 'SecurePass123!')
  await page.click('[type="submit"]')

  // Verify successful login
  await expect(page).toHaveURL('/dashboard')
})
```

---

## API Testing Strategy

### API Endpoints to Test

#### Authentication APIs
- `POST /api/auth/signup` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `POST /api/auth/refresh` - Token refresh
- `GET /api/auth/user` - Get current user

#### Payment APIs
- `POST /api/checkout` - Create Stripe checkout session
- `POST /api/webhook` - Handle Stripe webhooks
- `GET /api/subscription` - Get user subscription details

#### Transformation APIs
- `POST /api/transform` - Process image transformation
- `GET /api/transform/usage` - Get usage statistics
- `GET /api/transform/:id` - Get transformation details
- `DELETE /api/transform/:id` - Delete transformation

#### User APIs
- `GET /api/user/profile` - Get user profile
- `PUT /api/user/profile` - Update user profile
- `GET /api/user/cards` - Get user's mirror cards

### API Test Specifications

#### POST /api/transform
```typescript
// Happy Path
- Request: Valid image base64, transformation params
- Response: 200, { success: true, resultImageUrl, cardId }
- Database: New card record created, usage incremented

// Error Cases
- 401 if not authenticated
- 400 if image missing or invalid
- 400 if params invalid
- 429 if usage limit exceeded
- 500 if Google API fails

// Performance
- Response time < 30 seconds for standard image
- Concurrent request handling (10 simultaneous users)
```

#### POST /api/webhook
```typescript
// Event: checkout.session.completed
- Should update user subscription tier
- Should create subscription record
- Should update Stripe customer ID

// Event: customer.subscription.updated
- Should update subscription status
- Should update plan tier

// Event: customer.subscription.deleted
- Should downgrade to free tier
- Should update subscription status to canceled

// Security
- Should validate Stripe signature
- Should return 400 for invalid signature
- Should handle replay attacks
```

---

## Security Testing

### Authentication & Authorization
```typescript
// Tests to include:
- Unauthenticated users cannot access protected routes
- Users cannot access other users' data
- Session tokens expire correctly
- Password reset tokens are single-use
- OAuth state parameter prevents CSRF
- Brute force protection on login
```

### Input Validation
```typescript
// Tests to include:
- SQL injection attempts (via ORM)
- XSS attempts in user inputs
- File upload validation (size, type, content)
- API payload size limits
- Rate limiting on API endpoints
```

### Data Protection
```typescript
// Tests to include:
- Sensitive data encryption at rest
- HTTPS enforcement
- Secure cookie flags (httpOnly, secure, sameSite)
- No sensitive data in logs
- User data isolation in multi-tenant queries
```

### Stripe Security
```typescript
// Tests to include:
- Webhook signature verification
- Idempotency key usage
- No exposure of secret keys in client
- Customer ID validation before operations
```

---

## Performance Testing

### Load Testing
```typescript
// Scenarios:
1. Baseline Load
   - 10 concurrent users
   - Mix of dashboard, transform, and API requests
   - Expected: < 500ms response time for 95th percentile

2. Stress Test
   - 100 concurrent users
   - Transform API heavy
   - Expected: No errors, < 2s response time for 95th percentile

3. Spike Test
   - Sudden increase from 10 to 100 users
   - Expected: System recovers within 1 minute

4. Endurance Test
   - 50 concurrent users for 4 hours
   - Expected: No memory leaks, stable performance
```

### Performance Benchmarks

#### API Response Times (95th percentile)
- `GET /api/user/profile`: < 200ms
- `POST /api/checkout`: < 1s
- `POST /api/transform`: < 30s (includes Google API)
- `GET /api/transform/:id`: < 500ms

#### Frontend Performance
- First Contentful Paint (FCP): < 1.5s
- Largest Contentful Paint (LCP): < 2.5s
- Time to Interactive (TTI): < 3.5s
- Total Blocking Time (TBT): < 300ms

#### Database Performance
- User profile query: < 50ms
- Mirror card list query: < 100ms
- Usage statistics query: < 150ms

---

## CI/CD Quality Gates

### Pre-Commit Hooks
```bash
# .husky/pre-commit
- Run TypeScript type checking
- Run ESLint
- Run Prettier formatting check
- Run affected unit tests
```

### Pull Request Checks
```yaml
# .github/workflows/pr-checks.yml
name: PR Quality Gates
on: [pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - Checkout code
      - Install dependencies
      - Run TypeScript compilation
      - Run ESLint
      - Run unit tests with coverage
      - Run integration tests
      - Upload coverage to Codecov

  quality-gate:
    needs: test
    steps:
      - Check coverage >= 60% overall
      - Check coverage >= 80% for critical files
      - Check no critical ESLint errors
      - Check all tests passing
```

### Deployment Gates

#### Staging Deployment
```yaml
Required Checks:
- All PR checks passing
- Code review approved
- E2E tests passing in staging
- Performance benchmarks met
- Security scan passing (no critical vulnerabilities)
```

#### Production Deployment
```yaml
Required Checks:
- Staging deployment successful for 24 hours
- No critical errors in staging logs
- Manual QA approval
- E2E smoke tests passing in production
- Rollback plan documented
```

### Quality Metrics Dashboard

Track these metrics in CI/CD:
- Test coverage percentage (overall, per module)
- Test execution time trend
- Flaky test rate
- Bug escape rate (bugs found in production vs testing)
- Deployment frequency
- Mean time to recovery (MTTR)

---

## Test Data Management

### Test User Accounts

#### Staging Environment
```typescript
// Seeded test users
const testUsers = [
  {
    email: 'free-tier@test.com',
    plan: 'free',
    transformsUsed: 2,
    transformsLimit: 5
  },
  {
    email: 'pro-tier@test.com',
    plan: 'pro',
    transformsUsed: 50,
    transformsLimit: 1000
  },
  {
    email: 'clinic-tier@test.com',
    plan: 'clinic',
    transformsUsed: 100,
    transformsLimit: null // unlimited
  }
]
```

### Test Images
```typescript
// Test image repository
- small-valid-image.jpg (100KB, 800x600)
- large-valid-image.jpg (5MB, 4000x3000)
- invalid-format.bmp
- oversized-image.jpg (15MB)
- corrupted-image.jpg
- portrait-orientation.jpg
- landscape-orientation.jpg
```

### Stripe Test Data
```typescript
// Test credit cards (Stripe test mode)
- Success: 4242 4242 4242 4242
- Decline: 4000 0000 0000 0002
- Requires authentication: 4000 0025 0000 3155

// Test webhook events
- checkout.session.completed
- customer.subscription.updated
- customer.subscription.deleted
- invoice.payment_failed
```

---

## Test Environment Strategy

### Environment Tiers

#### Local Development
```yaml
Purpose: Developer testing
Database: Local Supabase instance
Stripe: Test mode
Google API: Mock service
Test Data: Minimal seeded data
```

#### CI/CD (GitHub Actions)
```yaml
Purpose: Automated testing
Database: Ephemeral Supabase project
Stripe: Test mode
Google API: Mock service
Test Data: Seeded on pipeline run
```

#### Staging
```yaml
Purpose: Pre-production validation
Database: Dedicated Supabase project (staging)
Stripe: Test mode
Google API: Real API with test quota
Test Data: Full seed data
URL: https://staging.magicmirror.ai
```

#### Production
```yaml
Purpose: Live user traffic
Database: Production Supabase project
Stripe: Live mode
Google API: Production quota
Test Data: Real user data
URL: https://magicmirror.ai
Monitoring: Full observability stack
```

---

## Monitoring and Reporting

### Test Execution Monitoring
```typescript
// Metrics to track:
- Test suite execution time (overall, per category)
- Test pass/fail rates
- Flaky test detection (tests that pass/fail inconsistently)
- Coverage trend over time
- Tests added/removed per sprint
```

### Production Monitoring for Testing
```typescript
// Real User Monitoring (RUM)
- Track transformation success rates
- Monitor payment completion rates
- Track auth success rates
- Monitor API error rates by endpoint
- Alert on anomalies (sudden drop in success rates)
```

### Test Reports

#### Daily Test Summary (Automated)
```
Subject: Magic Mirror AI - Daily Test Report

Unit Tests: ✅ 245 passed, 0 failed (2m 15s)
Integration Tests: ✅ 87 passed, 0 failed (8m 42s)
E2E Tests: ✅ 24 passed, 0 failed (15m 30s)

Coverage: 78.4% (+0.3% from yesterday)

Critical Path Coverage:
- Auth Flow: 92%
- Payment Flow: 88%
- Transform API: 85%

Flaky Tests: 0
New Tests: 3 (auth edge cases)
```

#### Weekly Quality Report
```
Sprint Week 4 - Quality Metrics

Tests Written: 15
Bugs Found in Testing: 8 (all resolved)
Bugs Found in Production: 0
Test Coverage: 78.4%

Performance:
- API p95 response time: 450ms (target: <500ms) ✅
- E2E test execution: 15m 30s (target: <20m) ✅

Action Items:
- Increase integration test coverage for new features
- Optimize slow-running unit tests
```

---

## Test Maintenance Strategy

### Quarterly Test Review
```
Review Process:
1. Identify flaky tests and fix or remove
2. Remove obsolete tests for deprecated features
3. Refactor duplicate test code
4. Update test data to reflect current business rules
5. Review and update test documentation
```

### Test Debt Management
```
Rules:
- No PR merged with failing tests
- New features must include tests (or document reason)
- Test coverage should not decrease
- Fix flaky tests within 1 sprint
- Refactor test code alongside production code
```

---

## Appendix

### Testing Tools & Libraries

```json
{
  "devDependencies": {
    // Unit & Integration Testing
    "jest": "^29.7.0",
    "@testing-library/react": "^14.1.2",
    "@testing-library/jest-dom": "^6.1.5",
    "@testing-library/user-event": "^14.5.1",
    "supertest": "^6.3.3",
    "msw": "^2.0.0",

    // E2E Testing
    "@playwright/test": "^1.40.0",

    // Mocking & Utilities
    "jest-mock-extended": "^3.0.5",
    "@faker-js/faker": "^8.3.1",

    // Coverage & Reporting
    "codecov": "^3.8.3",
    "@jest/reporters": "^29.7.0"
  }
}
```

### Test File Naming Conventions

```
Unit Tests:
- Component: ComponentName.test.tsx
- Service: serviceName.test.ts
- Utility: utilName.test.ts

Integration Tests:
- API: routeName.integration.test.ts
- Service: serviceName.integration.test.ts

E2E Tests:
- Feature: feature-name.e2e.test.ts
```

### Test Organization Structure

```
__tests__/
├── unit/
│   ├── components/
│   │   ├── auth/
│   │   │   ├── LoginForm.test.tsx
│   │   │   └── SignupForm.test.tsx
│   │   ├── dashboard/
│   │   └── features/
│   ├── services/
│   │   ├── lightingService.test.ts
│   │   └── transformationService.test.ts
│   └── utils/
├── integration/
│   ├── auth/
│   │   ├── signup.integration.test.ts
│   │   └── login.integration.test.ts
│   ├── payment/
│   │   ├── checkout.integration.test.ts
│   │   └── webhook.integration.test.ts
│   └── transform/
│       └── api.integration.test.ts
├── e2e/
│   ├── auth/
│   │   └── complete-auth-flow.e2e.test.ts
│   ├── payment/
│   │   └── subscription-upgrade.e2e.test.ts
│   └── transform/
│       └── full-transformation.e2e.test.ts
├── fixtures/
│   ├── images/
│   └── testData.ts
└── helpers/
    ├── testUtils.ts
    └── setupTests.ts
```

---

**Document Status:** Living Document
**Next Review Date:** 2026-01-14
**Feedback:** Submit issues or suggestions via GitHub Issues

---
