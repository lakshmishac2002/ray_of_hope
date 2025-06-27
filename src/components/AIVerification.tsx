import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Camera, 
  Mic, 
  MicOff, 
  CheckCircle, 
  AlertTriangle, 
  User, 
  Shield, 
  Eye,
  Loader,
  X
} from 'lucide-react';

interface AIVerificationProps {
  isOpen: boolean;
  onClose: () => void;
  onVerificationComplete: (verified: boolean, data: any) => void;
  verificationType: 'identity' | 'voice' | 'face' | 'document';
}

const AIVerification: React.FC<AIVerificationProps> = ({
  isOpen,
  onClose,
  onVerificationComplete,
  verificationType
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [verificationResult, setVerificationResult] = useState<'pending' | 'success' | 'failed'>('pending');
  const [capturedData, setCapturedData] = useState<any>(null);
  const [isRecording, setIsRecording] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  const verificationSteps = {
    identity: [
      { step: 1, title: 'Document Scan', description: 'Scan your Aadhaar card or PAN card' },
      { step: 2, title: 'Face Verification', description: 'Look directly at the camera' },
      { step: 3, title: 'Liveness Check', description: 'Follow the on-screen instructions' }
    ],
    voice: [
      { step: 1, title: 'Voice Sample', description: 'Record a voice sample' },
      { step: 2, title: 'Phrase Repetition', description: 'Repeat the given phrase' },
      { step: 3, title: 'Voice Analysis', description: 'AI analyzing voice patterns' }
    ],
    face: [
      { step: 1, title: 'Face Detection', description: 'Position your face in the frame' },
      { step: 2, title: 'Liveness Check', description: 'Blink and turn your head' },
      { step: 3, title: 'Verification', description: 'AI verifying your identity' }
    ],
    document: [
      { step: 1, title: 'Document Capture', description: 'Take a clear photo of your document' },
      { step: 2, title: 'Text Extraction', description: 'AI extracting information' },
      { step: 3, title: 'Validation', description: 'Verifying document authenticity' }
    ]
  };

  useEffect(() => {
    if (isOpen && (verificationType === 'face' || verificationType === 'identity')) {
      startCamera();
    }
    
    return () => {
      stopCamera();
    };
  }, [isOpen, verificationType]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          width: 640, 
          height: 480,
          facingMode: 'user'
        } 
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        mediaStreamRef.current = stream;
      }
    } catch (error) {
      console.error('Error accessing camera:', error);
    }
  };

  const stopCamera = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      const context = canvas.getContext('2d');
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      if (context) {
        context.drawImage(video, 0, 0);
        const imageData = canvas.toDataURL('image/jpeg');
        setCapturedData(imageData);
        processVerification(imageData);
      }
    }
  };

  const startVoiceRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setIsRecording(true);
      
      // Simulate voice recording
      setTimeout(() => {
        setIsRecording(false);
        const mockVoiceData = { 
          duration: 3000, 
          quality: 'high',
          timestamp: Date.now()
        };
        setCapturedData(mockVoiceData);
        processVerification(mockVoiceData);
      }, 3000);
    } catch (error) {
      console.error('Error accessing microphone:', error);
    }
  };

  const processVerification = async (data: any) => {
    setIsProcessing(true);
    
    // Simulate AI processing
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Mock AI verification result (90% success rate)
    const isVerified = Math.random() > 0.1;
    
    setVerificationResult(isVerified ? 'success' : 'failed');
    setIsProcessing(false);
    
    if (isVerified) {
      setTimeout(() => {
        onVerificationComplete(true, {
          type: verificationType,
          data: data,
          timestamp: Date.now(),
          confidence: Math.random() * 0.2 + 0.8 // 80-100% confidence
        });
      }, 1500);
    }
  };

  const nextStep = () => {
    if (currentStep < verificationSteps[verificationType].length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const getStepIcon = (step: number) => {
    switch (verificationType) {
      case 'identity':
      case 'document':
        return step === 1 ? Camera : step === 2 ? Eye : Shield;
      case 'voice':
        return step === 1 ? Mic : step === 2 ? MicOff : Shield;
      case 'face':
        return step === 1 ? Eye : step === 2 ? User : Shield;
      default:
        return Shield;
    }
  };

  const renderVerificationContent = () => {
    const steps = verificationSteps[verificationType];
    const currentStepData = steps[currentStep - 1];
    const StepIcon = getStepIcon(currentStep);

    return (
      <div className="space-y-6">
        {/* Progress Bar */}
        <div className="flex items-center justify-between mb-8">
          {steps.map((step, index) => (
            <div key={index} className="flex items-center">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                currentStep > step.step 
                  ? 'bg-green-500 text-white' 
                  : currentStep === step.step
                  ? 'bg-orange-500 text-white'
                  : 'bg-gray-200 text-gray-600'
              }`}>
                {currentStep > step.step ? <CheckCircle className="h-5 w-5" /> : step.step}
              </div>
              {index < steps.length - 1 && (
                <div className={`w-16 h-1 mx-2 ${
                  currentStep > step.step ? 'bg-green-500' : 'bg-gray-200'
                }`} />
              )}
            </div>
          ))}
        </div>

        {/* Current Step */}
        <div className="text-center">
          <div className="bg-orange-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
            <StepIcon className="h-10 w-10 text-orange-600" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mb-2">{currentStepData.title}</h3>
          <p className="text-gray-600 mb-6">{currentStepData.description}</p>
        </div>

        {/* Verification Interface */}
        <div className="bg-gray-50 rounded-2xl p-6">
          {(verificationType === 'face' || verificationType === 'identity') && (
            <div className="relative">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-64 bg-black rounded-lg object-cover"
              />
              <canvas ref={canvasRef} className="hidden" />
              
              {!isProcessing && verificationResult === 'pending' && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={capturePhoto}
                    className="bg-orange-500 text-white p-4 rounded-full shadow-lg"
                  >
                    <Camera className="h-8 w-8" />
                  </motion.button>
                </div>
              )}
            </div>
          )}

          {verificationType === 'voice' && (
            <div className="text-center">
              <div className="bg-white rounded-lg p-8 mb-4">
                <div className={`w-32 h-32 rounded-full mx-auto mb-4 flex items-center justify-center ${
                  isRecording ? 'bg-red-100 animate-pulse' : 'bg-gray-100'
                }`}>
                  {isRecording ? (
                    <Mic className="h-16 w-16 text-red-600" />
                  ) : (
                    <MicOff className="h-16 w-16 text-gray-400" />
                  )}
                </div>
                
                {currentStep === 1 && (
                  <div>
                    <p className="text-lg font-medium text-gray-900 mb-4">
                      Say: "I am verifying my identity for Ray of Hope"
                    </p>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={startVoiceRecording}
                      disabled={isRecording}
                      className="bg-orange-500 text-white px-6 py-3 rounded-lg font-medium disabled:opacity-50"
                    >
                      {isRecording ? 'Recording...' : 'Start Recording'}
                    </motion.button>
                  </div>
                )}
              </div>
            </div>
          )}

          {verificationType === 'document' && (
            <div className="text-center">
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 mb-4">
                <Camera className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 mb-4">
                  Position your document within the frame and ensure it's clearly visible
                </p>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={capturePhoto}
                  className="bg-orange-500 text-white px-6 py-3 rounded-lg font-medium"
                >
                  Capture Document
                </motion.button>
              </div>
            </div>
          )}
        </div>

        {/* Processing State */}
        {isProcessing && (
          <div className="text-center py-8">
            <Loader className="h-12 w-12 text-orange-500 animate-spin mx-auto mb-4" />
            <p className="text-lg font-medium text-gray-900">AI Processing...</p>
            <p className="text-gray-600">This may take a few moments</p>
          </div>
        )}

        {/* Results */}
        {verificationResult !== 'pending' && !isProcessing && (
          <div className="text-center py-8">
            {verificationResult === 'success' ? (
              <div>
                <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
                <h3 className="text-2xl font-bold text-green-900 mb-2">Verification Successful!</h3>
                <p className="text-green-700">Your identity has been verified by our AI system</p>
              </div>
            ) : (
              <div>
                <AlertTriangle className="h-16 w-16 text-red-500 mx-auto mb-4" />
                <h3 className="text-2xl font-bold text-red-900 mb-2">Verification Failed</h3>
                <p className="text-red-700 mb-4">Please try again or contact support</p>
                <button
                  onClick={() => {
                    setVerificationResult('pending');
                    setCurrentStep(1);
                  }}
                  className="bg-orange-500 text-white px-6 py-3 rounded-lg font-medium"
                >
                  Try Again
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">AI Verification</h2>
                <p className="text-gray-600 capitalize">{verificationType} verification</p>
              </div>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              {renderVerificationContent()}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default AIVerification;