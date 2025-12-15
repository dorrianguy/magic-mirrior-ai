'use client'

/**
 * Private Reaction Room Component
 * Send transformations to trusted contacts for AI-mediated feedback
 */

'use client'

import { useState, useEffect } from 'react'
import {
  Users,
  Send,
  Heart,
  ThumbsUp,
  Sparkles,
  AlertCircle,
  Clock,
  CheckCircle,
  Copy,
  ExternalLink,
  Shield,
  MessageSquare,
  X,
  Plus,
  Smile,
  Meh,
  Frown,
  UserPlus,
  Eye,
  EyeOff,
} from 'lucide-react'
import {
  TrustedContact,
  ReactionRequest,
} from '../types/features'

interface PrivateReactionRoomProps {
  userId: string
  transformationId: string
  imageUrls: string[]
  onClose?: () => void
}

// Demo contacts
const DEMO_CONTACTS: TrustedContact[] = [
  {
    id: '1',
    name: 'Sarah (Best Friend)',
    relationship: 'friend',
    inviteCode: 'SARAH2024',
    status: 'active',
    addedAt: '2024-01-15',
  },
  {
    id: '2',
    name: 'Mom',
    relationship: 'family',
    inviteCode: 'MOM2024',
    status: 'active',
    addedAt: '2024-01-10',
  },
  {
    id: '3',
    name: 'Alex (Partner)',
    relationship: 'partner',
    inviteCode: 'ALEX2024',
    status: 'active',
    addedAt: '2024-02-01',
  },
]

// Emoji options for reactions
const REACTION_EMOJIS = [
  { emoji: '😍', label: 'Love it', sentiment: 'positive' },
  { emoji: '👍', label: 'Looks good', sentiment: 'positive' },
  { emoji: '✨', label: 'Natural', sentiment: 'positive' },
  { emoji: '🤔', label: 'Thinking', sentiment: 'neutral' },
  { emoji: '💭', label: 'Have thoughts', sentiment: 'neutral' },
  { emoji: '🙂', label: 'Nice', sentiment: 'positive' },
]

const RELATIONSHIP_COLORS: Record<TrustedContact['relationship'], string> = {
  friend: 'bg-blue-500/20 text-blue-400 border-blue-500/50',
  family: 'bg-purple-500/20 text-purple-400 border-purple-500/50',
  partner: 'bg-pink-500/20 text-pink-400 border-pink-500/50',
  professional: 'bg-green-500/20 text-green-400 border-green-500/50',
}

export default function PrivateReactionRoom({
  userId,
  transformationId,
  imageUrls,
  onClose,
}: PrivateReactionRoomProps) {
  const [contacts, setContacts] = useState<TrustedContact[]>(DEMO_CONTACTS)
  const [selectedContacts, setSelectedContacts] = useState<string[]>([])
  const [contextNote, setContextNote] = useState('')
  const [expiresInHours, setExpiresInHours] = useState(48)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [requestSent, setRequestSent] = useState(false)
  const [showAddContact, setShowAddContact] = useState(false)
  const [newContactName, setNewContactName] = useState('')
  const [newContactRelationship, setNewContactRelationship] = useState<TrustedContact['relationship']>('friend')

  // Demo reaction data
  const [reactionRequest, setReactionRequest] = useState<ReactionRequest | null>(null)

  const toggleContact = (contactId: string) => {
    setSelectedContacts(prev => {
      if (prev.includes(contactId)) {
        return prev.filter(id => id !== contactId)
      }
      if (prev.length >= 3) {
        return prev // Max 3 contacts
      }
      return [...prev, contactId]
    })
  }

  const handleSendRequest = async () => {
    if (selectedContacts.length === 0) return

    setIsSubmitting(true)

    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500))

    // Create demo reaction request
    const newRequest: ReactionRequest = {
      id: 'req_' + Date.now(),
      userId,
      transformationId,
      imageUrls,
      context: contextNote,
      trustedContacts: selectedContacts,
      expiresAt: new Date(Date.now() + expiresInHours * 60 * 60 * 1000).toISOString(),
      reactions: [],
      aiSummary: null,
      status: 'collecting',
    }

    setReactionRequest(newRequest)
    setRequestSent(true)
    setIsSubmitting(false)

    // Simulate reactions coming in after a delay
    setTimeout(() => {
      setReactionRequest(prev => {
        if (!prev) return null
        return {
          ...prev,
          reactions: [
            {
              contactId: selectedContacts[0],
              emoji: '😍',
              sentiment: 'positive',
              rawFeedback: 'I love how natural this looks! The changes are subtle but really enhance your features.',
              timestamp: new Date().toISOString(),
            },
          ],
        }
      })
    }, 3000)

    // Simulate AI summary
    setTimeout(() => {
      setReactionRequest(prev => {
        if (!prev) return null
        return {
          ...prev,
          status: 'summarized',
          reactions: [
            ...prev.reactions,
            {
              contactId: selectedContacts[1] || selectedContacts[0],
              emoji: '✨',
              sentiment: 'positive',
              rawFeedback: 'Wow, this looks great! Very natural enhancement.',
              timestamp: new Date().toISOString(),
            },
          ],
          aiSummary: {
            overallSentiment: 'Your trusted circle responded very positively to this look.',
            keyThemes: ['Natural enhancement', 'Subtle changes', 'Harmonious with your features'],
            concernsRaised: [],
            generatedAt: new Date().toISOString(),
          },
        }
      })
    }, 6000)
  }

  const handleAddContact = () => {
    if (!newContactName.trim()) return

    const newContact: TrustedContact = {
      id: 'contact_' + Date.now(),
      name: newContactName,
      relationship: newContactRelationship,
      inviteCode: Math.random().toString(36).substring(2, 10).toUpperCase(),
      status: 'pending',
      addedAt: new Date().toISOString(),
    }

    setContacts(prev => [...prev, newContact])
    setNewContactName('')
    setShowAddContact(false)
  }

  const getContactById = (id: string) => contacts.find(c => c.id === id)

  return (
    <div className="bg-gray-900 rounded-2xl overflow-hidden border border-gray-800 max-w-lg mx-auto">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-cyan-600 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-lg">
              <Users className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Private Reaction Room</h2>
              <p className="text-sm text-white/80">Get trusted feedback safely</p>
            </div>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      <div className="p-4">
        {!requestSent ? (
          <>
            {/* Image Preview */}
            <div className="mb-4">
              <div className="text-sm text-gray-400 mb-2">Sharing this transformation:</div>
              <div className="grid grid-cols-2 gap-2">
                {imageUrls.slice(0, 2).map((url, index) => (
                  <div key={index} className="aspect-square bg-gray-800 rounded-lg overflow-hidden relative">
                    <img src={url} alt={`Preview ${index + 1}`} className="w-full h-full object-cover" />
                    <div className="absolute top-2 left-2 bg-gray-900/80 px-2 py-0.5 rounded text-xs text-white">
                      {index === 0 ? 'Before' : 'After'}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Contact Selection */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-400">Select trusted contacts (max 3):</span>
                <button
                  onClick={() => setShowAddContact(true)}
                  className="flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300"
                >
                  <Plus className="w-3 h-3" />
                  Add Contact
                </button>
              </div>

              <div className="space-y-2">
                {contacts.map(contact => (
                  <button
                    key={contact.id}
                    onClick={() => toggleContact(contact.id)}
                    disabled={!selectedContacts.includes(contact.id) && selectedContacts.length >= 3}
                    className={`w-full flex items-center justify-between p-3 rounded-lg transition-all ${
                      selectedContacts.includes(contact.id)
                        ? 'bg-cyan-500/20 border-2 border-cyan-500'
                        : 'bg-gray-800 border border-gray-700 hover:border-gray-600'
                    } ${
                      !selectedContacts.includes(contact.id) && selectedContacts.length >= 3
                        ? 'opacity-50 cursor-not-allowed'
                        : ''
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center">
                        <span className="text-lg">{contact.name[0]}</span>
                      </div>
                      <div className="text-left">
                        <div className="text-white font-medium">{contact.name}</div>
                        <div className={`text-xs px-2 py-0.5 rounded-full border inline-block mt-0.5 ${RELATIONSHIP_COLORS[contact.relationship]}`}>
                          {contact.relationship}
                        </div>
                      </div>
                    </div>
                    {selectedContacts.includes(contact.id) && (
                      <CheckCircle className="w-5 h-5 text-cyan-400" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Add Contact Modal */}
            {showAddContact && (
              <div className="mb-4 bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                <div className="text-sm font-medium text-white mb-3">Add Trusted Contact</div>
                <input
                  type="text"
                  placeholder="Contact name"
                  value={newContactName}
                  onChange={e => setNewContactName(e.target.value)}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 mb-2"
                />
                <select
                  value={newContactRelationship}
                  onChange={e => setNewContactRelationship(e.target.value as TrustedContact['relationship'])}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white mb-3"
                >
                  <option value="friend">Friend</option>
                  <option value="family">Family</option>
                  <option value="partner">Partner</option>
                  <option value="professional">Professional</option>
                </select>
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowAddContact(false)}
                    className="flex-1 py-2 bg-gray-700 text-gray-300 rounded-lg hover:bg-gray-600"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAddContact}
                    className="flex-1 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-500"
                  >
                    Add
                  </button>
                </div>
              </div>
            )}

            {/* Context Note */}
            <div className="mb-4">
              <div className="text-sm text-gray-400 mb-2">Add context (optional):</div>
              <textarea
                value={contextNote}
                onChange={e => setContextNote(e.target.value)}
                placeholder="I'm considering this look for... What do you think about the subtlety?"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 resize-none h-20"
              />
            </div>

            {/* Expiry Setting */}
            <div className="mb-4">
              <div className="text-sm text-gray-400 mb-2">Request expires in:</div>
              <div className="flex gap-2">
                {[24, 48, 72].map(hours => (
                  <button
                    key={hours}
                    onClick={() => setExpiresInHours(hours)}
                    className={`flex-1 py-2 rounded-lg transition-colors ${
                      expiresInHours === hours
                        ? 'bg-cyan-500/20 border border-cyan-500 text-cyan-400'
                        : 'bg-gray-800 border border-gray-700 text-gray-300 hover:bg-gray-700'
                    }`}
                  >
                    {hours}h
                  </button>
                ))}
              </div>
            </div>

            {/* Privacy Notice */}
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3 mb-4">
              <div className="flex items-start gap-2">
                <Shield className="w-4 h-4 text-blue-400 mt-0.5" />
                <div className="text-xs text-blue-300">
                  <span className="font-medium">AI-Mediated Feedback:</span> Raw comments are processed
                  by AI to summarize themes constructively. Any harsh or critical feedback is softened
                  to protect your wellbeing.
                </div>
              </div>
            </div>

            {/* Send Button */}
            <button
              onClick={handleSendRequest}
              disabled={selectedContacts.length === 0 || isSubmitting}
              className="w-full py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-semibold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  Send to {selectedContacts.length} Contact{selectedContacts.length !== 1 ? 's' : ''}
                </>
              )}
            </button>
          </>
        ) : (
          /* Results View */
          <div className="space-y-4">
            {/* Status */}
            <div className="flex items-center justify-between bg-gray-800 rounded-lg p-3">
              <div className="flex items-center gap-2">
                {reactionRequest?.status === 'collecting' && (
                  <>
                    <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse" />
                    <span className="text-yellow-400">Collecting reactions...</span>
                  </>
                )}
                {reactionRequest?.status === 'summarized' && (
                  <>
                    <CheckCircle className="w-4 h-4 text-green-400" />
                    <span className="text-green-400">Feedback received</span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-1 text-xs text-gray-400">
                <Clock className="w-3 h-3" />
                <span>Expires in {expiresInHours}h</span>
              </div>
            </div>

            {/* Reactions */}
            {reactionRequest?.reactions && reactionRequest.reactions.length > 0 && (
              <div className="space-y-2">
                <div className="text-sm text-gray-400">Reactions received:</div>
                <div className="flex flex-wrap gap-2">
                  {reactionRequest.reactions.map((reaction, index) => {
                    const contact = getContactById(reaction.contactId)
                    return (
                      <div
                        key={index}
                        className="bg-gray-800 rounded-lg px-3 py-2 flex items-center gap-2"
                      >
                        <span className="text-2xl">{reaction.emoji}</span>
                        <div>
                          <div className="text-sm text-white">{contact?.name || 'Contact'}</div>
                          <div className={`text-xs ${
                            reaction.sentiment === 'positive' ? 'text-green-400' :
                            reaction.sentiment === 'negative' ? 'text-red-400' :
                            reaction.sentiment === 'cautious' ? 'text-yellow-400' :
                            'text-gray-400'
                          }`}>
                            {reaction.sentiment}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* AI Summary */}
            {reactionRequest?.aiSummary && (
              <div className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 rounded-xl p-4 border border-purple-500/20">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  <span className="text-sm font-medium text-purple-300">AI Summary</span>
                </div>

                <p className="text-white mb-3">{reactionRequest.aiSummary.overallSentiment}</p>

                {reactionRequest.aiSummary.keyThemes.length > 0 && (
                  <div className="mb-3">
                    <div className="text-xs text-gray-400 mb-1">Key themes:</div>
                    <div className="flex flex-wrap gap-1">
                      {reactionRequest.aiSummary.keyThemes.map((theme, index) => (
                        <span
                          key={index}
                          className="bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded-full text-xs"
                        >
                          {theme}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {reactionRequest.aiSummary.concernsRaised.length > 0 && (
                  <div className="bg-yellow-500/10 rounded-lg p-2 border border-yellow-500/30">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-yellow-400 mt-0.5" />
                      <div>
                        <div className="text-xs text-yellow-300 font-medium mb-1">
                          Points to consider:
                        </div>
                        <ul className="text-xs text-yellow-200/80 space-y-0.5">
                          {reactionRequest.aiSummary.concernsRaised.map((concern, index) => (
                            <li key={index}>• {concern}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Waiting for more */}
            {reactionRequest?.status === 'collecting' && (
              <div className="text-center text-gray-400 py-4">
                <div className="inline-flex items-center gap-2 bg-gray-800 px-4 py-2 rounded-lg">
                  <div className="flex -space-x-1">
                    {selectedContacts.slice(0, 3).map((id, index) => (
                      <div
                        key={id}
                        className="w-6 h-6 rounded-full bg-gray-700 border-2 border-gray-900 flex items-center justify-center text-xs"
                      >
                        {getContactById(id)?.name[0]}
                      </div>
                    ))}
                  </div>
                  <span className="text-sm">Waiting for responses...</span>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setRequestSent(false)
                  setReactionRequest(null)
                  setSelectedContacts([])
                  setContextNote('')
                }}
                className="flex-1 py-2 bg-gray-800 text-gray-300 rounded-lg hover:bg-gray-700 transition-colors"
              >
                New Request
              </button>
              {onClose && (
                <button
                  onClick={onClose}
                  className="flex-1 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-500 transition-colors"
                >
                  Done
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="bg-gray-800/50 px-4 py-3 border-t border-gray-700">
        <p className="text-xs text-gray-500 text-center">
          Feedback is private. Raw comments are never shown directly.
        </p>
      </div>
    </div>
  )
}
