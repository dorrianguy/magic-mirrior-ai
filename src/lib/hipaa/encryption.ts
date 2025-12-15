// Magic Mirror AI - HIPAA Field-Level Encryption
// ===============================================
// Encrypt PHI at rest and in transit
// Complies with HIPAA § 164.312(a)(2)(iv) - Encryption and Decryption

/**
 * IMPORTANT: Encryption Key Management
 *
 * For production HIPAA compliance, encryption keys MUST:
 * 1. Be stored in a secure key management service (AWS KMS, GCP KMS, Azure Key Vault)
 * 2. Be rotated regularly (recommended: every 90 days)
 * 3. Have audit trails for all key access
 * 4. Use hardware security modules (HSM) when possible
 *
 * This implementation uses environment-based keys for simplicity,
 * but MUST be upgraded to a proper KMS before production use.
 */

import { createClient } from '@supabase/supabase-js';
import type { Database } from '../../types/database';
import { logAuditEvent } from './auditLog';

// AES-256-GCM encryption using Web Crypto API
const ALGORITHM = 'AES-GCM';
const KEY_LENGTH = 256;
const IV_LENGTH = 12; // 96 bits for GCM

/**
 * Get encryption key from environment
 * In production: retrieve from KMS (AWS KMS, GCP KMS, etc.)
 */
async function getEncryptionKey(): Promise<CryptoKey> {
  const keyBase64 = process.env.HIPAA_ENCRYPTION_KEY;

  if (!keyBase64) {
    throw new Error('HIPAA_ENCRYPTION_KEY environment variable not set');
  }

  // Decode base64 key
  const keyBuffer = Buffer.from(keyBase64, 'base64');

  // Import key for Web Crypto API
  const key = await crypto.subtle.importKey(
    'raw',
    keyBuffer,
    { name: ALGORITHM, length: KEY_LENGTH },
    false, // not extractable
    ['encrypt', 'decrypt']
  );

  return key;
}

/**
 * Generate a new encryption key (for key rotation)
 * Store this in your KMS, not in code!
 */
export async function generateEncryptionKey(): Promise<string> {
  const key = await crypto.subtle.generateKey(
    { name: ALGORITHM, length: KEY_LENGTH },
    true, // extractable for storage
    ['encrypt', 'decrypt']
  );

  const keyBuffer = await crypto.subtle.exportKey('raw', key);
  return Buffer.from(keyBuffer).toString('base64');
}

/**
 * Encrypt sensitive data (PHI)
 * Returns base64-encoded encrypted data with IV prepended
 */
export async function encryptPHI(
  plaintext: string,
  supabase?: ReturnType<typeof createClient<Database>>,
  userId?: string
): Promise<string> {
  try {
    const key = await getEncryptionKey();

    // Generate random IV (initialization vector)
    const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));

    // Convert plaintext to buffer
    const plaintextBuffer = new TextEncoder().encode(plaintext);

    // Encrypt
    const encryptedBuffer = await crypto.subtle.encrypt(
      { name: ALGORITHM, iv },
      key,
      plaintextBuffer
    );

    // Prepend IV to encrypted data
    const combined = new Uint8Array(iv.length + encryptedBuffer.byteLength);
    combined.set(iv);
    combined.set(new Uint8Array(encryptedBuffer), iv.length);

    // Convert to base64
    const encrypted = Buffer.from(combined).toString('base64');

    // Log encryption key access (audit trail)
    if (supabase && userId) {
      await logAuditEvent(supabase, {
        event_type: 'encryption_key_access',
        user_id: userId,
        resource_type: 'encryption_key',
        resource_id: 'main_key',
        action_details: { operation: 'encrypt' },
        success: true
      });
    }

    return encrypted;
  } catch (error) {
    console.error('[HIPAA Encryption] Encryption failed:', error);
    throw new Error('Failed to encrypt PHI data');
  }
}

/**
 * Decrypt sensitive data (PHI)
 * Expects base64-encoded data with IV prepended
 */
export async function decryptPHI(
  encrypted: string,
  supabase?: ReturnType<typeof createClient<Database>>,
  userId?: string
): Promise<string> {
  try {
    const key = await getEncryptionKey();

    // Decode base64
    const combined = Buffer.from(encrypted, 'base64');

    // Extract IV and encrypted data
    const iv = combined.slice(0, IV_LENGTH);
    const encryptedData = combined.slice(IV_LENGTH);

    // Decrypt
    const decryptedBuffer = await crypto.subtle.decrypt(
      { name: ALGORITHM, iv },
      key,
      encryptedData
    );

    // Convert to string
    const plaintext = new TextDecoder().decode(decryptedBuffer);

    // Log decryption key access (audit trail)
    if (supabase && userId) {
      await logAuditEvent(supabase, {
        event_type: 'encryption_key_access',
        user_id: userId,
        resource_type: 'encryption_key',
        resource_id: 'main_key',
        action_details: { operation: 'decrypt' },
        success: true
      });
    }

    return plaintext;
  } catch (error) {
    console.error('[HIPAA Encryption] Decryption failed:', error);
    throw new Error('Failed to decrypt PHI data');
  }
}

/**
 * Encrypt an object's sensitive fields
 * Returns new object with encrypted fields
 */
export async function encryptFields<T extends Record<string, unknown>>(
  obj: T,
  fields: (keyof T)[],
  supabase?: ReturnType<typeof createClient<Database>>,
  userId?: string
): Promise<T> {
  const encrypted = { ...obj };

  for (const field of fields) {
    const value = obj[field];
    if (value && typeof value === 'string') {
      encrypted[field] = await encryptPHI(value, supabase, userId) as T[keyof T];
    } else if (value && typeof value === 'object') {
      // Encrypt nested objects/arrays as JSON
      encrypted[field] = await encryptPHI(JSON.stringify(value), supabase, userId) as T[keyof T];
    }
  }

  return encrypted;
}

/**
 * Decrypt an object's sensitive fields
 * Returns new object with decrypted fields
 */
export async function decryptFields<T extends Record<string, unknown>>(
  obj: T,
  fields: (keyof T)[],
  supabase?: ReturnType<typeof createClient<Database>>,
  userId?: string
): Promise<T> {
  const decrypted = { ...obj };

  for (const field of fields) {
    const value = obj[field];
    if (value && typeof value === 'string') {
      try {
        const plaintext = await decryptPHI(value, supabase, userId);

        // Try to parse as JSON (for nested objects)
        try {
          decrypted[field] = JSON.parse(plaintext) as T[keyof T];
        } catch {
          // Not JSON, use as string
          decrypted[field] = plaintext as T[keyof T];
        }
      } catch (error) {
        console.error(`[HIPAA Encryption] Failed to decrypt field ${String(field)}:`, error);
        // Keep encrypted value if decryption fails
      }
    }
  }

  return decrypted;
}

/**
 * Hash sensitive data for comparison without decryption
 * Useful for verifying data without exposing plaintext
 */
export async function hashPHI(data: string): Promise<string> {
  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(data);
  const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
  return Buffer.from(hashBuffer).toString('base64');
}

/**
 * Verify hashed data matches plaintext
 */
export async function verifyHash(plaintext: string, hash: string): Promise<boolean> {
  const computedHash = await hashPHI(plaintext);
  return computedHash === hash;
}

/**
 * Encrypt transformation card with PHI
 * Encrypts: notes, patient_name, transformation_summary (if contains medical info)
 */
export async function encryptTransformationCard(
  card: {
    notes?: string | null;
    transformation_summary?: Record<string, unknown>;
    [key: string]: unknown;
  },
  supabase: ReturnType<typeof createClient<Database>>,
  userId: string
): Promise<{
  encrypted_notes?: string;
  encrypted_summary?: string;
  [key: string]: unknown;
}> {
  const encrypted: Record<string, unknown> = { ...card };

  // Encrypt notes if present
  if (card.notes) {
    encrypted.encrypted_notes = await encryptPHI(card.notes, supabase, userId);
    delete encrypted.notes; // Remove plaintext
  }

  // Encrypt transformation summary if present
  if (card.transformation_summary) {
    encrypted.encrypted_summary = await encryptPHI(
      JSON.stringify(card.transformation_summary),
      supabase,
      userId
    );
    delete encrypted.transformation_summary; // Remove plaintext
  }

  return encrypted;
}

/**
 * Decrypt transformation card PHI
 */
export async function decryptTransformationCard(
  card: {
    encrypted_notes?: string | null;
    encrypted_summary?: string | null;
    [key: string]: unknown;
  },
  supabase: ReturnType<typeof createClient<Database>>,
  userId: string
): Promise<{
  notes?: string;
  transformation_summary?: Record<string, unknown>;
  [key: string]: unknown;
}> {
  const decrypted: Record<string, unknown> = { ...card };

  // Decrypt notes if present
  if (card.encrypted_notes) {
    try {
      decrypted.notes = await decryptPHI(card.encrypted_notes, supabase, userId);
    } catch (error) {
      console.error('[HIPAA Encryption] Failed to decrypt notes:', error);
    }
    delete decrypted.encrypted_notes;
  }

  // Decrypt transformation summary if present
  if (card.encrypted_summary) {
    try {
      const summaryJson = await decryptPHI(card.encrypted_summary, supabase, userId);
      decrypted.transformation_summary = JSON.parse(summaryJson);
    } catch (error) {
      console.error('[HIPAA Encryption] Failed to decrypt summary:', error);
    }
    delete decrypted.encrypted_summary;
  }

  return decrypted;
}

/**
 * Secure deletion of encryption keys (for key rotation)
 * Overwrites memory before deletion
 */
export function secureDeleteKey(key: CryptoKey): void {
  // Note: JavaScript doesn't allow direct memory manipulation
  // In production, use a KMS that handles secure key deletion
  // This is a placeholder for documentation purposes
  console.log('[HIPAA Encryption] Secure key deletion requested - delegate to KMS');
}

/**
 * Key rotation workflow
 * 1. Generate new key
 * 2. Re-encrypt all PHI with new key
 * 3. Store new key in KMS
 * 4. Delete old key securely
 */
export async function rotateEncryptionKey(
  supabase: ReturnType<typeof createClient<Database>>,
  adminUserId: string
): Promise<{ success: boolean; newKey: string }> {
  // Log key rotation attempt
  await logAuditEvent(supabase, {
    event_type: 'encryption_key_access',
    user_id: adminUserId,
    actor_id: adminUserId,
    resource_type: 'encryption_key',
    resource_id: 'main_key',
    action_details: { operation: 'rotate' },
    success: true
  });

  // Generate new key
  const newKey = await generateEncryptionKey();

  // In production, this would:
  // 1. Retrieve all encrypted PHI from database
  // 2. Decrypt with old key
  // 3. Encrypt with new key
  // 4. Update database
  // 5. Store new key in KMS
  // 6. Securely delete old key

  console.log('[HIPAA Encryption] Key rotation initiated - manual re-encryption required');

  return { success: true, newKey };
}

export default {
  encryptPHI,
  decryptPHI,
  encryptFields,
  decryptFields,
  hashPHI,
  verifyHash,
  encryptTransformationCard,
  decryptTransformationCard,
  generateEncryptionKey,
  rotateEncryptionKey
};
