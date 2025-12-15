/**
 * Magic Mirror AI - Library Index
 * Barrel export for all library utilities
 */

// Utility functions
export {
  cn,
  formatFileSize,
  debounce,
  throttle,
  sleep,
  formatDate,
  formatDateTime,
  getRelativeTime,
  truncate,
  copyToClipboard,
  isClient,
  isServer,
  generateId,
  isValidEmail,
  isValidUrl,
  safeParseJSON,
  deepClone,
  isEmpty,
  capitalize,
  toKebabCase,
  toCamelCase,
} from './utils';

// Error handling
export {
  ErrorType,
  createAppError,
  logError,
  handleApiError,
  retryWithBackoff,
  isAppError,
  getSafeErrorMessage,
} from './errorHandler';
export type { AppError } from './errorHandler';
