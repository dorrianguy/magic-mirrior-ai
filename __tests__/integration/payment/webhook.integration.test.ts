/**
 * Stripe Webhook Integration Tests
 * Tests webhook event processing for subscription lifecycle
 */

import { POST } from '@/app/api/webhook/route'
import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'

// Mock dependencies
jest.mock('stripe')
jest.mock('@supabase/supabase-js')

describe('POST /api/webhook - Integration Tests', () => {
  let mockStripe: any
  let mockSupabase: any
  const mockWebhookSecret = 'whsec_test_secret'

  beforeEach(() => {
    jest.clearAllMocks()

    // Set environment variables
    process.env.STRIPE_WEBHOOK_SECRET = mockWebhookSecret
    process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID = 'price_pro'
    process.env.NEXT_PUBLIC_STRIPE_CLINIC_PRICE_ID = 'price_clinic'

    // Mock Stripe
    mockStripe = {
      webhooks: {
        constructEvent: jest.fn(),
      },
      subscriptions: {
        retrieve: jest.fn(),
      },
    }
    ;(Stripe as unknown as jest.Mock).mockImplementation(() => mockStripe)

    // Mock Supabase admin client
    mockSupabase = {
      from: jest.fn(),
    }
    ;(createClient as jest.Mock).mockReturnValue(mockSupabase)
  })

  describe('Webhook Signature Verification', () => {
    it('should verify webhook signature', async () => {
      const eventBody = JSON.stringify({ type: 'test.event' })
      const signature = 'test_signature'

      mockStripe.webhooks.constructEvent.mockReturnValue({
        type: 'test.event',
        data: { object: {} },
      })

      const request = new Request('http://localhost:3000/api/webhook', {
        method: 'POST',
        headers: {
          'stripe-signature': signature,
        },
        body: eventBody,
      })

      await POST(request)

      expect(mockStripe.webhooks.constructEvent).toHaveBeenCalledWith(
        eventBody,
        signature,
        mockWebhookSecret
      )
    })

    it('should reject invalid signature', async () => {
      const eventBody = JSON.stringify({ type: 'test.event' })
      const signature = 'invalid_signature'

      mockStripe.webhooks.constructEvent.mockImplementation(() => {
        throw new Error('Invalid signature')
      })

      const request = new Request('http://localhost:3000/api/webhook', {
        method: 'POST',
        headers: {
          'stripe-signature': signature,
        },
        body: eventBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Invalid signature')
    })

    it('should reject webhook with missing signature', async () => {
      const eventBody = JSON.stringify({ type: 'test.event' })

      const request = new Request('http://localhost:3000/api/webhook', {
        method: 'POST',
        body: eventBody,
      })

      const response = await POST(request)

      expect(response.status).toBe(400)
    })
  })

  describe('checkout.session.completed Event', () => {
    const mockUserId = 'user_123'
    const mockCustomerId = 'cus_123'
    const mockSubscriptionId = 'sub_123'

    beforeEach(() => {
      const mockEvent = {
        type: 'checkout.session.completed',
        data: {
          object: {
            id: 'cs_test_123',
            customer: mockCustomerId,
            subscription: mockSubscriptionId,
            metadata: {
              supabase_user_id: mockUserId,
            },
          },
        },
      }

      mockStripe.webhooks.constructEvent.mockReturnValue(mockEvent)
      mockStripe.subscriptions.retrieve.mockResolvedValue({
        id: mockSubscriptionId,
        customer: mockCustomerId,
        status: 'active',
        current_period_start: 1609459200,
        current_period_end: 1612137600,
        items: {
          data: [
            {
              price: {
                id: 'price_basic',
              },
            },
          ],
        },
        metadata: {
          supabase_user_id: mockUserId,
        },
      })
    })

    it('should update user profile with subscription tier', async () => {
      const mockUpdate = jest.fn(() => ({
        eq: jest.fn(() => Promise.resolve({ error: null })),
      }))

      mockSupabase.from.mockReturnValue({
        update: mockUpdate,
        upsert: jest.fn(() => Promise.resolve({ error: null })),
      })

      const request = new Request('http://localhost:3000/api/webhook', {
        method: 'POST',
        headers: { 'stripe-signature': 'sig_test' },
        body: JSON.stringify({}),
      })

      await POST(request)

      expect(mockUpdate).toHaveBeenCalledWith({
        subscription_tier: 'basic',
        stripe_customer_id: mockCustomerId,
      })
    })

    it('should create subscription record', async () => {
      const mockUpsert = jest.fn(() => Promise.resolve({ error: null }))

      mockSupabase.from.mockReturnValue({
        update: jest.fn(() => ({
          eq: jest.fn(() => Promise.resolve({ error: null })),
        })),
        upsert: mockUpsert,
      })

      const request = new Request('http://localhost:3000/api/webhook', {
        method: 'POST',
        headers: { 'stripe-signature': 'sig_test' },
        body: JSON.stringify({}),
      })

      await POST(request)

      expect(mockUpsert).toHaveBeenCalledWith(
        expect.objectContaining({
          user_id: mockUserId,
          stripe_subscription_id: mockSubscriptionId,
          stripe_price_id: 'price_basic',
          plan: 'basic',
          status: 'active',
        })
      )
    })

    it('should map Pro price ID to pro tier', async () => {
      mockStripe.subscriptions.retrieve.mockResolvedValue({
        id: mockSubscriptionId,
        customer: mockCustomerId,
        status: 'active',
        current_period_start: 1609459200,
        current_period_end: 1612137600,
        items: {
          data: [
            {
              price: {
                id: 'price_pro',
              },
            },
          ],
        },
        metadata: {
          supabase_user_id: mockUserId,
        },
      })

      const mockUpdate = jest.fn(() => ({
        eq: jest.fn(() => Promise.resolve({ error: null })),
      }))

      mockSupabase.from.mockReturnValue({
        update: mockUpdate,
        upsert: jest.fn(() => Promise.resolve({ error: null })),
      })

      const request = new Request('http://localhost:3000/api/webhook', {
        method: 'POST',
        headers: { 'stripe-signature': 'sig_test' },
        body: JSON.stringify({}),
      })

      await POST(request)

      expect(mockUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          subscription_tier: 'pro',
        })
      )
    })

    it('should map Clinic price ID to clinic tier', async () => {
      mockStripe.subscriptions.retrieve.mockResolvedValue({
        id: mockSubscriptionId,
        customer: mockCustomerId,
        status: 'active',
        current_period_start: 1609459200,
        current_period_end: 1612137600,
        items: {
          data: [
            {
              price: {
                id: 'price_clinic',
              },
            },
          ],
        },
        metadata: {
          supabase_user_id: mockUserId,
        },
      })

      const mockUpdate = jest.fn(() => ({
        eq: jest.fn(() => Promise.resolve({ error: null })),
      }))

      mockSupabase.from.mockReturnValue({
        update: mockUpdate,
        upsert: jest.fn(() => Promise.resolve({ error: null })),
      })

      const request = new Request('http://localhost:3000/api/webhook', {
        method: 'POST',
        headers: { 'stripe-signature': 'sig_test' },
        body: JSON.stringify({}),
      })

      await POST(request)

      expect(mockUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          subscription_tier: 'clinic',
        })
      )
    })
  })

  describe('customer.subscription.updated Event', () => {
    const mockUserId = 'user_123'
    const mockSubscriptionId = 'sub_123'

    it('should update subscription status', async () => {
      const mockEvent = {
        type: 'customer.subscription.updated',
        data: {
          object: {
            id: mockSubscriptionId,
            status: 'past_due',
            current_period_start: 1609459200,
            current_period_end: 1612137600,
            items: {
              data: [
                {
                  price: {
                    id: 'price_pro',
                  },
                },
              ],
            },
            metadata: {
              supabase_user_id: mockUserId,
            },
          },
        },
      }

      mockStripe.webhooks.constructEvent.mockReturnValue(mockEvent)

      const mockUpdate = jest.fn(() => ({
        eq: jest.fn(() => Promise.resolve({ error: null })),
      }))

      mockSupabase.from.mockReturnValue({
        update: mockUpdate,
      })

      const request = new Request('http://localhost:3000/api/webhook', {
        method: 'POST',
        headers: { 'stripe-signature': 'sig_test' },
        body: JSON.stringify({}),
      })

      await POST(request)

      // Should update subscription record
      expect(mockUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'past_due',
        })
      )
    })

    it('should update user tier when subscription becomes active', async () => {
      const mockEvent = {
        type: 'customer.subscription.updated',
        data: {
          object: {
            id: mockSubscriptionId,
            status: 'active',
            current_period_start: 1609459200,
            current_period_end: 1612137600,
            items: {
              data: [
                {
                  price: {
                    id: 'price_pro',
                  },
                },
              ],
            },
            metadata: {
              supabase_user_id: mockUserId,
            },
          },
        },
      }

      mockStripe.webhooks.constructEvent.mockReturnValue(mockEvent)

      const mockUpdate = jest.fn(() => ({
        eq: jest.fn(() => Promise.resolve({ error: null })),
      }))

      mockSupabase.from.mockReturnValue({
        update: mockUpdate,
      })

      const request = new Request('http://localhost:3000/api/webhook', {
        method: 'POST',
        headers: { 'stripe-signature': 'sig_test' },
        body: JSON.stringify({}),
      })

      await POST(request)

      // Should update user profile with pro tier
      expect(mockUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          subscription_tier: 'pro',
        })
      )
    })

    it('should downgrade user to free tier when subscription becomes inactive', async () => {
      const mockEvent = {
        type: 'customer.subscription.updated',
        data: {
          object: {
            id: mockSubscriptionId,
            status: 'canceled',
            current_period_start: 1609459200,
            current_period_end: 1612137600,
            items: {
              data: [
                {
                  price: {
                    id: 'price_pro',
                  },
                },
              ],
            },
            metadata: {
              supabase_user_id: mockUserId,
            },
          },
        },
      }

      mockStripe.webhooks.constructEvent.mockReturnValue(mockEvent)

      const mockUpdate = jest.fn(() => ({
        eq: jest.fn(() => Promise.resolve({ error: null })),
      }))

      mockSupabase.from.mockReturnValue({
        update: mockUpdate,
      })

      const request = new Request('http://localhost:3000/api/webhook', {
        method: 'POST',
        headers: { 'stripe-signature': 'sig_test' },
        body: JSON.stringify({}),
      })

      await POST(request)

      // Should update user profile to free tier
      expect(mockUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          subscription_tier: 'free',
        })
      )
    })
  })

  describe('customer.subscription.deleted Event', () => {
    const mockUserId = 'user_123'
    const mockSubscriptionId = 'sub_123'

    it('should update subscription status to canceled', async () => {
      const mockEvent = {
        type: 'customer.subscription.deleted',
        data: {
          object: {
            id: mockSubscriptionId,
            metadata: {
              supabase_user_id: mockUserId,
            },
          },
        },
      }

      mockStripe.webhooks.constructEvent.mockReturnValue(mockEvent)

      const mockUpdate = jest.fn(() => ({
        eq: jest.fn(() => Promise.resolve({ error: null })),
      }))

      mockSupabase.from.mockReturnValue({
        update: mockUpdate,
      })

      const request = new Request('http://localhost:3000/api/webhook', {
        method: 'POST',
        headers: { 'stripe-signature': 'sig_test' },
        body: JSON.stringify({}),
      })

      await POST(request)

      expect(mockUpdate).toHaveBeenCalledWith({ status: 'canceled' })
    })

    it('should downgrade user to free tier', async () => {
      const mockEvent = {
        type: 'customer.subscription.deleted',
        data: {
          object: {
            id: mockSubscriptionId,
            metadata: {
              supabase_user_id: mockUserId,
            },
          },
        },
      }

      mockStripe.webhooks.constructEvent.mockReturnValue(mockEvent)

      const mockUpdate = jest.fn(() => ({
        eq: jest.fn(() => Promise.resolve({ error: null })),
      }))

      mockSupabase.from.mockReturnValue({
        update: mockUpdate,
      })

      const request = new Request('http://localhost:3000/api/webhook', {
        method: 'POST',
        headers: { 'stripe-signature': 'sig_test' },
        body: JSON.stringify({}),
      })

      await POST(request)

      expect(mockUpdate).toHaveBeenCalledWith({ subscription_tier: 'free' })
    })
  })

  describe('invoice.payment_failed Event', () => {
    it('should update subscription status to past_due', async () => {
      const mockSubscriptionId = 'sub_123'

      const mockEvent = {
        type: 'invoice.payment_failed',
        data: {
          object: {
            subscription: mockSubscriptionId,
          },
        },
      }

      mockStripe.webhooks.constructEvent.mockReturnValue(mockEvent)

      const mockUpdate = jest.fn(() => ({
        eq: jest.fn(() => Promise.resolve({ error: null })),
      }))

      mockSupabase.from.mockReturnValue({
        update: mockUpdate,
      })

      const request = new Request('http://localhost:3000/api/webhook', {
        method: 'POST',
        headers: { 'stripe-signature': 'sig_test' },
        body: JSON.stringify({}),
      })

      await POST(request)

      expect(mockUpdate).toHaveBeenCalledWith({ status: 'past_due' })
    })
  })

  describe('Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      const mockEvent = {
        type: 'customer.subscription.deleted',
        data: {
          object: {
            id: 'sub_123',
            metadata: {
              supabase_user_id: 'user_123',
            },
          },
        },
      }

      mockStripe.webhooks.constructEvent.mockReturnValue(mockEvent)

      mockSupabase.from.mockReturnValue({
        update: jest.fn(() => ({
          eq: jest.fn(() => Promise.reject(new Error('Database error'))),
        })),
      })

      const request = new Request('http://localhost:3000/api/webhook', {
        method: 'POST',
        headers: { 'stripe-signature': 'sig_test' },
        body: JSON.stringify({}),
      })

      const response = await POST(request)

      expect(response.status).toBe(500)
    })

    it('should return 200 for unknown event types', async () => {
      const mockEvent = {
        type: 'unknown.event.type',
        data: {
          object: {},
        },
      }

      mockStripe.webhooks.constructEvent.mockReturnValue(mockEvent)

      const request = new Request('http://localhost:3000/api/webhook', {
        method: 'POST',
        headers: { 'stripe-signature': 'sig_test' },
        body: JSON.stringify({}),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.received).toBe(true)
    })
  })

  describe('Idempotency', () => {
    it('should handle duplicate webhook events', async () => {
      const mockUserId = 'user_123'
      const mockSubscriptionId = 'sub_123'

      const mockEvent = {
        type: 'customer.subscription.deleted',
        data: {
          object: {
            id: mockSubscriptionId,
            metadata: {
              supabase_user_id: mockUserId,
            },
          },
        },
      }

      mockStripe.webhooks.constructEvent.mockReturnValue(mockEvent)

      const mockUpdate = jest.fn(() => ({
        eq: jest.fn(() => Promise.resolve({ error: null })),
      }))

      mockSupabase.from.mockReturnValue({
        update: mockUpdate,
      })

      const request = new Request('http://localhost:3000/api/webhook', {
        method: 'POST',
        headers: { 'stripe-signature': 'sig_test' },
        body: JSON.stringify({}),
      })

      // First request
      const response1 = await POST(request)
      expect(response1.status).toBe(200)

      // Second request with same event
      const response2 = await POST(request)
      expect(response2.status).toBe(200)

      // Should have been called twice (not prevented, Stripe handles idempotency)
      expect(mockUpdate).toHaveBeenCalledTimes(2)
    })
  })
})
