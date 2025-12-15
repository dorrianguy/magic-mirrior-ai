// Magic Mirror AI - Agent Orchestrator
// =====================================
// Multi-agent collaboration system inspired by Agent Forge

import { supabase } from '../lib/supabase';

// ==========================================
// TYPES
// ==========================================

export type AgentType =
  | 'mirror_guide'
  | 'body_sculptor'
  | 'aesthetic_advisor'
  | 'tattoo_specialist'
  | 'wellness_guardian'
  | 'measurement_analyst'
  | 'style_consultant'
  | 'consultation_preparer'
  | 'voice_assistant';

export interface MirrorAgent {
  id: string;
  name: string;
  type: AgentType;
  description: string;
  status: 'ready' | 'active' | 'busy' | 'paused' | 'learning';
  config: AgentConfig;
  capabilities: string[];
  satisfaction_score: number;
}

export interface AgentConfig {
  model: string;
  temperature: number;
  max_tokens?: number;
  system_prompt: string;
  specializations?: string[];
  handoff_triggers?: string[];
  safety_rails?: boolean;
  wake_words?: string[];
}

export interface AgentSession {
  id: string;
  user_id: string;
  active_agent_id: string;
  session_state: 'active' | 'paused' | 'completed' | 'escalated';
  context: SessionContext;
  agents_involved: string[];
  handoff_history: HandoffRecord[];
  voice_enabled: boolean;
  messages_count: number;
}

export interface SessionContext {
  current_transformation: TransformationContext | null;
  user_goals: string[];
  conversation_summary: string;
  detected_concerns: string[];
  measurements: Record<string, number> | null;
}

export interface TransformationContext {
  type: string;
  params: Record<string, unknown>;
  intensity: number;
  region?: string;
}

export interface HandoffRecord {
  handoff_id: string;
  from: string;
  to: string;
  reason: string;
  at: string;
}

export interface AgentMessage {
  id: string;
  session_id: string;
  role: 'user' | 'agent' | 'system' | 'handoff';
  agent_id?: string;
  content: string;
  attachments?: Attachment[];
  action_taken?: TransformationAction;
  was_voice_input?: boolean;
}

export interface Attachment {
  type: 'image' | 'transformation_preview' | 'measurement';
  url?: string;
  data?: Record<string, unknown>;
}

export interface TransformationAction {
  type: string;
  params: Record<string, unknown>;
  applied: boolean;
}

// ==========================================
// AGENT ORCHESTRATOR CLASS
// ==========================================

class AgentOrchestrator {
  private currentSession: AgentSession | null = null;
  private agents: Map<string, MirrorAgent> = new Map();
  private messageHandlers: Map<string, (message: AgentMessage) => void> = new Map();

  // ==========================================
  // INITIALIZATION
  // ==========================================

  async initialize(): Promise<void> {
    await this.loadAgents();
  }

  private async loadAgents(): Promise<void> {
    const { data, error } = await (supabase as any)
      .from('mirror_agents')
      .select('*')
      .eq('is_system_agent', true);

    if (error) {
      console.error('Failed to load agents:', error);
      return;
    }

    data?.forEach((agent: any) => {
      this.agents.set(agent.id, agent as MirrorAgent);
    });

    console.log(`Loaded ${this.agents.size} system agents`);
  }

  // ==========================================
  // SESSION MANAGEMENT
  // ==========================================

  async startSession(userId: string, initialAgentType: AgentType = 'mirror_guide'): Promise<AgentSession> {
    // Call the database function to create session
    const { data, error } = await (supabase as any)
      .rpc('create_agent_session', {
        p_user_id: userId,
        p_agent_type: initialAgentType
      });

    if (error) {
      throw new Error(`Failed to create session: ${error.message}`);
    }

    // Fetch the created session
    const { data: session, error: fetchError } = await (supabase as any)
      .from('agent_sessions')
      .select('*')
      .eq('id', data)
      .single();

    if (fetchError || !session) {
      throw new Error('Failed to fetch created session');
    }

    this.currentSession = session as AgentSession;
    return this.currentSession;
  }

  async endSession(): Promise<void> {
    if (!this.currentSession) return;

    await (supabase as any)
      .from('agent_sessions')
      .update({
        session_state: 'completed',
        ended_at: new Date().toISOString()
      })
      .eq('id', this.currentSession.id);

    this.currentSession = null;
  }

  getSession(): AgentSession | null {
    return this.currentSession;
  }

  // ==========================================
  // MESSAGING
  // ==========================================

  async sendMessage(
    content: string,
    options: {
      isVoice?: boolean;
      attachments?: Attachment[];
    } = {}
  ): Promise<AgentMessage> {
    if (!this.currentSession) {
      throw new Error('No active session');
    }

    // Save user message
    const { data: userMessage, error: userError } = await (supabase as any)
      .from('agent_messages')
      .insert({
        session_id: this.currentSession.id,
        user_id: this.currentSession.user_id,
        role: 'user',
        content,
        was_voice_input: options.isVoice || false,
        attachments: options.attachments || []
      })
      .select()
      .single();

    if (userError) {
      throw new Error(`Failed to save message: ${userError.message}`);
    }

    // Analyze intent and route to appropriate agent
    const intent = await this.analyzeIntent(content);

    // Check if handoff is needed
    if (intent.shouldHandoff && intent.targetAgentType) {
      await this.initiateHandoff(intent.targetAgentType, intent.handoffReason || 'User request');
    }

    // Check wellness concerns
    if (intent.wellnessConcern) {
      await this.checkWellness(content, intent);
    }

    // Generate agent response
    const response = await this.generateResponse(content, intent);

    // Save agent response
    const { data: agentMessage, error: agentError } = await (supabase as any)
      .from('agent_messages')
      .insert({
        session_id: this.currentSession.id,
        user_id: this.currentSession.user_id,
        role: 'agent',
        agent_id: this.currentSession.active_agent_id,
        content: response.content,
        action_taken: response.action
      })
      .select()
      .single();

    if (agentError) {
      throw new Error(`Failed to save agent response: ${agentError.message}`);
    }

    // Update session context
    await this.updateSessionContext(intent, response);

    // Notify handlers
    this.messageHandlers.forEach(handler => handler(agentMessage as AgentMessage));

    return agentMessage as AgentMessage;
  }

  onMessage(id: string, handler: (message: AgentMessage) => void): void {
    this.messageHandlers.set(id, handler);
  }

  offMessage(id: string): void {
    this.messageHandlers.delete(id);
  }

  // ==========================================
  // INTENT ANALYSIS
  // ==========================================

  private async analyzeIntent(content: string): Promise<IntentAnalysis> {
    const lowerContent = content.toLowerCase();

    // Transformation intents
    const transformationPatterns: Record<string, { type: string; agentType: AgentType }> = {
      'weight|pounds|lighter|heavier|lose|gain|fat|slim': { type: 'weight_change', agentType: 'body_sculptor' },
      'muscle|muscular|toned|buff|arms|legs|abs|chest': { type: 'muscle_enhancement', agentType: 'body_sculptor' },
      'breast|cup|bust|chest|augment|reduction': { type: 'breast_augmentation', agentType: 'aesthetic_advisor' },
      'butt|glute|bbl|booty|rear': { type: 'glute_enhancement', agentType: 'aesthetic_advisor' },
      'tattoo|ink|remove|removal': { type: 'tattoo_removal', agentType: 'tattoo_specialist' },
      'lipo|liposuction|contour|sculpt': { type: 'liposuction', agentType: 'body_sculptor' },
      'measure|measurement|height|width|track': { type: 'measurement', agentType: 'measurement_analyst' },
      'style|inspiration|look like|celebrity': { type: 'inspiration', agentType: 'style_consultant' },
      'consult|doctor|surgeon|clinic|pdf|export': { type: 'consultation', agentType: 'consultation_preparer' },
    };

    let detectedIntent: IntentAnalysis = {
      primaryIntent: 'conversation',
      transformationType: null,
      shouldHandoff: false,
      targetAgentType: null,
      handoffReason: null,
      wellnessConcern: false,
      extractedParams: {}
    };

    // Check for transformation intents
    for (const [pattern, info] of Object.entries(transformationPatterns)) {
      if (new RegExp(pattern).test(lowerContent)) {
        detectedIntent.primaryIntent = 'transformation';
        detectedIntent.transformationType = info.type;

        // Check if current agent can handle this
        const currentAgent = this.agents.get(this.currentSession?.active_agent_id || '');
        if (currentAgent?.type !== info.agentType && currentAgent?.type === 'mirror_guide') {
          detectedIntent.shouldHandoff = true;
          detectedIntent.targetAgentType = info.agentType;
          detectedIntent.handoffReason = `User requested ${info.type}`;
        }
        break;
      }
    }

    // Extract numeric params
    const numberMatch = content.match(/(\d+)\s*(pounds?|lbs?|%|percent)/i);
    if (numberMatch) {
      detectedIntent.extractedParams.amount = parseInt(numberMatch[1]);
      detectedIntent.extractedParams.unit = numberMatch[2];
    }

    // Check for wellness concerns
    const wellnessPatterns = [
      'hate my body', 'ugly', 'disgusting', 'never good enough',
      'obsessed', 'can\'t stop', 'every day', 'all the time'
    ];
    if (wellnessPatterns.some(p => lowerContent.includes(p))) {
      detectedIntent.wellnessConcern = true;
    }

    return detectedIntent;
  }

  // ==========================================
  // HANDOFF MANAGEMENT
  // ==========================================

  async initiateHandoff(targetAgentType: AgentType, reason: string): Promise<void> {
    if (!this.currentSession) return;

    const { data, error } = await (supabase as any).rpc('initiate_handoff', {
      p_session_id: this.currentSession.id,
      p_from_agent_id: this.currentSession.active_agent_id,
      p_to_agent_type: targetAgentType,
      p_reason: reason,
      p_context: this.currentSession.context
    });

    if (error) {
      console.error('Handoff failed:', error);
      return;
    }

    // Refresh session
    const { data: session } = await (supabase as any)
      .from('agent_sessions')
      .select('*')
      .eq('id', this.currentSession.id)
      .single();

    if (session) {
      this.currentSession = session as AgentSession;
    }

    // Log handoff message
    await (supabase as any).from('agent_messages').insert({
      session_id: this.currentSession.id,
      user_id: this.currentSession.user_id,
      role: 'handoff',
      content: `Connecting you with our ${targetAgentType.replace('_', ' ')} for specialized assistance...`,
      handoff_from_agent: this.currentSession.active_agent_id,
      handoff_reason: reason
    });
  }

  // ==========================================
  // WELLNESS MONITORING
  // ==========================================

  private async checkWellness(content: string, intent: IntentAnalysis): Promise<void> {
    if (!this.currentSession || !intent.wellnessConcern) return;

    // Record learning
    await (supabase as any).rpc('record_learning', {
      p_agent_id: this.currentSession.active_agent_id,
      p_interaction_type: 'safety_intervention',
      p_outcome: 'neutral',
      p_context: { user_message: content, detected_concern: true }
    });

    // Handoff to wellness guardian
    await this.initiateHandoff('wellness_guardian', 'Detected potential wellness concern');
  }

  // ==========================================
  // RESPONSE GENERATION
  // ==========================================

  private async generateResponse(
    userMessage: string,
    intent: IntentAnalysis
  ): Promise<{ content: string; action?: TransformationAction }> {
    const currentAgent = this.agents.get(this.currentSession?.active_agent_id || '');

    if (!currentAgent) {
      return { content: "I'm having trouble connecting. Please try again." };
    }

    // Build prompt with context
    const systemPrompt = currentAgent.config.system_prompt;
    const contextSummary = this.currentSession?.context.conversation_summary || '';

    // In production, this would call Gemini API
    // For now, return contextual responses based on agent type
    const responses = this.getAgentResponse(currentAgent.type, intent, userMessage);

    return responses;
  }

  private getAgentResponse(
    agentType: AgentType,
    intent: IntentAnalysis,
    userMessage: string
  ): { content: string; action?: TransformationAction } {
    // Agent-specific response logic
    switch (agentType) {
      case 'mirror_guide':
        if (intent.shouldHandoff) {
          return {
            content: `I understand you want to explore ${intent.transformationType}. Let me connect you with our specialist who can help you visualize exactly what you're looking for.`
          };
        }
        return {
          content: "Welcome to Magic Mirror AI! I'm your guide to exploring body transformation visualizations. What would you like to see? You can try things like 'show me 20 pounds lighter' or 'what would I look like with more muscle?'"
        };

      case 'body_sculptor':
        if (intent.transformationType === 'weight_change') {
          const amount = intent.extractedParams.amount || 20;
          return {
            content: `I can show you what ${amount} pounds ${userMessage.includes('lighter') ? 'lighter' : 'heavier'} might look like. Remember, this is a visualization to help you set goals - actual results vary based on many factors. Ready to see the preview?`,
            action: {
              type: 'weight_change',
              params: { amount, direction: userMessage.includes('lighter') ? 'loss' : 'gain' },
              applied: false
            }
          };
        }
        return {
          content: "I specialize in body sculpting visualizations - weight changes, muscle enhancement, and contouring. What transformation would you like to explore?"
        };

      case 'aesthetic_advisor':
        return {
          content: "I can help you visualize aesthetic enhancements. Would you like to explore breast augmentation, glute enhancement, or other options? I'll show you realistic previews based on your body type."
        };

      case 'tattoo_specialist':
        return {
          content: "I can help you visualize tattoo removal or new tattoo placement. For removal, I'll show realistic fading progression. For new tattoos, we can test placement and size. What would you like to explore?"
        };

      case 'wellness_guardian':
        return {
          content: "I noticed you might be feeling some pressure about your appearance. That's completely normal, but I want to make sure you're approaching this from a healthy place. Magic Mirror is about exploring possibilities, not achieving perfection. Would you like to talk about your goals, or would you prefer some resources about body positivity?"
        };

      case 'measurement_analyst':
        return {
          content: "I can help you track and understand your body measurements over time. Would you like to record new measurements, see your progress, or set a goal measurement?"
        };

      case 'style_consultant':
        return {
          content: "I can help you find inspiration and style direction! We can analyze your body type, explore different looks, or match proportions from fitness or style inspiration photos. What interests you?"
        };

      case 'consultation_preparer':
        return {
          content: "I can help you prepare a professional consultation package for a medical provider. This includes your before/after visualizations, measurements, goals, and all appropriate disclaimers. Would you like to create a PDF or shareable link?"
        };

      case 'voice_assistant':
        return {
          content: "Voice command received. Processing your request..."
        };

      default:
        return {
          content: "How can I help you today?"
        };
    }
  }

  // ==========================================
  // CONTEXT MANAGEMENT
  // ==========================================

  private async updateSessionContext(
    intent: IntentAnalysis,
    response: { content: string; action?: TransformationAction }
  ): Promise<void> {
    if (!this.currentSession) return;

    const updates: Partial<SessionContext> = {};

    if (response.action) {
      updates.current_transformation = {
        type: response.action.type,
        params: response.action.params,
        intensity: 50
      };
    }

    if (intent.transformationType) {
      const goals = this.currentSession.context.user_goals || [];
      if (!goals.includes(intent.transformationType)) {
        updates.user_goals = [...goals, intent.transformationType];
      }
    }

    await (supabase as any)
      .from('agent_sessions')
      .update({
        context: { ...this.currentSession.context, ...updates },
        messages_count: (this.currentSession.messages_count || 0) + 2,
        last_interaction_at: new Date().toISOString()
      })
      .eq('id', this.currentSession.id);
  }

  // ==========================================
  // LEARNING & FEEDBACK
  // ==========================================

  async recordFeedback(messageId: string, rating: number, feedback?: string): Promise<void> {
    await (supabase as any)
      .from('agent_messages')
      .update({ user_rating: rating, user_feedback: feedback })
      .eq('id', messageId);

    // Record learning outcome
    if (this.currentSession) {
      await (supabase as any).rpc('record_learning', {
        p_agent_id: this.currentSession.active_agent_id,
        p_interaction_type: rating >= 4 ? 'user_satisfaction' : 'user_dissatisfaction',
        p_outcome: rating >= 4 ? 'positive' : 'negative',
        p_outcome_score: rating / 5
      });
    }
  }

  // ==========================================
  // UTILITY
  // ==========================================

  getAvailableAgents(): MirrorAgent[] {
    return Array.from(this.agents.values());
  }

  getCurrentAgent(): MirrorAgent | null {
    if (!this.currentSession) return null;
    return this.agents.get(this.currentSession.active_agent_id) || null;
  }
}

// ==========================================
// INTENT ANALYSIS TYPE
// ==========================================

interface IntentAnalysis {
  primaryIntent: 'transformation' | 'conversation' | 'question' | 'feedback';
  transformationType: string | null;
  shouldHandoff: boolean;
  targetAgentType: AgentType | null;
  handoffReason: string | null;
  wellnessConcern: boolean;
  extractedParams: Record<string, unknown>;
}

// ==========================================
// SINGLETON EXPORT
// ==========================================

export const agentOrchestrator = new AgentOrchestrator();

export default agentOrchestrator;
