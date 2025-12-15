/**
 * Payment Checkout Integration Tests
 * Tests the complete checkout flow with Stripe
 */

import { POST } from '@/app/api/checkout/route'
import { createServerClient } from '@supabase/ssr'
import Stripe from 'stripe'

// Mock dependencies
jest.mock('@supabase/ssr')
jest.mock('stripe')
jest.mock('next/headers', () => ({
  cookies: jest.fn(),
}))

describe('POST /api/checkout - Integration Tests', () => {
  let mockSupabaseClient: any
  let mockStripeClient: any
  let mockCookieStore: any

  beforeEach(() => {
    jest.clearAllMocks()

    // Mock cookie store
    mockCookieStore = {
      getAll: jest.fn(() => []),
      set: jest.fn(),
    }

    require('next/headers').cookies.mockResolvedValue(mockCookieStore)

    // Mock Supabase client
    mockSupabaseClient = {
      auth: {
        getUser: jest.fn(),
      },
      from: jest.fn(() => ({
        select: jest.fn(() => ({
          eq: jest.fn(() => ({
            single: jest.fn(),
          })),
        })),
        update: jest.fn(() => ({
          eq: jest.fn(),
        })),
      })),
    }

    ;(createServerClient as jest.Mock).mockReturnValue(mockSupabaseClient)

    // Mock Stripe client
    mockStripeClient = {
      customers: {
        create: jest.fn(),
      },
      checkout: {
        sessions: {
          create: jest.fn(),
        },
      },
    }

    ;(Stripe as unknown as jest.Mock).mockImplementation(() => mockStripeClient)
  })

  describe('Authentication', () => {
    it('should return 401 if user is not authenticated', async () => {
      mockSupabaseClient.auth.getUser.mockResolvedValue({
        data: { user: null },
        error: null,
      })

      const request = new Request('http://localhost:3000/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          priceId: 'price_123',
          successUrl: 'http://localhost/success',
          cancelUrl: 'http://localhost/cancel',
        }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data.error).toBe('Unauthorized')
    })

    it('should return 401 if auth check fails', async () => {
      mockSupabaseClient.auth.getUser.mockResolvedValue({
        data: { user: null },
        error: { message: 'Invalid token' },
      })

      const request = new Request('http://localhost:3000/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          priceId: 'price_123',
          successUrl: 'http://localhost/success',
          cancelUrl: 'http://localhost/cancel',
        }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data.error).toBe('Unauthorized')
    })
  })

  describe('Request Validation', () => {
    beforeEach(() => {
      mockSupabaseClient.auth.getUser.mockResolvedValue({
        data: {
          user: { id: 'user_123', email: 'test@example.com' },
        },
        error: null,
      })
    })

    it('should validate required fields', async () => {
      const request = new Request('http://localhost:3000/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })

      const response = await POST(request)

      expect(response.status).toBeGreaterThanOrEqual(400)
    })

    it('should accept valid request body', async () => {
      // Mock profile lookup - existing customer
      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn(() => ({
          eq: jest.fn(() => ({
            single: jest.fn(() =>
              Promise.resolve({
                data: { stripe_customer_id: 'cus_existing123' },
                error: null,
              })
            ),
          })),
        })),
        update: jest.fn(() => ({ eq: jest.fn() })),
      })

      mockStripeClient.checkout.sessions.create.mockResolvedValue({
        id: 'cs_test_123',
        url: 'https://checkout.stripe.com/session/cs_test_123',
      })

      const request = new Request('http://localhost:3000/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          priceId: 'price_123',
          successUrl: 'http://localhost/success',
          cancelUrl: 'http://localhost/cancel',
        }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.url).toBe('https://checkout.stripe.com/session/cs_test_123')
    })
  })

  describe('Stripe Customer Creation', () => {
    beforeEach(() => {
      mockSupabaseClient.auth.getUser.mockResolvedValue({
        data: {
          user: { id: 'user_123', email: 'test@example.com' },
        },
        error: null,
      })
    })

    it('should create a new Stripe customer if none exists', async () => {
      // Mock profile lookup - no customer
      const mockFrom = jest.fn()
      mockSupabaseClient.from = mockFrom

      // First call - select (no customer)
      mockFrom.mockReturnValueOnce({
        select: jest.fn(() => ({
          eq: jest.fn(() => ({
            single: jest.fn(() =>
              Promise.resolve({
                data: { stripe_customer_id: null },
                error: null,
              })
            ),
          })),
        })),
      })

      // Second call - update (save customer ID)
      mockFrom.mockReturnValueOnce({
        update: jest.fn(() => ({
          eq: jest.fn(() => Promise.resolve({ error: null })),
        })),
      })

      mockStripeClient.customers.create.mockResolvedValue({
        id: 'cus_new123',
      })

      mockStripeClient.checkout.sessions.create.mockResolvedValue({
        id: 'cs_test_123',
        url: 'https://checkout.stripe.com/session/cs_test_123',
      })

      const request = new Request('http://localhost:3000/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          priceId: 'price_123',
          successUrl: 'http://localhost/success',
          cancelUrl: 'http://localhost/cancel',
        }),
      })

      await POST(request)

      expect(mockStripeClient.customers.create).toHaveBeenCalledWith({
        email: 'test@example.com',
        metadata: {
          supabase_user_id: 'user_123',
        },
      })
    })

    it('should save Stripe customer ID to user profile', async () => {
      const mockUpdate = jest.fn(() => ({
        eq: jest.fn(() => Promise.resolve({ error: null })),
      }))

      const mockFrom = jest.fn()
      mockSupabaseClient.from = mockFrom

      // First call - select (no customer)
      mockFrom.mockReturnValueOnce({
        select: jest.fn(() => ({
          eq: jest.fn(() => ({
            single: jest.fn(() =>
              Promise.resolve({
                data: { stripe_customer_id: null },
                error: null,
              })
            ),
          })),
        })),
      })

      // Second call - update
      mockFrom.mockReturnValueOnce({
        update: mockUpdate,
      })

      mockStripeClient.customers.create.mockResolvedValue({
        id: 'cus_new123',
      })

      mockStripeClient.checkout.sessions.create.mockResolvedValue({
        id: 'cs_test_123',
        url: 'https://checkout.stripe.com/session/cs_test_123',
      })

      const request = new Request('http://localhost:3000/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          priceId: 'price_123',
          successUrl: 'http://localhost/success',
          cancelUrl: 'http://localhost/cancel',
        }),
      })

      await POST(request)

      expect(mockUpdate).toHaveBeenCalledWith({
        stripe_customer_id: 'cus_new123',
      })
    })

    it('should reuse existing Stripe customer ID', async () => {
      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn(() => ({
          eq: jest.fn(() => ({
            single: jest.fn(() =>
              Promise.resolve({
                data: { stripe_customer_id: 'cus_existing123' },
                error: null,
              })
            ),
          })),
        })),
      })

      mockStripeClient.checkout.sessions.create.mockResolvedValue({
        id: 'cs_test_123',
        url: 'https://checkout.stripe.com/session/cs_test_123',
      })

      const request = new Request('http://localhost:3000/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          priceId: 'price_123',
          successUrl: 'http://localhost/success',
          cancelUrl: 'http://localhost/cancel',
        }),
      })

      await POST(request)

      expect(mockStripeClient.customers.create).not.toHaveBeenCalled()
    })
  })

  describe('Checkout Session Creation', () => {
    beforeEach(() => {
      mockSupabaseClient.auth.getUser.mockResolvedValue({
        data: {
          user: { id: 'user_123', email: 'test@example.com' },
        },
        error: null,
      })

      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn(() => ({
          eq: jest.fn(() => ({
            single: jest.fn(() =>
              Promise.resolve({
                data: { stripe_customer_id: 'cus_123' },
                error: null,
              })
            ),
          })),
        })),
      })
    })

    it('should create Stripe checkout session with correct parameters', async () => {
      mockStripeClient.checkout.sessions.create.mockResolvedValue({
        id: 'cs_test_123',
        url: 'https://checkout.stripe.com/session/cs_test_123',
      })

      const request = new Request('http://localhost:3000/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          priceId: 'price_pro_monthly',
          successUrl: 'http://localhost/success',
          cancelUrl: 'http://localhost/cancel',
        }),
      })

      await POST(request)

      expect(mockStripeClient.checkout.sessions.create).toHaveBeenCalledWith({
        customer: 'cus_123',
        mode: 'subscription',
        payment_method_types: ['card'],
        line_items: [
          {
            price: 'price_pro_monthly',
            quantity: 1,
          },
        ],
        success_url: 'http://localhost/success',
        cancel_url: 'http://localhost/cancel',
        subscription_data: {
          metadata: {
            supabase_user_id: 'user_123',
          },
        },
      })
    })

    it('should return checkout session URL', async () => {
      mockStripeClient.checkout.sessions.create.mockResolvedValue({
        id: 'cs_test_123',
        url: 'https://checkout.stripe.com/session/cs_test_123',
      })

      const request = new Request('http://localhost:3000/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          priceId: 'price_123',
          successUrl: 'http://localhost/success',
          cancelUrl: 'http://localhost/cancel',
        }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(data.url).toBe('https://checkout.stripe.com/session/cs_test_123')
    })

    it('should handle different price IDs for different tiers', async () => {
      mockStripeClient.checkout.sessions.create.mockResolvedValue({
        id: 'cs_test_123',
        url: 'https://checkout.stripe.com/session/cs_test_123',
      })

      const priceIds = ['price_basic', 'price_pro', 'price_clinic']

      for (const priceId of priceIds) {
        const request = new Request('http://localhost:3000/api/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            priceId,
            successUrl: 'http://localhost/success',
            cancelUrl: 'http://localhost/cancel',
          }),
        })

        await POST(request)

        expect(mockStripeClient.checkout.sessions.create).toHaveBeenCalledWith(
          expect.objectContaining({
            line_items: [
              {
                price: priceId,
                quantity: 1,
              },
            ],
          })
        )

        jest.clearAllMocks()
      }
    })
  })

  describe('Error Handling', () => {
    beforeEach(() => {
      mockSupabaseClient.auth.getUser.mockResolvedValue({
        data: {
          user: { id: 'user_123', email: 'test@example.com' },
        },
        error: null,
      })
    })

    it('should handle Stripe API errors', async () => {
      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn(() => ({
          eq: jest.fn(() => ({
            single: jest.fn(() =>
              Promise.resolve({
                data: { stripe_customer_id: 'cus_123' },
                error: null,
              })
            ),
          })),
        })),
      })

      mockStripeClient.checkout.sessions.create.mockRejectedValue(
        new Error('Stripe API error')
      )

      const request = new Request('http://localhost:3000/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          priceId: 'price_123',
          successUrl: 'http://localhost/success',
          cancelUrl: 'http://localhost/cancel',
        }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBeTruthy()
    })

    it('should handle database errors', async () => {
      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn(() => ({
          eq: jest.fn(() => ({
            single: jest.fn(() =>
              Promise.resolve({
                data: null,
                error: { message: 'Database error' },
              })
            ),
          })),
        })),
      })

      const request = new Request('http://localhost:3000/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          priceId: 'price_123',
          successUrl: 'http://localhost/success',
          cancelUrl: 'http://localhost/cancel',
        }),
      })

      const response = await POST(request)

      expect(response.status).toBe(500)
    })

    it('should handle malformed JSON in request body', async () => {
      const request = new Request('http://localhost:3000/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: 'invalid json{',
      })

      const response = await POST(request)

      expect(response.status).toBe(500)
    })
  })

  describe('Security', () => {
    it('should include user ID in subscription metadata', async () => {
      mockSupabaseClient.auth.getUser.mockResolvedValue({
        data: {
          user: { id: 'user_456', email: 'test@example.com' },
        },
        error: null,
      })

      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn(() => ({
          eq: jest.fn(() => ({
            single: jest.fn(() =>
              Promise.resolve({
                data: { stripe_customer_id: 'cus_123' },
                error: null,
              })
            ),
          })),
        })),
      })

      mockStripeClient.checkout.sessions.create.mockResolvedValue({
        id: 'cs_test_123',
        url: 'https://checkout.stripe.com/session/cs_test_123',
      })

      const request = new Request('http://localhost:3000/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          priceId: 'price_123',
          successUrl: 'http://localhost/success',
          cancelUrl: 'http://localhost/cancel',
        }),
      })

      await POST(request)

      expect(mockStripeClient.checkout.sessions.create).toHaveBeenCalledWith(
        expect.objectContaining({
          subscription_data: {
            metadata: {
              supabase_user_id: 'user_456',
            },
          },
        })
      )
    })

    it('should not expose sensitive data in error messages', async () => {
      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn(() => ({
          eq: jest.fn(() => ({
            single: jest.fn(() =>
              Promise.resolve({
                data: { stripe_customer_id: 'cus_123' },
                error: null,
              })
            ),
          })),
        })),
      })

      mockStripeClient.checkout.sessions.create.mockRejectedValue(
        new Error('Internal Stripe error with sensitive data: sk_live_xxxxx')
      )

      const request = new Request('http://localhost:3000/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          priceId: 'price_123',
          successUrl: 'http://localhost/success',
          cancelUrl: 'http://localhost/cancel',
        }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(data.error).not.toContain('sk_live')
    })
  })
})
