'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Camera,
  Upload,
  Sparkles,
  ArrowLeft,
  Zap,
  ChevronRight,
  Loader2,
  Check,
  AlertCircle,
  RotateCcw,
  Download,
  Share2,
} from 'lucide-react';
import { createClient } from '@/lib/supabase';
import type { TransformationType } from '@/src/types/database';

// ==========================================
// TRANSFORMATION TYPE OPTIONS
// ==========================================

const TRANSFORMATION_TYPES = [
  {
    id: 'weight_change' as TransformationType,
    name: 'Weight Change',
    icon: '⚖️',
    description: 'Visualize weight loss or gain',
    color: 'from-blue-500 to-cyan-500',
  },
  {
    id: 'breast_augmentation' as TransformationType,
    name: 'Breast Augmentation',
    icon: '💫',
    description: 'Size and shape adjustments',
    color: 'from-purple-500 to-pink-500',
  },
  {
    id: 'glute_enhancement' as TransformationType,
    name: 'Glute Enhancement',
    icon: '🍑',
    description: 'BBL and lifting visualization',
    color: 'from-pink-500 to-rose-500',
  },
  {
    id: 'liposuction' as TransformationType,
    name: 'Body Contouring',
    icon: '✨',
    description: 'Liposuction and sculpting',
    color: 'from-cyan-500 to-blue-500',
  },
  {
    id: 'muscle_enhancement' as TransformationType,
    name: 'Muscle Enhancement',
    icon: '💪',
    description: 'Athletic body visualization',
    color: 'from-orange-500 to-red-500',
  },
  {
    id: 'tattoo_addition' as TransformationType,
    name: 'Tattoo Preview',
    icon: '🎨',
    description: 'See tattoos before commitment',
    color: 'from-indigo-500 to-purple-500',
  },
];

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function TransformPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Auth state
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Image state
  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);

  // Transformation state
  const [selectedType, setSelectedType] = useState<TransformationType>('weight_change');
  const [intensity, setIntensity] = useState(50);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Usage state
  const [remainingTransforms, setRemainingTransforms] = useState<number | null>(null);
  const [usageLimit, setUsageLimit] = useState<number | null>(null);

  // ==========================================
  // AUTH CHECK
  // ==========================================

  useEffect(() => {
    const checkAuth = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push('/login');
        return;
      }

      setUser(user);
      setLoading(false);

      // Fetch usage info
      fetchUsageInfo();
    };

    checkAuth();

    return () => {
      // Cleanup camera stream on unmount
      if (cameraStream) {
        cameraStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [router]);

  // ==========================================
  // FETCH USAGE INFO
  // ==========================================

  const fetchUsageInfo = async () => {
    try {
      const response = await fetch('/api/transform/usage');
      const data = await response.json();

      if (data.success) {
        setRemainingTransforms(data.remaining);
        setUsageLimit(data.limit);
      }
    } catch (error) {
      console.error('Failed to fetch usage info:', error);
    }
  };

  // ==========================================
  // IMAGE UPLOAD HANDLERS
  // ==========================================

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError('Image size must be less than 10MB');
      return;
    }

    // Read file as base64
    const reader = new FileReader();
    reader.onload = (e) => {
      setSourceImage(e.target?.result as string);
      setResultImage(null);
      setError(null);
      setSuccess(false);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const file = event.dataTransfer.files?.[0];
    if (!file) return;

    // Create a fake input event
    const fakeEvent = {
      target: { files: [file] },
    } as any;
    handleFileSelect(fakeEvent);
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  // ==========================================
  // CAMERA HANDLERS
  // ==========================================

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 1280, height: 720 },
      });

      setCameraStream(stream);
      setShowCamera(true);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (error) {
      console.error('Camera access error:', error);
      setError('Failed to access camera. Please check permissions.');
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;

    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(videoRef.current, 0, 0);
    const imageData = canvas.toDataURL('image/png');

    setSourceImage(imageData);
    stopCamera();
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
    setShowCamera(false);
  };

  // ==========================================
  // TRANSFORMATION HANDLER
  // ==========================================

  const handleGenerate = async () => {
    if (!sourceImage) {
      setError('Please upload or capture an image first');
      return;
    }

    setIsProcessing(true);
    setError(null);
    setSuccess(false);

    try {
      const response = await fetch('/api/transform', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: sourceImage,
          params: {
            type: selectedType,
            intensity,
          },
        }),
      });

      const data = await response.json();

      if (data.success) {
        setResultImage(data.resultImageUrl);
        setRemainingTransforms(data.remainingTransforms);
        setSuccess(true);

        // Scroll to results
        setTimeout(() => {
          document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      } else {
        setError(data.error || 'Transformation failed');
      }
    } catch (error: any) {
      console.error('Transformation error:', error);
      setError(error.message || 'An unexpected error occurred');
    } finally {
      setIsProcessing(false);
    }
  };

  // ==========================================
  // RESET HANDLER
  // ==========================================

  const handleReset = () => {
    setSourceImage(null);
    setResultImage(null);
    setError(null);
    setSuccess(false);
    setIntensity(50);
  };

  // ==========================================
  // RENDER
  // ==========================================

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border-4 border-cyan-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <header className="sticky top-0 z-50 glass-card border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link href="/dashboard" className="flex items-center gap-2 text-white/70 hover:text-white transition">
              <ArrowLeft className="w-5 h-5" />
              <span>Back to Dashboard</span>
            </Link>

            <div className="flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-cyan-400" />
              <span className="text-xl font-bold gradient-text">Magic Mirror</span>
            </div>

            {remainingTransforms !== null && usageLimit !== null && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 text-sm">
                <Zap className="w-4 h-4 text-cyan-400" />
                <span className="text-white/70">
                  {remainingTransforms}/{usageLimit} remaining
                </span>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Title */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-3">Create Your Transformation</h1>
          <p className="text-white/60 max-w-2xl mx-auto">
            Visualize your future self with AI-powered body transformation technology. Upload a photo or use your camera to get started.
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="max-w-3xl mx-auto mb-6 glass-card p-4 border border-red-500/30 bg-red-500/10">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
              <p className="text-red-200 text-sm">{error}</p>
            </div>
          </div>
        )}

        {/* Success Alert */}
        {success && (
          <div className="max-w-3xl mx-auto mb-6 glass-card p-4 border border-green-500/30 bg-green-500/10">
            <div className="flex items-center gap-3">
              <Check className="w-5 h-5 text-green-400 flex-shrink-0" />
              <p className="text-green-200 text-sm">Transformation generated successfully!</p>
            </div>
          </div>
        )}

        {/* Image Upload Section */}
        <div className="max-w-3xl mx-auto mb-8">
          <h2 className="text-xl font-semibold text-white mb-4">1. Upload Your Photo</h2>

          {!sourceImage ? (
            <div className="grid md:grid-cols-2 gap-4">
              {/* Upload Box */}
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onClick={() => fileInputRef.current?.click()}
                className="glass-card p-8 border-2 border-dashed border-white/20 hover:border-cyan-500/50 transition cursor-pointer group"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <div className="text-center">
                  <Upload className="w-12 h-12 text-white/40 group-hover:text-cyan-400 mx-auto mb-4 transition" />
                  <h3 className="font-medium text-white mb-2">Upload Image</h3>
                  <p className="text-sm text-white/60">Drag & drop or click to browse</p>
                  <p className="text-xs text-white/40 mt-2">PNG, JPG up to 10MB</p>
                </div>
              </div>

              {/* Camera Box */}
              <div
                onClick={startCamera}
                className="glass-card p-8 border-2 border-dashed border-white/20 hover:border-cyan-500/50 transition cursor-pointer group"
              >
                <div className="text-center">
                  <Camera className="w-12 h-12 text-white/40 group-hover:text-cyan-400 mx-auto mb-4 transition" />
                  <h3 className="font-medium text-white mb-2">Use Camera</h3>
                  <p className="text-sm text-white/60">Capture a photo with your camera</p>
                  <p className="text-xs text-white/40 mt-2">Best results with good lighting</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-medium text-white">Source Image</h3>
                <button
                  onClick={handleReset}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 transition text-white/70 hover:text-white text-sm"
                >
                  <RotateCcw className="w-4 h-4" />
                  Change Photo
                </button>
              </div>
              <div className="mirror-frame">
                <img src={sourceImage || undefined} alt="Source" className="w-full h-auto rounded-xl" />
              </div>
            </div>
          )}
        </div>

        {/* Camera Modal */}
        {showCamera && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="glass-card max-w-3xl w-full p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold text-white">Capture Photo</h3>
                <button
                  onClick={stopCamera}
                  className="text-white/40 hover:text-white transition"
                >
                  ✕
                </button>
              </div>

              <div className="mirror-frame mb-4">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className="w-full h-auto rounded-xl"
                />
              </div>

              <div className="flex gap-3">
                <button onClick={capturePhoto} className="btn-primary flex-1">
                  <Camera className="w-5 h-5 mr-2" />
                  Capture Photo
                </button>
                <button onClick={stopCamera} className="btn-secondary">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Transformation Type Selection */}
        {sourceImage && (
          <div className="max-w-3xl mx-auto mb-8 animate-fade-in">
            <h2 className="text-xl font-semibold text-white mb-4">2. Choose Transformation Type</h2>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {TRANSFORMATION_TYPES.map((type) => (
                <button
                  key={type.id}
                  onClick={() => setSelectedType(type.id)}
                  className={`glass-card p-4 text-left transition ${
                    selectedType === type.id
                      ? 'border-cyan-500 bg-cyan-500/10 shadow-glow-cyan'
                      : 'border-white/10 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="text-2xl">{type.icon}</div>
                    <div className="flex-1">
                      <h3
                        className={`font-medium mb-1 ${
                          selectedType === type.id ? 'text-cyan-400' : 'text-white'
                        }`}
                      >
                        {type.name}
                      </h3>
                      <p className="text-xs text-white/60">{type.description}</p>
                    </div>
                    {selectedType === type.id && (
                      <Check className="w-5 h-5 text-cyan-400 flex-shrink-0" />
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Intensity Slider */}
        {sourceImage && (
          <div className="max-w-3xl mx-auto mb-8 animate-fade-in">
            <h2 className="text-xl font-semibold text-white mb-4">3. Adjust Intensity</h2>

            <div className="glass-card p-6">
              <div className="flex items-center justify-between mb-6">
                <label className="text-white font-medium">Transformation Intensity</label>
                <span className="text-2xl font-bold gradient-text">{intensity}%</span>
              </div>

              <input
                type="range"
                min="0"
                max="100"
                value={intensity}
                onChange={(e) => setIntensity(Number(e.target.value))}
                className="transformation-slider w-full"
              />

              <div className="flex justify-between text-xs text-white/40 mt-2">
                <span>Subtle</span>
                <span>Moderate</span>
                <span>Dramatic</span>
              </div>
            </div>
          </div>
        )}

        {/* Generate Button */}
        {sourceImage && (
          <div className="max-w-3xl mx-auto mb-12 animate-fade-in">
            <button
              onClick={handleGenerate}
              disabled={isProcessing || (remainingTransforms !== null && remainingTransforms <= 0)}
              className="btn-primary w-full py-4 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-6 h-6 mr-2 animate-spin" />
                  Generating Your Transformation...
                </>
              ) : (
                <>
                  <Sparkles className="w-6 h-6 mr-2" />
                  Generate Transformation
                </>
              )}
            </button>

            {remainingTransforms !== null && remainingTransforms <= 0 && (
              <p className="text-center text-red-400 text-sm mt-3">
                Daily limit reached.{' '}
                <Link href="/pricing" className="underline hover:text-red-300">
                  Upgrade to Pro
                </Link>{' '}
                for unlimited transformations.
              </p>
            )}
          </div>
        )}

        {/* Results Section */}
        {resultImage && (
          <div id="results" className="max-w-6xl mx-auto animate-fade-in">
            <h2 className="text-2xl font-bold text-white mb-6 text-center">Your Transformation</h2>

            <div className="grid md:grid-cols-2 gap-6 mb-6">
              {/* Before */}
              <div className="glass-card p-4">
                <h3 className="font-medium text-white mb-3">Before</h3>
                <div className="mirror-frame">
                  <img src={sourceImage || undefined} alt="Before" className="w-full h-auto rounded-xl" />
                </div>
              </div>

              {/* After */}
              <div className="glass-card p-4">
                <h3 className="font-medium text-white mb-3">After</h3>
                <div className="mirror-frame relative">
                  <img src={resultImage || undefined} alt="After" className="w-full h-auto rounded-xl" />
                  <div className="absolute top-3 right-3">
                    <div className="px-3 py-1 rounded-full bg-cyan-500 text-white text-xs font-medium">
                      AI Generated
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-4 justify-center">
              <button className="btn-secondary flex items-center gap-2">
                <Download className="w-5 h-5" />
                Download Result
              </button>
              <button className="btn-secondary flex items-center gap-2">
                <Share2 className="w-5 h-5" />
                Share
              </button>
              <button onClick={handleReset} className="btn-secondary flex items-center gap-2">
                <RotateCcw className="w-5 h-5" />
                New Transformation
              </button>
              <Link href="/dashboard" className="btn-primary flex items-center gap-2">
                View Gallery
                <ChevronRight className="w-5 h-5" />
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
