import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, Phone, Eye, EyeOff, AlertCircle, Shield, RefreshCw, UserPlus, TestTube, Copy, Check } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';
import AnimatedSunLogo from '../components/AnimatedSunLogo';
import AnimatedText from '../components/AnimatedText';
import BackgroundElements from '../components/BackgroundElements';
import AIVerification from '../components/AIVerification';

const AuthPage: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showVerification, setShowVerification] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [verificationType, setVerificationType] = useState<'identity' | 'voice' | 'face' | 'document'>('face');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: 'both' as 'helper' | 'requester' | 'both'
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [userAlreadyExists, setUserAlreadyExists] = useState(false);
  const [showCredentialsHelp, setShowCredentialsHelp] = useState(false);
  const [testCredentials, setTestCredentials] = useState<{ email: string; password: string } | null>(null);
  const [isCreatingTestUser, setIsCreatingTestUser] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  
  const { signIn, signUp, guestAccess, isLoading, createTestUser } = useAuth();
  const navigate = useNavigate();

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!isLogin && !formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email';
    }

    if (!showForgotPassword && !formData.password) {
      newErrors.password = 'Password is required';
    } else if (!showForgotPassword && formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    if (!isLogin && !showForgotPassword && formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCreateTestUser = async () => {
    try {
      setIsCreatingTestUser(true);
      setErrors({});
      
      console.log('Creating test user...');
      const credentials = await createTestUser();
      setTestCredentials(credentials);
      
      // Auto-fill the form with test credentials
      setFormData({
        ...formData,
        email: credentials.email,
        password: credentials.password
      });
      
      console.log('Test user created successfully');
    } catch (error: any) {
      console.error('Error creating test user:', error);
      setErrors({ general: error.message || 'Failed to create test user' });
    } finally {
      setIsCreatingTestUser(false);
    }
  };

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.email.trim()) {
      setErrors({ email: 'Please enter your email address' });
      return;
    }

    if (!/\S+@\S+\.\S+/.test(formData.email)) {
      setErrors({ email: 'Please enter a valid email address' });
      return;
    }

    try {
      setIsSubmitting(true);
      setErrors({});

      // Import supabase here to avoid circular dependencies
      const { supabase } = await import('../lib/supabase');
      
      const { error } = await supabase.auth.resetPasswordForEmail(formData.email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        throw error;
      }

      setResetEmailSent(true);
    } catch (error: any) {
      console.error('Password reset error:', error);
      setErrors({ general: 'Failed to send reset email. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (showForgotPassword) {
      return handleForgotPassword(e);
    }
    
    if (!validateForm()) return;
    if (isSubmitting) return; // Prevent double submission

    try {
      setIsSubmitting(true);
      setErrors({});
      setUserAlreadyExists(false);
      setShowCredentialsHelp(false);

      if (isLogin) {
        console.log('Attempting to sign in with:', formData.email);
        await signIn(formData.email, formData.password);
        console.log('Sign in successful, navigating to dashboard');
        navigate('/dashboard', { replace: true });
      } else {
        console.log('Attempting to sign up with:', formData.email);
        // For new signups, require AI verification
        setShowVerification(true);
      }
    } catch (error: any) {
      console.error('Authentication error:', error);
      
      // Enhanced error handling for credential issues
      let errorMessage = error.message || 'Authentication failed. Please try again.';
      let showHelp = false;
      
      if (error.message?.includes('Invalid login credentials') || 
          error.message?.includes('Invalid email or password') ||
          error.message?.includes('invalid_credentials') ||
          error.message?.includes('No account found')) {
        showHelp = true;
        setShowCredentialsHelp(true);
      } else if (error.message?.includes('Email not confirmed')) {
        errorMessage = 'Please check your email and click the confirmation link before signing in.';
      } else if (error.message?.includes('Too many requests')) {
        errorMessage = 'Too many login attempts. Please wait a moment and try again.';
      } else if (error.message?.includes('timeout')) {
        errorMessage = 'Sign in is taking too long. Please check your internet connection and try again.';
      }
      
      setErrors({ general: errorMessage });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerificationComplete = async (verified: boolean, verificationData: any) => {
    setShowVerification(false);
    
    if (verified) {
      try {
        setIsSubmitting(true);
        setErrors({});
        setUserAlreadyExists(false);
        console.log('Verification successful, creating account');
        await signUp(formData.email, formData.password, {
          name: formData.name,
          phone: formData.phone,
          role: formData.role
        });
        console.log('Account created successfully, navigating to dashboard');
        navigate('/dashboard', { replace: true });
      } catch (error: any) {
        // Check if the error is due to user already existing
        if (error.message?.includes('User already registered') || 
            error.message?.includes('user_already_exists')) {
          console.warn('Registration attempt with existing email:', formData.email);
          setUserAlreadyExists(true);
          setErrors({ 
            general: `An account with ${formData.email} already exists. Please sign in instead or use a different email address.`
          });
        } else {
          console.error('Registration error:', error);
          setErrors({ general: error.message || 'Registration failed. Please try again.' });
        }
      } finally {
        setIsSubmitting(false);
      }
    } else {
      setErrors({ general: 'Verification failed. Please try again.' });
    }
  };

  const handleGuestAccess = () => {
    console.log('Guest access requested');
    guestAccess();
    navigate('/request-help', { replace: true });
  };

  const handleSocialLogin = (provider: string) => {
    console.log(`Social login attempted: ${provider}`);
    setErrors({ general: 'Social login will be implemented soon.' });
  };

  // Quick test login for development - modified to create test user if needed
  const handleQuickLogin = async () => {
    try {
      // If we don't have test credentials, create a test user first
      if (!testCredentials) {
        setIsCreatingTestUser(true);
        setErrors({});
        
        console.log('No test credentials available, creating test user...');
        const credentials = await createTestUser();
        setTestCredentials(credentials);
        
        // Auto-fill the form with the new test credentials
        setFormData({
          ...formData,
          email: credentials.email,
          password: credentials.password
        });
        
        console.log('Test user created and credentials filled');
      } else {
        // Use existing test credentials
        setFormData({
          ...formData,
          email: testCredentials.email,
          password: testCredentials.password
        });
        console.log('Using existing test credentials');
      }
    } catch (error: any) {
      console.error('Error in handleQuickLogin:', error);
      setErrors({ general: error.message || 'Failed to set up test credentials' });
    } finally {
      setIsCreatingTestUser(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      role: 'both'
    });
    setErrors({});
    setShowForgotPassword(false);
    setResetEmailSent(false);
    setUserAlreadyExists(false);
    setShowCredentialsHelp(false);
    setTestCredentials(null);
  };

  const switchToSignIn = () => {
    setIsLogin(true);
    setErrors({});
    setUserAlreadyExists(false);
    setShowCredentialsHelp(false);
    // Keep the email but clear other fields
    setFormData({
      ...formData,
      name: '',
      phone: '',
      confirmPassword: '',
      role: 'both'
    });
  };

  const switchToSignUp = () => {
    setIsLogin(false);
    setErrors({});
    setShowCredentialsHelp(false);
    // Keep the email but clear password
    setFormData({
      ...formData,
      password: '',
      confirmPassword: ''
    });
  };

  // Show loading state
  const showLoadingState = isLoading || isSubmitting;

  return (
    <div className="min-h-screen relative flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 overflow-hidden">
      {/* Beautiful Background Elements */}
      <BackgroundElements variant="auth" />

      <div className="max-w-md w-full space-y-8 relative z-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center"
        >
          <Link to="/" className="inline-flex items-center space-x-3 mb-6 group">
            <motion.div
              whileHover={{ scale: 1.1, rotate: 5 }}
              whileTap={{ scale: 0.95 }}
            >
              <AnimatedSunLogo size="lg" />
            </motion.div>
            <div className="text-2xl font-bold text-orange-600">
              <span className="inline-block mr-2">Ray</span>
              <span className="inline-block mr-2">of</span>
              <span className="inline-block">Hope</span>
            </div>
          </Link>
          
          <AnimatedText
            text={showForgotPassword ? 'Reset Password' : isLogin ? 'Welcome Back' : 'Join Our Community'}
            className="text-3xl font-bold text-gray-900"
            animationType="fadeUp"
            delay={0.3}
          />
          
          <AnimatedText
            text={showForgotPassword 
              ? 'Enter your email to receive a password reset link'
              : isLogin 
                ? 'Sign in to continue helping your community' 
                : 'Create an account to start helping others'
            }
            className="mt-2 text-gray-600"
            animationType="fadeUp"
            delay={0.4}
          />
        </motion.div>

        {/* Auth Form */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="bg-white/90 backdrop-blur-md rounded-2xl shadow-xl p-8 border border-orange-100"
        >
          {errors.general && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-2 text-red-700"
            >
              <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0" />
              <span className="text-sm">{errors.general}</span>
            </motion.div>
          )}

          {/* Enhanced Credentials Help Section */}
          {showCredentialsHelp && isLogin && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg"
            >
              <div className="flex items-start space-x-3">
                <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <h4 className="text-sm font-medium text-blue-900 mb-2">Need help signing in?</h4>
                  <div className="space-y-2 text-sm text-blue-700">
                    <p>• Double-check your email address for typos</p>
                    <p>• Make sure you're using the correct password</p>
                    <p>• Try using the "Forgot Password" option below</p>
                    <p>• Or create a test account for development</p>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        setShowForgotPassword(true);
                        setShowCredentialsHelp(false);
                        setErrors({});
                      }}
                      className="text-xs bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600 transition-colors"
                    >
                      Reset Password
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={switchToSignUp}
                      className="text-xs bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600 transition-colors flex items-center space-x-1"
                    >
                      <UserPlus className="h-3 w-3" />
                      <span>Create Account</span>
                    </motion.button>
                    {process.env.NODE_ENV === 'development' && (
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleCreateTestUser}
                        disabled={isCreatingTestUser}
                        className="text-xs bg-purple-500 text-white px-3 py-1 rounded hover:bg-purple-600 transition-colors flex items-center space-x-1 disabled:opacity-50"
                      >
                        {isCreatingTestUser ? (
                          <LoadingSpinner size="xs" color="white" />
                        ) : (
                          <TestTube className="h-3 w-3" />
                        )}
                        <span>Create Test User</span>
                      </motion.button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Test Credentials Display */}
          {testCredentials && process.env.NODE_ENV === 'development' && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg"
            >
              <div className="flex items-start space-x-3">
                <TestTube className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <h4 className="text-sm font-medium text-green-900 mb-2">Test User Created!</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between bg-white/50 p-2 rounded">
                      <span className="text-green-700">Email: {testCredentials.email}</span>
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => copyToClipboard(testCredentials.email, 'email')}
                        className="text-green-600 hover:text-green-700"
                      >
                        {copiedField === 'email' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      </motion.button>
                    </div>
                    <div className="flex items-center justify-between bg-white/50 p-2 rounded">
                      <span className="text-green-700">Password: {testCredentials.password}</span>
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => copyToClipboard(testCredentials.password, 'password')}
                        className="text-green-600 hover:text-green-700"
                      >
                        {copiedField === 'password' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      </motion.button>
                    </div>
                  </div>
                  <p className="text-xs text-green-600 mt-2">Credentials have been auto-filled in the form below.</p>
                </div>
              </div>
            </motion.div>
          )}

          {resetEmailSent && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-start space-x-2 text-green-700"
            >
              <Mail className="h-5 w-5 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium">Reset email sent!</p>
                <p className="text-sm">Check your email for a password reset link.</p>
              </div>
            </motion.div>
          )}

          {/* Quick Test Login for Development */}
          {process.env.NODE_ENV === 'development' && isLogin && !showForgotPassword && !testCredentials && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mb-4 p-3 bg-purple-50 border border-purple-200 rounded-lg"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-purple-700 mb-1">Development Mode</p>
                  <p className="text-xs text-purple-600">Create a test user or use existing credentials</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleQuickLogin}
                    disabled={isCreatingTestUser}
                    className="text-xs bg-purple-500 text-white px-3 py-1 rounded hover:bg-purple-600 transition-colors flex items-center space-x-1 disabled:opacity-50"
                  >
                    {isCreatingTestUser ? (
                      <LoadingSpinner size="xs" color="white" />
                    ) : (
                      <TestTube className="h-3 w-3" />
                    )}
                    <span>Fill Test Credentials</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCreateTestUser}
                    disabled={isCreatingTestUser}
                    className="text-xs bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600 transition-colors flex items-center space-x-1 disabled:opacity-50"
                  >
                    {isCreatingTestUser ? (
                      <LoadingSpinner size="xs" color="white" />
                    ) : (
                      <TestTube className="h-3 w-3" />
                    )}
                    <span>Create Test User</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {!isLogin && !showForgotPassword && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5 }}
              >
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    id="name"
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200 bg-white/70 backdrop-blur-sm ${
                      errors.name ? 'border-red-300' : 'border-gray-300'
                    }`}
                    placeholder="Enter your full name"
                    disabled={showLoadingState}
                  />
                </div>
                {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
              </motion.div>
            )}

            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => {
                    setFormData({ ...formData, email: e.target.value });
                    // Clear credentials help when user starts typing
                    if (showCredentialsHelp) {
                      setShowCredentialsHelp(false);
                      setErrors({});
                    }
                  }}
                  className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200 bg-white/70 backdrop-blur-sm ${
                    errors.email ? 'border-red-300' : 'border-gray-300'
                  }`}
                  placeholder="Enter your email"
                  autoComplete="email"
                  disabled={showLoadingState}
                />
              </div>
              {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email}</p>}
            </motion.div>

            {!isLogin && !showForgotPassword && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
              >
                <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
                  Phone Number (Optional)
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200 bg-white/70 backdrop-blur-sm"
                    placeholder="Enter your phone number"
                    autoComplete="tel"
                    disabled={showLoadingState}
                  />
                </div>
              </motion.div>
            )}

            {!showForgotPassword && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
              >
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={(e) => {
                      setFormData({ ...formData, password: e.target.value });
                      // Clear credentials help when user starts typing
                      if (showCredentialsHelp) {
                        setShowCredentialsHelp(false);
                        setErrors({});
                      }
                    }}
                    className={`w-full pl-10 pr-12 py-3 border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200 bg-white/70 backdrop-blur-sm ${
                      errors.password ? 'border-red-300' : 'border-gray-300'
                    }`}
                    placeholder="Enter your password"
                    autoComplete={isLogin ? "current-password" : "new-password"}
                    disabled={showLoadingState}
                  />
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    disabled={showLoadingState}
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </motion.button>
                </div>
                {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password}</p>}
              </motion.div>
            )}

            {!isLogin && !showForgotPassword && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.4 }}
              >
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    id="confirmPassword"
                    type="password"
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200 bg-white/70 backdrop-blur-sm ${
                      errors.confirmPassword ? 'border-red-300' : 'border-gray-300'
                    }`}
                    placeholder="Confirm your password"
                    autoComplete="new-password"
                    disabled={showLoadingState}
                  />
                </div>
                {errors.confirmPassword && <p className="mt-1 text-sm text-red-600">{errors.confirmPassword}</p>}
              </motion.div>
            )}

            {!isLogin && !showForgotPassword && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.5 }}
              >
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  How would you like to participate?
                </label>
                <div className="space-y-2">
                  {[
                    { value: 'both', label: 'Both - Help others and request help when needed' },
                    { value: 'helper', label: 'Helper - I want to help others in my community' },
                    { value: 'requester', label: 'Requester - I may need help from time to time' }
                  ].map((option, index) => (
                    <motion.label
                      key={option.value}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.6 + index * 0.1 }}
                      className="flex items-center space-x-3 cursor-pointer p-2 rounded-lg hover:bg-orange-50/50 transition-colors"
                    >
                      <input
                        type="radio"
                        name="role"
                        value={option.value}
                        checked={formData.role === option.value}
                        onChange={(e) => setFormData({ ...formData, role: e.target.value as any })}
                        className="text-orange-500 focus:ring-orange-500"
                        disabled={showLoadingState}
                      />
                      <span className="text-sm text-gray-700">{option.label}</span>
                    </motion.label>
                  ))}
                </div>
              </motion.div>
            )}

            {/* AI Verification Notice for Signup */}
            {!isLogin && !showForgotPassword && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.6 }}
                className="bg-blue-50/80 border border-blue-200 rounded-lg p-4 backdrop-blur-sm"
              >
                <div className="flex items-start space-x-3">
                  <Shield className="h-5 w-5 text-blue-600 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-medium text-blue-900">AI-Powered Verification</h4>
                    <p className="text-sm text-blue-700 mt-1">
                      For your safety and the community's trust, we'll verify your identity using AI technology after registration.
                    </p>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Enhanced Submit Button with Better Loading State */}
            <motion.button
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.7 }}
              whileHover={{ scale: showLoadingState ? 1 : 1.02 }}
              whileTap={{ scale: showLoadingState ? 1 : 0.98 }}
              type="submit"
              disabled={showLoadingState || resetEmailSent}
              className="w-full bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 disabled:from-orange-400 disabled:to-orange-500 text-white py-4 px-6 rounded-lg font-bold text-lg transition-all duration-200 disabled:cursor-not-allowed flex items-center justify-center space-x-2 shadow-lg hover:shadow-xl disabled:shadow-md transform-gpu"
            >
              {showLoadingState ? (
                <>
                  <LoadingSpinner size="sm" color="white" />
                  <span>
                    {showForgotPassword ? 'Sending Reset Email...' : isLogin ? 'Signing In...' : 'Creating Account...'}
                  </span>
                </>
              ) : resetEmailSent ? (
                <span>Email Sent!</span>
              ) : (
                <span>
                  {showForgotPassword ? 'Send Reset Email' : isLogin ? 'Sign In' : 'Create Account & Verify'}
                </span>
              )}
            </motion.button>

            {/* Forgot Password Link */}
            {isLogin && !showForgotPassword && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8, duration: 0.5 }}
                className="text-center"
              >
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  type="button"
                  onClick={() => {
                    setShowForgotPassword(true);
                    setErrors({});
                    setShowCredentialsHelp(false);
                  }}
                  disabled={showLoadingState}
                  className="text-orange-600 hover:text-orange-500 font-medium transition-colors disabled:opacity-50 text-sm"
                >
                  Forgot your password?
                </motion.button>
              </motion.div>
            )}

            {/* Back to Login from Forgot Password */}
            {showForgotPassword && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8, duration: 0.5 }}
                className="text-center"
              >
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  type="button"
                  onClick={() => {
                    setShowForgotPassword(false);
                    setResetEmailSent(false);
                    setErrors({});
                  }}
                  disabled={showLoadingState}
                  className="text-orange-600 hover:text-orange-500 font-medium transition-colors disabled:opacity-50 text-sm flex items-center justify-center space-x-1"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Back to Sign In</span>
                </motion.button>
              </motion.div>
            )}
          </form>

          {/* Social Login - Only show for login/signup, not forgot password */}
          {!showForgotPassword && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8, duration: 0.5 }}
              className="mt-6"
            >
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white text-gray-500">Or continue with</span>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleSocialLogin('google')}
                  disabled={showLoadingState}
                  className="w-full inline-flex justify-center py-2 px-4 border border-gray-300 rounded-lg shadow-sm bg-white/70 backdrop-blur-sm text-sm font-medium text-gray-500 hover:bg-white/90 transition-all duration-200 disabled:opacity-50"
                >
                  <span>Google</span>
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleSocialLogin('facebook')}
                  disabled={showLoadingState}
                  className="w-full inline-flex justify-center py-2 px-4 border border-gray-300 rounded-lg shadow-sm bg-white/70 backdrop-blur-sm text-sm font-medium text-gray-500 hover:bg-white/90 transition-all duration-200 disabled:opacity-50"
                >
                  <span>Facebook</span>
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* Emergency Guest Access - Only show for login, not signup or forgot password */}
          {isLogin && !showForgotPassword && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.9, duration: 0.5 }}
              className="mt-6 p-4 bg-gradient-to-r from-warning-50/80 to-warning-100/80 border border-warning-200 rounded-lg backdrop-blur-sm"
            >
              <h3 className="text-sm font-medium text-warning-800 mb-2">Emergency Access</h3>
              <p className="text-sm text-warning-700 mb-3">
                Need immediate help? Access our platform without creating an account.
              </p>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleGuestAccess}
                disabled={showLoadingState}
                className="w-full bg-gradient-to-r from-warning-500 to-warning-600 hover:from-warning-600 hover:to-warning-700 text-white py-2 px-4 rounded-lg font-medium transition-all duration-200 shadow-lg disabled:opacity-50"
              >
                Continue as Guest
              </motion.button>
            </motion.div>
          )}

          {/* Toggle Auth Mode - Only show when not in forgot password mode */}
          {!showForgotPassword && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1, duration: 0.5 }}
              className="mt-6 text-center"
            >
              <motion.button
                whileHover={{ scale: 1.05 }}
                onClick={() => {
                  if (showLoadingState) return;
                  setIsLogin(!isLogin);
                  resetForm();
                }}
                disabled={showLoadingState}
                className="text-orange-600 hover:text-orange-500 font-medium transition-colors disabled:opacity-50"
              >
                {isLogin 
                  ? "Don't have an account? Sign up" 
                  : "Already have an account? Sign in"
                }
              </motion.button>
            </motion.div>
          )}

          {/* Account Creation Suggestion for User Already Exists */}
          {userAlreadyExists && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg"
            >
              <p className="text-sm text-blue-700 mb-2">
                Account already exists with this email
              </p>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={switchToSignIn}
                className="text-sm bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600 transition-colors"
              >
                Sign In Instead
              </motion.button>
            </motion.div>
          )}
        </motion.div>

        {/* Back to Home */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.1, duration: 0.5 }}
          className="text-center"
        >
          <Link to="/" className="text-gray-600 hover:text-gray-900 transition-colors">
            ← Back to Home
          </Link>
        </motion.div>
      </div>

      {/* AI Verification Modal */}
      <AIVerification
        isOpen={showVerification}
        onClose={() => setShowVerification(false)}
        onVerificationComplete={handleVerificationComplete}
        verificationType={verificationType}
      />
    </div>
  );
};

export default AuthPage;