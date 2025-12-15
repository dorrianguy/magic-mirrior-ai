/**
 * Capability Graph Service
 * Client-side API wrapper for the Capability Graph backend
 */

import { createClient } from '@/lib/supabase'
import {
  CapabilityGraph,
  CapabilityGraphAPIRequest,
  CapabilityGraphAPIResponse,
} from '../types/features'

export interface CreateGraphOptions {
  userId: string
  imageUrl?: string
  imageBase64?: string
  includeFormats?: ('arKit' | 'mediaPipe' | 'openCV')[]
}

export interface WebhookRegistration {
  userId: string
  webhookUrl: string
  secret: string
}

class CapabilityGraphService {
  private supabase = createClient()
  private apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

  /**
   * Create or update a capability graph for a user
   */
  async createGraph(options: CreateGraphOptions): Promise<CapabilityGraphAPIResponse> {
    const { userId, imageUrl, imageBase64, includeFormats = ['arKit', 'mediaPipe', 'openCV'] } = options

    if (!imageUrl && !imageBase64) {
      throw new Error('Either imageUrl or imageBase64 is required')
    }

    const response = await fetch(`${this.apiUrl}/api/capability-graph`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: userId,
        image_url: imageUrl,
        image_base64: imageBase64,
        include_formats: includeFormats,
      }),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || 'Failed to create capability graph')
    }

    const data = await response.json()

    // Store in Supabase for persistence
    await this.storeGraph(userId, data.graph)

    return data
  }

  /**
   * Get cached capability graph from Supabase
   */
  async getGraph(userId: string): Promise<CapabilityGraph | null> {
    const { data, error } = await (this.supabase as any)
      .from('capability_graphs')
      .select('*')
      .eq('user_id', userId)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    if (!data) return null

    return this.mapGraph(data)
  }

  /**
   * Store capability graph in Supabase
   */
  private async storeGraph(userId: string, graph: CapabilityGraph): Promise<void> {
    const { error } = await (this.supabase as any)
      .from('capability_graphs')
      .upsert({
        user_id: userId,
        face_geometry: graph.faceGeometry,
        flattering: graph.flattering,
        cautions: graph.cautions,
        export_formats: graph.exportFormats,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id',
      })

    if (error) throw error
  }

  /**
   * Register a webhook for graph updates
   */
  async registerWebhook(registration: WebhookRegistration): Promise<void> {
    const response = await fetch(`${this.apiUrl}/api/capability-graph/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: registration.userId,
        webhook_url: registration.webhookUrl,
        secret: registration.secret,
      }),
    })

    if (!response.ok) {
      throw new Error('Failed to register webhook')
    }
  }

  /**
   * Unregister a webhook
   */
  async unregisterWebhook(userId: string): Promise<void> {
    const response = await fetch(`${this.apiUrl}/api/capability-graph/webhook/${userId}`, {
      method: 'DELETE',
    })

    if (!response.ok && response.status !== 404) {
      throw new Error('Failed to unregister webhook')
    }
  }

  /**
   * Export graph data in a specific format
   */
  async exportGraph(
    userId: string,
    format: 'arKit' | 'mediaPipe' | 'openCV'
  ): Promise<object> {
    const graph = await this.getGraph(userId)

    if (!graph) {
      throw new Error('No capability graph found. Please create one first.')
    }

    if (!graph.exportFormats[format]) {
      throw new Error(`Export format '${format}' not available`)
    }

    return graph.exportFormats[format]
  }

  /**
   * Generate integration token for 3rd party apps
   */
  async getIntegrationToken(userId: string): Promise<string> {
    const { data: user } = await this.supabase.auth.getUser()
    if (!user?.user || user.user.id !== userId) {
      throw new Error('Unauthorized')
    }

    // Token generation happens on backend during graph creation
    // This is a simplified client-side token for demo
    const payload = `${userId}:${Date.now()}`
    const encoder = new TextEncoder()
    const data = encoder.encode(payload)
    const hashBuffer = await crypto.subtle.digest('SHA-256', data)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('')

    return `mm_token_${hashHex.slice(0, 32)}`
  }

  /**
   * Map database row to CapabilityGraph type
   */
  private mapGraph(data: any): CapabilityGraph {
    return {
      userId: data.user_id,
      faceGeometry: data.face_geometry,
      flattering: data.flattering,
      cautions: data.cautions || [],
      exportFormats: data.export_formats || {},
    }
  }
}

export const capabilityGraphService = new CapabilityGraphService()
export default capabilityGraphService
