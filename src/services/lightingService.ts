/**
 * Lighting Lens Service
 * Handles lighting simulation and preview generation
 */

import { createClient } from '@/lib/supabase'
import {
  LightingPreset,
  LightingConfig,
  LIGHTING_PRESETS
} from '../types/features'

export interface LightingSession {
  id: string
  userId: string
  cardId?: string
  currentPreset: LightingPreset
  customColorTemp?: number
  customIntensity: number
  comparisonPresets: LightingPreset[]
  previewUrls: Record<LightingPreset, string>
}

class LightingService {
  private supabase = createClient()

  /**
   * Get all available lighting presets
   */
  getPresets(): Record<LightingPreset, LightingConfig> {
    return LIGHTING_PRESETS
  }

  /**
   * Create a new lighting session for a transformation
   */
  async createSession(
    userId: string,
    cardId?: string,
    initialPreset: LightingPreset = 'daylight_outdoor'
  ): Promise<LightingSession> {
    const { data, error } = await this.supabase
      .from('lighting_sessions')
      .insert({
        user_id: userId,
        card_id: cardId,
        current_preset: initialPreset,
        custom_intensity: 100,
        comparison_presets: [],
        preview_urls: {}
      })
      .select()
      .single()

    if (error) throw error
    return this.mapSession(data)
  }

  /**
   * Get or create lighting session for a card
   */
  async getSession(userId: string, cardId: string): Promise<LightingSession | null> {
    const { data, error } = await this.supabase
      .from('lighting_sessions')
      .select('*')
      .eq('user_id', userId)
      .eq('card_id', cardId)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    if (!data) return null

    return this.mapSession(data)
  }

  /**
   * Update lighting preset
   */
  async setPreset(sessionId: string, preset: LightingPreset): Promise<void> {
    const { error } = await this.supabase
      .from('lighting_sessions')
      .update({ current_preset: preset, updated_at: new Date().toISOString() })
      .eq('id', sessionId)

    if (error) throw error
  }

  /**
   * Set custom color temperature
   */
  async setCustomColorTemp(sessionId: string, kelvin: number): Promise<void> {
    if (kelvin < 2700 || kelvin > 6500) {
      throw new Error('Color temperature must be between 2700K and 6500K')
    }

    const { error } = await this.supabase
      .from('lighting_sessions')
      .update({
        custom_color_temp: kelvin,
        updated_at: new Date().toISOString()
      })
      .eq('id', sessionId)

    if (error) throw error
  }

  /**
   * Set comparison presets for side-by-side view
   */
  async setComparisonPresets(
    sessionId: string,
    presets: LightingPreset[]
  ): Promise<void> {
    if (presets.length > 4) {
      throw new Error('Maximum 4 presets for comparison')
    }

    const { error } = await this.supabase
      .from('lighting_sessions')
      .update({
        comparison_presets: presets,
        updated_at: new Date().toISOString()
      })
      .eq('id', sessionId)

    if (error) throw error
  }

  /**
   * Generate lighting preview for a specific preset
   * This calls the backend API to apply lighting simulation
   */
  async generatePreview(
    sessionId: string,
    sourceImageUrl: string,
    preset: LightingPreset
  ): Promise<string> {
    const config = LIGHTING_PRESETS[preset]

    // Call backend API to generate lighting-adjusted image
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/lighting/preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_id: sessionId,
        source_image_url: sourceImageUrl,
        preset: preset,
        config: config
      })
    })

    if (!response.ok) {
      throw new Error('Failed to generate lighting preview')
    }

    const { preview_url } = await response.json()

    // Store preview URL
    const { data: session } = await this.supabase
      .from('lighting_sessions')
      .select('preview_urls')
      .eq('id', sessionId)
      .single()

    const updatedPreviews = {
      ...(session?.preview_urls || {}),
      [preset]: preview_url
    }

    await this.supabase
      .from('lighting_sessions')
      .update({ preview_urls: updatedPreviews })
      .eq('id', sessionId)

    return preview_url
  }

  /**
   * Generate previews for all comparison presets
   */
  async generateComparisonPreviews(
    sessionId: string,
    sourceImageUrl: string
  ): Promise<Record<LightingPreset, string>> {
    const { data: session } = await this.supabase
      .from('lighting_sessions')
      .select('comparison_presets')
      .eq('id', sessionId)
      .single()

    if (!session?.comparison_presets?.length) {
      throw new Error('No comparison presets selected')
    }

    const previews: Record<string, string> = {}

    // Generate all previews in parallel
    await Promise.all(
      session.comparison_presets.map(async (preset: LightingPreset) => {
        previews[preset] = await this.generatePreview(sessionId, sourceImageUrl, preset)
      })
    )

    return previews as Record<LightingPreset, string>
  }

  /**
   * Get CSS filter values for client-side preview (fast, approximate)
   */
  getQuickPreviewFilters(preset: LightingPreset): string {
    const config = LIGHTING_PRESETS[preset]
    const filters: string[] = []

    // Brightness based on intensity
    const brightness = config.intensity / 100
    filters.push(`brightness(${brightness})`)

    // Color temperature simulation
    if (config.colorTemperature < 4000) {
      // Warm (orange/yellow tint)
      const warmth = (4000 - config.colorTemperature) / 1300
      filters.push(`sepia(${warmth * 0.3})`)
      filters.push(`saturate(${1 + warmth * 0.2})`)
    } else if (config.colorTemperature > 5500) {
      // Cool (blue tint)
      const coolness = (config.colorTemperature - 5500) / 1000
      filters.push(`hue-rotate(${coolness * 10}deg)`)
      filters.push(`saturate(${1 - coolness * 0.1})`)
    }

    // Contrast based on shadows
    switch (config.shadows) {
      case 'harsh':
        filters.push('contrast(1.2)')
        break
      case 'soft':
        filters.push('contrast(0.95)')
        break
      case 'minimal':
        filters.push('contrast(0.9)')
        break
    }

    return filters.join(' ')
  }

  private mapSession(data: any): LightingSession {
    return {
      id: data.id,
      userId: data.user_id,
      cardId: data.card_id,
      currentPreset: data.current_preset,
      customColorTemp: data.custom_color_temp,
      customIntensity: data.custom_intensity,
      comparisonPresets: data.comparison_presets || [],
      previewUrls: data.preview_urls || {}
    }
  }
}

export const lightingService = new LightingService()
export default lightingService
