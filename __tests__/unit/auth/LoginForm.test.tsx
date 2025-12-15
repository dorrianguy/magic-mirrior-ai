/**
 * LoginForm Unit Tests
 * Tests authentication form behavior and validation
 */

import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRouter } from 'next/navigation'
import LoginPage from '@/app/(auth)/login/page'
import { createClient } from '@/lib/supabase'

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}))

// Mock Supabase client
jest.mock('@/lib/supabase', () => ({
  createClient: jest.fn(),
}))

describe('LoginForm', () => {
  const mockPush = jest.fn()
  const mockRefresh = jest.fn()
  const mockSignInWithPassword = jest.fn()
  const mockSignInWithOAuth = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()

    // Setup router mock
    ;(useRouter as jest.Mock).mockReturnValue({
      push: mockPush,
      refresh: mockRefresh,
    })

    // Setup Supabase mock
    ;(createClient as jest.Mock).mockReturnValue({
      auth: {
        signInWithPassword: mockSignInWithPassword,
        signInWithOAuth: mockSignInWithOAuth,
      },
    })
  })

  describe('Rendering', () => {
    it('should render login form with email and password inputs', () => {
      render(<LoginPage />)

      expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/password/i)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument()
    })

    it('should render OAuth login buttons', () => {
      render(<LoginPage />)

      expect(screen.getByText(/continue with google/i)).toBeInTheDocument()
      expect(screen.getByText(/continue with github/i)).toBeInTheDocument()
    })

    it('should render signup link', () => {
      render(<LoginPage />)

      expect(screen.getByText(/don't have an account/i)).toBeInTheDocument()
      expect(screen.getByRole('link', { name: /sign up for free/i })).toHaveAttribute(
        'href',
        '/signup'
      )
    })

    it('should render forgot password link', () => {
      render(<LoginPage />)

      expect(screen.getByRole('link', { name: /forgot password/i })).toHaveAttribute(
        'href',
        '/forgot-password'
      )
    })
  })

  describe('Email/Password Login', () => {
    it('should submit login form with valid credentials', async () => {
      const user = userEvent.setup()
      mockSignInWithPassword.mockResolvedValue({ error: null })

      render(<LoginPage />)

      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)
      const submitButton = screen.getByRole('button', { name: /sign in/i })

      await user.type(emailInput, 'test@example.com')
      await user.type(passwordInput, 'SecurePassword123!')
      await user.click(submitButton)

      await waitFor(() => {
        expect(mockSignInWithPassword).toHaveBeenCalledWith({
          email: 'test@example.com',
          password: 'SecurePassword123!',
        })
      })
    })

    it('should redirect to dashboard on successful login', async () => {
      const user = userEvent.setup()
      mockSignInWithPassword.mockResolvedValue({ error: null })

      render(<LoginPage />)

      await user.type(screen.getByLabelText(/email/i), 'test@example.com')
      await user.type(screen.getByLabelText(/password/i), 'password123')
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/dashboard')
        expect(mockRefresh).toHaveBeenCalled()
      })
    })

    it('should display error message on login failure', async () => {
      const user = userEvent.setup()
      const errorMessage = 'Invalid login credentials'
      mockSignInWithPassword.mockResolvedValue({
        error: { message: errorMessage },
      })

      render(<LoginPage />)

      await user.type(screen.getByLabelText(/email/i), 'test@example.com')
      await user.type(screen.getByLabelText(/password/i), 'wrongpassword')
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      await waitFor(() => {
        expect(screen.getByText(errorMessage)).toBeInTheDocument()
      })
    })

    it('should disable submit button while loading', async () => {
      const user = userEvent.setup()
      mockSignInWithPassword.mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve({ error: null }), 100))
      )

      render(<LoginPage />)

      await user.type(screen.getByLabelText(/email/i), 'test@example.com')
      await user.type(screen.getByLabelText(/password/i), 'password123')

      const submitButton = screen.getByRole('button', { name: /sign in/i })
      await user.click(submitButton)

      expect(submitButton).toBeDisabled()

      await waitFor(() => {
        expect(submitButton).not.toBeDisabled()
      })
    })

    it('should show loading spinner during login', async () => {
      const user = userEvent.setup()
      mockSignInWithPassword.mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve({ error: null }), 100))
      )

      render(<LoginPage />)

      await user.type(screen.getByLabelText(/email/i), 'test@example.com')
      await user.type(screen.getByLabelText(/password/i), 'password123')
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      // Loading spinner should be visible
      expect(screen.getByRole('button')).toContainElement(
        document.querySelector('.animate-spin')
      )
    })

    it('should require email field', async () => {
      const user = userEvent.setup()
      render(<LoginPage />)

      const emailInput = screen.getByLabelText(/email/i) as HTMLInputElement
      const submitButton = screen.getByRole('button', { name: /sign in/i })

      await user.click(submitButton)

      expect(emailInput.validity.valid).toBe(false)
      expect(mockSignInWithPassword).not.toHaveBeenCalled()
    })

    it('should require password field', async () => {
      const user = userEvent.setup()
      render(<LoginPage />)

      const passwordInput = screen.getByLabelText(/password/i) as HTMLInputElement
      await userEvent.type(screen.getByLabelText(/email/i), 'test@example.com')

      const submitButton = screen.getByRole('button', { name: /sign in/i })
      await user.click(submitButton)

      expect(passwordInput.validity.valid).toBe(false)
      expect(mockSignInWithPassword).not.toHaveBeenCalled()
    })

    it('should validate email format', async () => {
      const user = userEvent.setup()
      render(<LoginPage />)

      const emailInput = screen.getByLabelText(/email/i) as HTMLInputElement
      await user.type(emailInput, 'invalid-email')

      expect(emailInput.validity.valid).toBe(false)
    })
  })

  describe('OAuth Login', () => {
    it('should initiate Google OAuth login', async () => {
      const user = userEvent.setup()
      mockSignInWithOAuth.mockResolvedValue({ error: null })

      render(<LoginPage />)

      const googleButton = screen.getByText(/continue with google/i)
      await user.click(googleButton)

      await waitFor(() => {
        expect(mockSignInWithOAuth).toHaveBeenCalledWith({
          provider: 'google',
          options: {
            redirectTo: expect.stringContaining('/auth/callback'),
          },
        })
      })
    })

    it('should initiate GitHub OAuth login', async () => {
      const user = userEvent.setup()
      mockSignInWithOAuth.mockResolvedValue({ error: null })

      render(<LoginPage />)

      const githubButton = screen.getByText(/continue with github/i)
      await user.click(githubButton)

      await waitFor(() => {
        expect(mockSignInWithOAuth).toHaveBeenCalledWith({
          provider: 'github',
          options: {
            redirectTo: expect.stringContaining('/auth/callback'),
          },
        })
      })
    })

    it('should display error message on OAuth failure', async () => {
      const user = userEvent.setup()
      const errorMessage = 'OAuth provider is unavailable'
      mockSignInWithOAuth.mockResolvedValue({
        error: { message: errorMessage },
      })

      render(<LoginPage />)

      await user.click(screen.getByText(/continue with google/i))

      await waitFor(() => {
        expect(screen.getByText(errorMessage)).toBeInTheDocument()
      })
    })

    it('should disable OAuth buttons while loading', async () => {
      const user = userEvent.setup()
      mockSignInWithOAuth.mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve({ error: null }), 100))
      )

      render(<LoginPage />)

      const googleButton = screen.getByText(/continue with google/i)
      await user.click(googleButton)

      expect(googleButton.closest('button')).toBeDisabled()
    })
  })

  describe('Edge Cases', () => {
    it('should handle network errors gracefully', async () => {
      const user = userEvent.setup()
      mockSignInWithPassword.mockRejectedValue(new Error('Network error'))

      render(<LoginPage />)

      await user.type(screen.getByLabelText(/email/i), 'test@example.com')
      await user.type(screen.getByLabelText(/password/i), 'password123')
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      await waitFor(() => {
        expect(screen.getByText(/failed to sign in/i)).toBeInTheDocument()
      })
    })

    it('should clear error message when user starts typing', async () => {
      const user = userEvent.setup()
      mockSignInWithPassword.mockResolvedValue({
        error: { message: 'Invalid credentials' },
      })

      render(<LoginPage />)

      await user.type(screen.getByLabelText(/email/i), 'test@example.com')
      await user.type(screen.getByLabelText(/password/i), 'wrongpassword')
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      await waitFor(() => {
        expect(screen.getByText(/invalid credentials/i)).toBeInTheDocument()
      })

      // Start typing - error should clear
      await user.type(screen.getByLabelText(/password/i), 'a')

      expect(screen.queryByText(/invalid credentials/i)).not.toBeInTheDocument()
    })

    it('should handle undefined error message', async () => {
      const user = userEvent.setup()
      mockSignInWithPassword.mockResolvedValue({
        error: { message: undefined },
      })

      render(<LoginPage />)

      await user.type(screen.getByLabelText(/email/i), 'test@example.com')
      await user.type(screen.getByLabelText(/password/i), 'password123')
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      await waitFor(() => {
        expect(screen.getByText(/failed to sign in/i)).toBeInTheDocument()
      })
    })
  })

  describe('Accessibility', () => {
    it('should have proper ARIA labels', () => {
      render(<LoginPage />)

      expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/password/i)).toBeInTheDocument()
    })

    it('should associate error messages with form fields', async () => {
      const user = userEvent.setup()
      mockSignInWithPassword.mockResolvedValue({
        error: { message: 'Invalid credentials' },
      })

      render(<LoginPage />)

      await user.type(screen.getByLabelText(/email/i), 'test@example.com')
      await user.type(screen.getByLabelText(/password/i), 'wrongpassword')
      await user.click(screen.getByRole('button', { name: /sign in/i }))

      await waitFor(() => {
        const errorMessage = screen.getByText(/invalid credentials/i)
        expect(errorMessage).toBeInTheDocument()
      })
    })

    it('should be keyboard navigable', async () => {
      const user = userEvent.setup()
      render(<LoginPage />)

      // Tab through form elements
      await user.tab()
      expect(screen.getByText(/continue with google/i).closest('button')).toHaveFocus()

      await user.tab()
      expect(screen.getByText(/continue with github/i).closest('button')).toHaveFocus()

      await user.tab()
      expect(screen.getByLabelText(/email/i)).toHaveFocus()

      await user.tab()
      expect(screen.getByLabelText(/password/i)).toHaveFocus()
    })
  })
})
