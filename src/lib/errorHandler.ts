/**
 * Centralized Error Handling System for Magic Mirror AI
 *
 * Provides consistent error handling across the application with:
 * - Error categorization
 * - User-friendly error messages
 * - Error logging and reporting
 * - Type-safe error handling
 */

export enum ErrorType {
  NETWORK = 'network',
  AUTH = 'auth',
  VALIDATION = 'validation',
  SERVER = 'server',
  NOT_FOUND = 'not_found',
  FORBIDDEN = 'forbidden',
  RATE_LIMIT = 'rate_limit',
  FILE_UPLOAD = 'file_upload',
  AI_PROCESSING = 'ai_processing',
  PAYMENT = 'payment',
  UNKNOWN = 'unknown',
}

export interface AppError {
  type: ErrorType;
  title: string;
  message: string;
  originalError?: Error | unknown;
  statusCode?: number;
  details?: Record<string, unknown>;
  timestamp: Date;
  userMessage: string; // Friendly message to show users
  technicalMessage: string; // Detailed message for logging
}

/**
 * Create a structured error object from any error
 */
export function createAppError(
  error: unknown,
  type?: ErrorType,
  customMessage?: string
): AppError {
  const timestamp = new Date();

  // Handle known error types
  if (error instanceof Error) {
    const errorType = type || categorizeError(error);
    const messages = getErrorMessages(errorType, error.message, customMessage);

    return {
      type: errorType,
      title: messages.title,
      message: messages.message,
      originalError: error,
      statusCode: extractStatusCode(error),
      timestamp,
      userMessage: messages.userMessage,
      technicalMessage: error.message,
    };
  }

  // Handle HTTP Response errors
  if (typeof error === 'object' && error !== null && 'status' in error) {
    const statusCode = (error as { status: number }).status;
    const errorType = type || getErrorTypeFromStatus(statusCode);
    const messages = getErrorMessages(errorType, customMessage);

    return {
      type: errorType,
      title: messages.title,
      message: messages.message,
      originalError: error,
      statusCode,
      timestamp,
      userMessage: messages.userMessage,
      technicalMessage: JSON.stringify(error),
    };
  }

  // Handle unknown errors
  const messages = getErrorMessages(ErrorType.UNKNOWN, customMessage);
  return {
    type: ErrorType.UNKNOWN,
    title: messages.title,
    message: messages.message,
    originalError: error,
    timestamp,
    userMessage: messages.userMessage,
    technicalMessage: String(error),
  };
}

/**
 * Categorize error based on error message or type
 */
function categorizeError(error: Error): ErrorType {
  const message = error.message.toLowerCase();

  if (message.includes('network') || message.includes('fetch')) {
    return ErrorType.NETWORK;
  }
  if (message.includes('auth') || message.includes('unauthorized') || message.includes('token')) {
    return ErrorType.AUTH;
  }
  if (message.includes('validation') || message.includes('invalid')) {
    return ErrorType.VALIDATION;
  }
  if (message.includes('not found') || message.includes('404')) {
    return ErrorType.NOT_FOUND;
  }
  if (message.includes('forbidden') || message.includes('403')) {
    return ErrorType.FORBIDDEN;
  }
  if (message.includes('rate limit') || message.includes('429')) {
    return ErrorType.RATE_LIMIT;
  }
  if (message.includes('file') || message.includes('upload')) {
    return ErrorType.FILE_UPLOAD;
  }
  if (message.includes('payment') || message.includes('stripe')) {
    return ErrorType.PAYMENT;
  }

  return ErrorType.UNKNOWN;
}

/**
 * Get error type from HTTP status code
 */
function getErrorTypeFromStatus(statusCode: number): ErrorType {
  switch (statusCode) {
    case 400:
      return ErrorType.VALIDATION;
    case 401:
      return ErrorType.AUTH;
    case 403:
      return ErrorType.FORBIDDEN;
    case 404:
      return ErrorType.NOT_FOUND;
    case 429:
      return ErrorType.RATE_LIMIT;
    case 500:
    case 502:
    case 503:
    case 504:
      return ErrorType.SERVER;
    default:
      return ErrorType.UNKNOWN;
  }
}

/**
 * Extract status code from error object
 */
function extractStatusCode(error: unknown): number | undefined {
  if (typeof error === 'object' && error !== null) {
    if ('status' in error && typeof (error as { status: unknown }).status === 'number') {
      return (error as { status: number }).status;
    }
    if ('statusCode' in error && typeof (error as { statusCode: unknown }).statusCode === 'number') {
      return (error as { statusCode: number }).statusCode;
    }
  }
  return undefined;
}

/**
 * Get user-friendly and technical messages for each error type
 */
function getErrorMessages(
  type: ErrorType,
  technicalMessage?: string,
  customMessage?: string
): {
  title: string;
  message: string;
  userMessage: string;
} {
  const errorMessages: Record<ErrorType, { title: string; message: string; userMessage: string }> = {
    [ErrorType.NETWORK]: {
      title: 'Connection Error',
      message: 'Unable to connect to the server. Please check your internet connection.',
      userMessage: customMessage || 'Please check your internet connection and try again.',
    },
    [ErrorType.AUTH]: {
      title: 'Authentication Error',
      message: 'You need to be logged in to access this feature.',
      userMessage: customMessage || 'Please sign in to continue.',
    },
    [ErrorType.VALIDATION]: {
      title: 'Validation Error',
      message: 'The information provided is invalid or incomplete.',
      userMessage: customMessage || 'Please check your input and try again.',
    },
    [ErrorType.SERVER]: {
      title: 'Server Error',
      message: 'Our servers are experiencing issues. Please try again later.',
      userMessage: customMessage || 'Something went wrong on our end. Please try again in a moment.',
    },
    [ErrorType.NOT_FOUND]: {
      title: 'Not Found',
      message: 'The requested resource could not be found.',
      userMessage: customMessage || 'We couldn\'t find what you\'re looking for.',
    },
    [ErrorType.FORBIDDEN]: {
      title: 'Access Denied',
      message: 'You don\'t have permission to access this resource.',
      userMessage: customMessage || 'You don\'t have permission to do that.',
    },
    [ErrorType.RATE_LIMIT]: {
      title: 'Too Many Requests',
      message: 'You\'ve made too many requests. Please slow down.',
      userMessage: customMessage || 'Please wait a moment before trying again.',
    },
    [ErrorType.FILE_UPLOAD]: {
      title: 'Upload Error',
      message: 'There was a problem uploading your file.',
      userMessage: customMessage || 'We couldn\'t upload your file. Please check the file size and format.',
    },
    [ErrorType.AI_PROCESSING]: {
      title: 'Processing Error',
      message: 'There was an error processing your image with AI.',
      userMessage: customMessage || 'We couldn\'t process your image. Please try again or use a different photo.',
    },
    [ErrorType.PAYMENT]: {
      title: 'Payment Error',
      message: 'There was a problem processing your payment.',
      userMessage: customMessage || 'We couldn\'t process your payment. Please check your payment details.',
    },
    [ErrorType.UNKNOWN]: {
      title: 'Unexpected Error',
      message: technicalMessage || 'An unexpected error occurred.',
      userMessage: customMessage || 'Something unexpected happened. Please try again.',
    },
  };

  return errorMessages[type];
}

/**
 * Log error to console and external services
 */
export function logError(error: AppError, context?: Record<string, unknown>): void {
  // Log to console in development
  if (process.env.NODE_ENV === 'development') {
    console.group(`[${error.type.toUpperCase()}] ${error.title}`);
    console.error('User Message:', error.userMessage);
    console.error('Technical Message:', error.technicalMessage);
    console.error('Status Code:', error.statusCode);
    console.error('Timestamp:', error.timestamp);
    if (context) {
      console.error('Context:', context);
    }
    if (error.originalError) {
      console.error('Original Error:', error.originalError);
    }
    console.groupEnd();
  }

  // TODO: Send to error tracking service (Sentry, etc.)
  // Example:
  // Sentry.captureException(error.originalError || error, {
  //   level: 'error',
  //   tags: {
  //     errorType: error.type,
  //     statusCode: error.statusCode,
  //   },
  //   extra: {
  //     ...error,
  //     ...context,
  //   },
  // });
}

/**
 * Handle API errors from fetch responses
 */
export async function handleApiError(response: Response): Promise<never> {
  let errorData: { message?: string; error?: string } = {};

  try {
    errorData = await response.json();
  } catch {
    // Response body is not JSON
  }

  const errorMessage = errorData.message || errorData.error || response.statusText;
  const errorType = getErrorTypeFromStatus(response.status);
  const appError = createAppError(
    new Error(errorMessage),
    errorType
  );

  logError(appError, { url: response.url, status: response.status });

  throw appError;
}

/**
 * Retry a function with exponential backoff
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  initialDelay = 1000
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      // Don't retry on certain error types
      const appError = createAppError(error);
      if (
        appError.type === ErrorType.AUTH ||
        appError.type === ErrorType.FORBIDDEN ||
        appError.type === ErrorType.NOT_FOUND ||
        appError.type === ErrorType.VALIDATION
      ) {
        throw error;
      }

      // Wait with exponential backoff
      if (attempt < maxRetries - 1) {
        const delay = initialDelay * Math.pow(2, attempt);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError;
}

/**
 * Type guard to check if an error is an AppError
 */
export function isAppError(error: unknown): error is AppError {
  return (
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    'title' in error &&
    'userMessage' in error
  );
}

/**
 * Get a safe error message to display to users
 */
export function getSafeErrorMessage(error: unknown): string {
  if (isAppError(error)) {
    return error.userMessage;
  }

  if (error instanceof Error) {
    const appError = createAppError(error);
    return appError.userMessage;
  }

  return 'An unexpected error occurred. Please try again.';
}
