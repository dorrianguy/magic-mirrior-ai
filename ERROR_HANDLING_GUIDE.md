# Magic Mirror AI - Error Handling & Loading States Guide

Comprehensive guide for using the error handling and loading state components across Magic Mirror AI.

## Table of Contents

1. [Components Overview](#components-overview)
2. [Installation & Setup](#installation--setup)
3. [Component Usage](#component-usage)
4. [Error Handling System](#error-handling-system)
5. [Best Practices](#best-practices)
6. [Examples](#examples)

---

## Components Overview

### UI Components

- **LoadingSpinner** - Animated Magic Mirror branded spinner with multiple sizes
- **ErrorBoundary** - React error boundary wrapper with retry functionality
- **Toast** - Success/Error/Warning/Info toast notifications with auto-dismiss
- **Skeleton** - Shimmer loading skeletons for various content types

### Global Pages

- **app/error.tsx** - Global error page for unhandled errors
- **app/loading.tsx** - Global loading state for page transitions
- **app/not-found.tsx** - Custom 404 page with navigation

### Utilities

- **errorHandler.ts** - Centralized error handling and categorization
- **utils.ts** - Common utility functions

---

## Installation & Setup

### 1. Add Toast Provider to Root Layout

Wrap your application with the `ToastProvider` in your root layout:

```tsx
// app/layout.tsx
import { ToastProvider } from '@/components/ui';

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <ToastProvider>
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}
```

### 2. Wrap Components with ErrorBoundary (Optional)

For critical sections of your app, wrap them with ErrorBoundary:

```tsx
import { ErrorBoundary } from '@/components/ui';

export default function Page() {
  return (
    <ErrorBoundary>
      <YourComponent />
    </ErrorBoundary>
  );
}
```

---

## Component Usage

### LoadingSpinner

```tsx
import { LoadingSpinner } from '@/components/ui';

// Basic usage
<LoadingSpinner />

// With text
<LoadingSpinner text="Processing your transformation..." />

// Different sizes
<LoadingSpinner size="sm" />
<LoadingSpinner size="md" />
<LoadingSpinner size="lg" />

// Full screen
<LoadingSpinner fullScreen text="Loading Magic Mirror AI..." />
```

### Toast Notifications

```tsx
import { useToast } from '@/components/ui';

function MyComponent() {
  const { success, error, warning, info } = useToast();

  const handleSuccess = () => {
    success('Success!', 'Your transformation was created successfully.');
  };

  const handleError = () => {
    error('Error', 'Failed to upload image. Please try again.');
  };

  const handleWarning = () => {
    warning('Warning', 'This action cannot be undone.');
  };

  const handleInfo = () => {
    info('Info', 'Your free trial has 5 days remaining.');
  };

  // With action button
  const handleWithAction = () => {
    const { addToast } = useToast();
    addToast({
      type: 'info',
      title: 'New Feature Available',
      message: 'Check out our new AI enhancements!',
      action: {
        label: 'Learn More',
        onClick: () => router.push('/features'),
      },
    });
  };

  return (
    <div>
      <button onClick={handleSuccess}>Show Success</button>
      <button onClick={handleError}>Show Error</button>
    </div>
  );
}
```

### Skeleton Loaders

```tsx
import {
  Skeleton,
  SkeletonCard,
  SkeletonImage,
  SkeletonText,
  SkeletonAvatar,
  SkeletonList,
  SkeletonTable,
  SkeletonDashboard,
} from '@/components/ui';

// Basic skeleton
<Skeleton className="h-10 w-full" />

// Card skeleton
<SkeletonCard hasImage lines={3} />

// Image skeleton
<SkeletonImage aspectRatio="square" />
<SkeletonImage aspectRatio="video" />
<SkeletonImage aspectRatio="portrait" />

// Text skeleton
<SkeletonText lines={5} />

// Avatar skeleton
<SkeletonAvatar size="md" />

// List skeleton
<SkeletonList count={5} />

// Table skeleton
<SkeletonTable rows={10} columns={4} />

// Full dashboard skeleton
<SkeletonDashboard />
```

### ErrorBoundary

```tsx
import { ErrorBoundary } from '@/components/ui';

// Basic usage
<ErrorBoundary>
  <YourComponent />
</ErrorBoundary>

// With custom error handler
<ErrorBoundary
  onError={(error, errorInfo) => {
    // Log to external service
    console.error('Custom error handler:', error, errorInfo);
  }}
>
  <YourComponent />
</ErrorBoundary>

// With custom fallback
<ErrorBoundary
  fallback={
    <div className="p-8 text-center">
      <h2>Oops! Something went wrong.</h2>
      <button onClick={() => window.location.reload()}>
        Reload Page
      </button>
    </div>
  }
>
  <YourComponent />
</ErrorBoundary>
```

---

## Error Handling System

### Creating App Errors

```tsx
import { createAppError, ErrorType, logError } from '@/lib';

try {
  // Your code
  throw new Error('Network request failed');
} catch (error) {
  const appError = createAppError(error, ErrorType.NETWORK);
  logError(appError, { userId: '123', action: 'upload' });

  // Show user-friendly message
  console.log(appError.userMessage); // "Please check your internet connection and try again."
}
```

### Error Types

```tsx
ErrorType.NETWORK       // Network/connection errors
ErrorType.AUTH          // Authentication errors
ErrorType.VALIDATION    // Input validation errors
ErrorType.SERVER        // Server-side errors
ErrorType.NOT_FOUND     // Resource not found
ErrorType.FORBIDDEN     // Permission denied
ErrorType.RATE_LIMIT    // Too many requests
ErrorType.FILE_UPLOAD   // File upload errors
ErrorType.AI_PROCESSING // AI processing errors
ErrorType.PAYMENT       // Payment processing errors
ErrorType.UNKNOWN       // Unknown errors
```

### Handling API Errors

```tsx
import { handleApiError, getSafeErrorMessage } from '@/lib';
import { useToast } from '@/components/ui';

async function fetchData() {
  const { error } = useToast();

  try {
    const response = await fetch('/api/transformations');

    if (!response.ok) {
      await handleApiError(response); // Throws AppError
    }

    return await response.json();
  } catch (err) {
    error('Error', getSafeErrorMessage(err));
    throw err;
  }
}
```

### Retry with Backoff

```tsx
import { retryWithBackoff } from '@/lib';

const data = await retryWithBackoff(
  async () => {
    const res = await fetch('/api/data');
    if (!res.ok) throw new Error('Failed to fetch');
    return res.json();
  },
  3,    // max retries
  1000  // initial delay (ms)
);
```

---

## Best Practices

### 1. Loading States

Always show loading states for async operations:

```tsx
const [isLoading, setIsLoading] = useState(false);

if (isLoading) {
  return <LoadingSpinner text="Processing..." />;
}
```

### 2. Error Handling in Components

```tsx
import { useToast } from '@/components/ui';
import { createAppError, ErrorType, getSafeErrorMessage } from '@/lib';

function UploadComponent() {
  const { error, success } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleUpload = async (file: File) => {
    setIsLoading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      success('Success!', 'Your image was uploaded successfully.');
    } catch (err) {
      const appError = createAppError(err, ErrorType.FILE_UPLOAD);
      error('Upload Failed', appError.userMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      {isLoading && <LoadingSpinner text="Uploading..." />}
      {/* Upload UI */}
    </div>
  );
}
```

### 3. Skeleton Loading

Show skeleton loaders during data fetching:

```tsx
import { SkeletonCard } from '@/components/ui';

function TransformationList() {
  const { data, isLoading } = useTransformations();

  if (isLoading) {
    return (
      <div className="grid grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonCard key={i} hasImage lines={2} />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-4">
      {data.map(item => (
        <TransformationCard key={item.id} data={item} />
      ))}
    </div>
  );
}
```

### 4. Error Boundaries

Wrap route segments or critical components:

```tsx
// app/dashboard/layout.tsx
import { ErrorBoundary } from '@/components/ui';

export default function DashboardLayout({ children }) {
  return (
    <ErrorBoundary>
      {children}
    </ErrorBoundary>
  );
}
```

### 5. Toast Patterns

```tsx
// Success with details
success('Transformation Created', 'Your before/after preview is ready!');

// Error with retry action
addToast({
  type: 'error',
  title: 'Connection Lost',
  message: 'We couldn\'t save your changes.',
  action: {
    label: 'Retry',
    onClick: () => saveChanges(),
  },
});

// Warning before destructive action
warning('Delete Transformation?', 'This action cannot be undone.');

// Info for non-critical updates
info('Tip', 'Upload high-quality photos for best results.');
```

---

## Examples

### Example 1: Image Upload with Full Error Handling

```tsx
'use client';

import { useState } from 'react';
import { useToast, LoadingSpinner } from '@/components/ui';
import { createAppError, ErrorType } from '@/lib';

export function ImageUploader() {
  const [isUploading, setIsUploading] = useState(false);
  const { success, error } = useToast();

  const handleUpload = async (file: File) => {
    // Validation
    if (!file.type.startsWith('image/')) {
      error('Invalid File', 'Please upload an image file.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      error('File Too Large', 'Image must be less than 10MB.');
      return;
    }

    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append('image', file);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.statusText}`);
      }

      const data = await response.json();
      success('Upload Complete', 'Your image is ready for transformation!');

      // Navigate to next step
      // router.push(`/transform/${data.id}`);
    } catch (err) {
      const appError = createAppError(err, ErrorType.FILE_UPLOAD);
      error('Upload Failed', appError.userMessage);
    } finally {
      setIsUploading(false);
    }
  };

  if (isUploading) {
    return <LoadingSpinner text="Uploading your image..." />;
  }

  return (
    <div>
      {/* Upload UI */}
    </div>
  );
}
```

### Example 2: Data Fetching with Skeleton

```tsx
'use client';

import { useEffect, useState } from 'react';
import { SkeletonCard } from '@/components/ui';
import { handleApiError } from '@/lib';

export function TransformationGallery() {
  const [transformations, setTransformations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadTransformations();
  }, []);

  const loadTransformations = async () => {
    try {
      const response = await fetch('/api/transformations');

      if (!response.ok) {
        await handleApiError(response);
      }

      const data = await response.json();
      setTransformations(data);
    } catch (error) {
      console.error('Failed to load transformations:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonCard key={i} hasImage lines={3} />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {transformations.map(item => (
        <TransformationCard key={item.id} data={item} />
      ))}
    </div>
  );
}
```

### Example 3: Form Submission with Toast Feedback

```tsx
'use client';

import { useState } from 'react';
import { useToast, LoadingSpinner } from '@/components/ui';
import { createAppError, ErrorType } from '@/lib';

export function ConsultationForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { success, error, warning } = useToast();

  const handleSubmit = async (formData: FormData) => {
    // Show warning for required fields
    const email = formData.get('email');
    if (!email) {
      warning('Missing Information', 'Please provide your email address.');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/consultation', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Submission failed');
      }

      success(
        'Consultation Requested',
        'We\'ll contact you within 24 hours to schedule your consultation.'
      );

      // Reset form
      // formRef.current?.reset();
    } catch (err) {
      const appError = createAppError(err, ErrorType.SERVER);
      error('Submission Failed', appError.userMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      handleSubmit(new FormData(e.currentTarget));
    }}>
      {/* Form fields */}

      <button
        type="submit"
        disabled={isSubmitting}
        className="px-6 py-3 bg-gradient-to-r from-brand-cyan to-brand-blue text-white rounded-lg"
      >
        {isSubmitting ? (
          <div className="flex items-center gap-2">
            <LoadingSpinner size="sm" />
            Submitting...
          </div>
        ) : (
          'Request Consultation'
        )}
      </button>
    </form>
  );
}
```

---

## Additional Resources

- **Component Storybook** (Coming Soon)
- **API Reference** (Coming Soon)
- **Migration Guide** (Coming Soon)

For questions or issues, contact the development team.
