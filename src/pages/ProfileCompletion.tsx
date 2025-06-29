import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  User, 
  MapPin, 
  Phone, 
  Shield, 
  Heart, 
  Camera, 
  ChevronRight,
  CheckCircle,
  AlertCircle,
  ArrowLeft,
  Save,
  Loader
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { useLocation } from '../contexts/LocationContext';
import Header from '../components/Header';
import AnimatedText from '../components/AnimatedText';
import BackgroundElements from '../components/BackgroundElements';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabase';

interface ProfileData {
  name: string;
  phone: string;
  bio: string;
  location: string;
  emergency_contact: string;
  role: 'helper' | 'requester' | 'both';
  interests: string[];
  availability: string;
  skills: string[];
  profilePicture: File | null;
}

const ProfileCompletion: React.FC = () => {
  const { user, profile, updateProfile, isLoading: authLoading } = useAuth();
  const { location, requestLocation, isLoading: locationLoading } = useLocation();
  const navigate = useNavigate();
  
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPageLoading, setIsPageLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(null);
  const [profileData, setProfileData] = useState<ProfileData>({
    name: '',
    phone: '',
    bio: '',
    location: '',
    emergency_contact: '',
    role: 'both',
    interests: [],
    availability: 'flexible',
    skills: [],
    profilePicture: null
  });

  const totalSteps = 5;

  // Initialize profile data when user and profile are loaded
  useEffect(() => {
    if (!authLoading && user) {
      setProfileData({
        name: profile?.name || '',
        phone: profile?.phone || '',
        bio: profile?.bio || '',
        location: profile?.location || '',
        emergency_contact: profile?.emergency_contact || '',
        role: profile?.role || 'both',
        interests: [],
        availability: 'flexible',
        skills: [],
        profilePicture: null
      });

      // Set profile image URL if available
      if (profile?.profile_picture_url) {
        setProfileImageUrl(profile.profile_picture_url);
      }

      setIsPageLoading(false);
    }
  }, [user, profile, authLoading]);

  // Handle authentication and navigation
  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        navigate('/auth');
        return;
      }

      // Check if profile is already complete
      if (profile && profile.name && profile.location && profile.phone && profile.emergency_contact) {
        navigate('/dashboard');
        return;
      }
    }
  }, [user, profile, authLoading, navigate]);

  // Update location when detected
  useEffect(() => {
    if (location) {
      setProfileData(prev => ({
        ...prev,
        location: location.address || `${location.latitude}, ${location.longitude}`
      }));
    }
  }, [location]);

  const steps = [
    {
      id: 1,
      title: 'Basic Information',
      description: 'Tell us about yourself',
      icon: User,
      fields: ['name', 'phone', 'bio']
    },
    {
      id: 2,
      title: 'Location & Contact',
      description: 'Help us connect you with nearby community members',
      icon: MapPin,
      fields: ['location', 'emergency_contact']
    },
    {
      id: 3,
      title: 'Your Role',
      description: 'How would you like to participate in the community?',
      icon: Heart,
      fields: ['role']
    },
    {
      id: 4,
      title: 'Skills & Interests',
      description: 'What can you help with or what interests you?',
      icon: Shield,
      fields: ['skills', 'interests', 'availability']
    },
    {
      id: 5,
      title: 'Profile Picture',
      description: 'Add a photo to help others recognize you',
      icon: Camera,
      fields: ['profilePicture']
    }
  ];

  const interestOptions = [
    'Emergency Response', 'Medical Assistance', 'Elderly Care', 'Child Care',
    'Food & Groceries', 'Transportation', 'Home Repairs', 'Technology Help',
    'Education & Tutoring', 'Pet Care', 'Mental Health Support', 'Community Events'
  ];

  const skillOptions = [
    'First Aid', 'CPR Certified', 'Medical Professional', 'Counseling',
    'Driving', 'Cooking', 'Handyman', 'IT Support', 'Teaching',
    'Translation', 'Legal Advice', 'Financial Planning'
  ];

  const handleNext = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    } else {
      handleSubmit();
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async () => {
    try {
      setIsSubmitting(true);
      setError(null);

      console.log('Updating profile with data:', {
        name: profileData.name,
        phone: profileData.phone,
        bio: profileData.bio,
        location: profileData.location,
        emergency_contact: profileData.emergency_contact,
      });

      // Prepare profile updates
      const updates: any = {
        name: profileData.name.trim(),
        phone: profileData.phone.trim(),
        bio: profileData.bio.trim(),
        location: profileData.location.trim(),
        emergency_contact: profileData.emergency_contact.trim(),
      };
      
      // Handle profile picture upload if there's one
      if (profileData.profilePicture) {
        const file = profileData.profilePicture;
        const fileExt = file.name.split('.').pop();
        const fileName = `${user?.id}-${Date.now()}.${fileExt}`;
        const filePath = `profile-pictures/${fileName}`;
        
        // Upload the file to Supabase Storage
        const { error: uploadError } = await supabase.storage
          .from('user-uploads')
          .upload(filePath, file);
          
        if (uploadError) {
          throw new Error(`Error uploading profile picture: ${uploadError.message}`);
        }
        
        // Get the public URL
        const { data: { publicUrl } } = supabase.storage
          .from('user-uploads')
          .getPublicUrl(filePath);
          
        // Add the profile picture URL to the updates
        updates.profile_picture_url = publicUrl;
      }

      // Update the profile in the database
      await updateProfile(updates);

      console.log('Profile updated successfully');

      // Show success message
      alert('✅ Profile completed successfully! Welcome to Ray of Hope community.');
      
      // Navigate to dashboard
      navigate('/dashboard');
    } catch (error: any) {
      console.error('Error updating profile:', error);
      setError(error.message || 'Failed to update profile. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isStepValid = () => {
    switch (currentStep) {
      case 1:
        return profileData.name.trim() && profileData.phone.trim();
      case 2:
        return profileData.location.trim() && profileData.emergency_contact.trim();
      case 3:
        return profileData.role;
      case 4:
        return profileData.interests.length > 0 || profileData.skills.length > 0;
      case 5:
        return true; // Profile picture is optional
      default:
        return false;
    }
  };

  const handleLocationRequest = async () => {
    try {
      await requestLocation();
    } catch (error) {
      console.error('Location request failed:', error);
    }
  };

  const handleProfilePictureChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert('Please select a valid image file');
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('Image size should be less than 5MB');
        return;
      }

      setProfileData({ ...profileData, profilePicture: file });
      
      // Create a preview URL
      const previewUrl = URL.createObjectURL(file);
      setProfileImageUrl(previewUrl);
    }
  };

  const toggleArrayItem = (array: string[], item: string, setter: (items: string[]) => void) => {
    if (array.includes(item)) {
      setter(array.filter(i => i !== item));
    } else {
      setter([...array, item]);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const renderProfilePicture = () => {
    if (profileImageUrl) {
      return (
        <img 
          src={profileImageUrl} 
          alt="Profile" 
          className="w-full h-full rounded-full object-cover"
          onError={(e) => {
            console.error('Failed to load profile image:', e);
            setProfileImageUrl(null);
          }}
        />
      );
    }

    // Fallback to initials
    return (
      <div className="w-full h-full flex items-center justify-center text-white text-4xl font-bold">
        {getInitials(profileData.name || 'User')}
      </div>
    );
  };

  // Show loading while authentication is being checked or page is initializing
  if (authLoading || isPageLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="lg" />
          <p className="mt-4 text-gray-600">Loading your profile...</p>
        </div>
      </div>
    );
  }

  // Don't render if user is not authenticated (will be redirected)
  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen relative">
      <BackgroundElements variant="auth" />
      <Header />
      
      <div className="pt-24 pb-12 relative z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header Section */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-12"
          >
            <AnimatedText
              text="Complete Your Profile"
              className="text-4xl md:text-5xl font-bold text-gray-900 mb-4"
              animationType="fadeUp"
            />
            <AnimatedText
              text="Help us create a stronger community by sharing a bit more about yourself. This information helps us connect you with the right people and opportunities to help or receive assistance."
              className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed"
              animationType="fadeUp"
              delay={0.2}
            />
          </motion.div>

          {/* Error Message */}
          {error && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-2 text-red-700"
            >
              <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0" />
              <span className="text-sm">{error}</span>
            </motion.div>
          )}

          {/* Progress Indicator */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="mb-12"
          >
            <div className="flex items-center justify-between mb-4">
              {steps.map((step, index) => {
                const Icon = step.icon;
                return (
                  <div key={step.id} className="flex items-center">
                    <div className={`relative flex flex-col items-center ${index < steps.length - 1 ? 'flex-1' : ''}`}>
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center font-semibold transition-all duration-300 ${
                        currentStep > step.id 
                          ? 'bg-green-500 text-white shadow-lg' 
                          : currentStep === step.id
                          ? 'bg-orange-500 text-white shadow-lg scale-110'
                          : 'bg-gray-200 text-gray-600'
                      }`}>
                        {currentStep > step.id ? <CheckCircle className="h-6 w-6" /> : <Icon className="h-6 w-6" />}
                      </div>
                      <div className="mt-2 text-center">
                        <div className={`text-sm font-medium ${
                          currentStep >= step.id ? 'text-gray-900' : 'text-gray-500'
                        }`}>
                          {step.title}
                        </div>
                      </div>
                    </div>
                    {index < steps.length - 1 && (
                      <div className={`flex-1 h-1 mx-4 transition-all duration-300 ${
                        currentStep > step.id ? 'bg-green-500' : 'bg-gray-200'
                      }`} />
                    )}
                  </div>
                );
              })}
            </div>
            <div className="text-center">
              <span className="text-sm text-gray-600">
                Step {currentStep} of {totalSteps}: {steps[currentStep - 1].description}
              </span>
            </div>
          </motion.div>

          {/* Form Content */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg p-8 border border-gray-100"
          >
            <AnimatePresence mode="wait">
              {/* Step 1: Basic Information */}
              {currentStep === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-6"
                >
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={profileData.name}
                      onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white/70 backdrop-blur-sm"
                      placeholder="Enter your full name"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      value={profileData.phone}
                      onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white/70 backdrop-blur-sm"
                      placeholder="+91 98765 43210"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Bio (Optional)
                    </label>
                    <textarea
                      value={profileData.bio}
                      onChange={(e) => setProfileData({ ...profileData, bio: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none bg-white/70 backdrop-blur-sm"
                      rows={4}
                      placeholder="Tell us a bit about yourself, your interests, or what motivates you to help others..."
                    />
                  </div>
                </motion.div>
              )}

              {/* Step 2: Location & Contact */}
              {currentStep === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-6"
                >
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Location *
                    </label>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-3">
                        <button
                          type="button"
                          onClick={handleLocationRequest}
                          disabled={locationLoading}
                          className="flex items-center space-x-2 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors disabled:opacity-50"
                        >
                          {locationLoading ? (
                            <Loader className="h-5 w-5 animate-spin" />
                          ) : (
                            <MapPin className="h-5 w-5" />
                          )}
                          <span>Use Current Location</span>
                        </button>
                        {location && (
                          <span className="text-sm text-green-600 flex items-center space-x-1">
                            <CheckCircle className="h-4 w-4" />
                            <span>Location detected</span>
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        value={profileData.location}
                        onChange={(e) => setProfileData({ ...profileData, location: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white/70 backdrop-blur-sm"
                        placeholder="Enter your city, state (e.g., Mumbai, Maharashtra)"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Emergency Contact *
                    </label>
                    <input
                      type="tel"
                      value={profileData.emergency_contact}
                      onChange={(e) => setProfileData({ ...profileData, emergency_contact: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white/70 backdrop-blur-sm"
                      placeholder="+91 98765 43210"
                      required
                    />
                    <p className="mt-2 text-sm text-gray-500">
                      This person will be contacted in case of emergencies
                    </p>
                  </div>
                </motion.div>
              )}

              {/* Step 3: Role Selection */}
              {currentStep === 3 && (
                <motion.div
                  key="step3"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-6"
                >
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-4">
                      How would you like to participate in the Ray of Hope community? *
                    </label>
                    <div className="space-y-4">
                      {[
                        {
                          value: 'both',
                          title: 'Both Helper & Requester',
                          description: 'I want to help others and may also need help sometimes',
                          icon: Heart,
                          color: 'bg-purple-500'
                        },
                        {
                          value: 'helper',
                          title: 'Primarily a Helper',
                          description: 'I want to focus on helping others in my community',
                          icon: Shield,
                          color: 'bg-green-500'
                        },
                        {
                          value: 'requester',
                          title: 'Primarily a Requester',
                          description: 'I may need help from time to time',
                          icon: User,
                          color: 'bg-blue-500'
                        }
                      ].map((option) => {
                        const Icon = option.icon;
                        return (
                          <motion.label
                            key={option.value}
                            whileHover={{ scale: 1.02 }}
                            className={`flex items-center space-x-4 p-4 border-2 rounded-lg cursor-pointer transition-all ${
                              profileData.role === option.value
                                ? 'border-orange-500 bg-orange-50/80'
                                : 'border-gray-200 hover:border-orange-300 bg-white/70'
                            }`}
                          >
                            <input
                              type="radio"
                              name="role"
                              value={option.value}
                              checked={profileData.role === option.value}
                              onChange={(e) => setProfileData({ ...profileData, role: e.target.value as any })}
                              className="sr-only"
                            />
                            <div className={`${option.color} p-3 rounded-lg`}>
                              <Icon className="h-6 w-6 text-white" />
                            </div>
                            <div className="flex-1">
                              <h3 className="font-semibold text-gray-900">{option.title}</h3>
                              <p className="text-sm text-gray-600">{option.description}</p>
                            </div>
                            {profileData.role === option.value && (
                              <CheckCircle className="h-6 w-6 text-orange-500" />
                            )}
                          </motion.label>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Step 4: Skills & Interests */}
              {currentStep === 4 && (
                <motion.div
                  key="step4"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-6"
                >
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-3">
                      What are your interests? (Select all that apply)
                    </label>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {interestOptions.map((interest) => (
                        <motion.button
                          key={interest}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          type="button"
                          onClick={() => toggleArrayItem(
                            profileData.interests, 
                            interest, 
                            (items) => setProfileData({ ...profileData, interests: items })
                          )}
                          className={`p-3 text-sm font-medium rounded-lg border-2 transition-all ${
                            profileData.interests.includes(interest)
                              ? 'border-orange-500 bg-orange-50 text-orange-700'
                              : 'border-gray-200 bg-white/70 text-gray-700 hover:border-orange-300'
                          }`}
                        >
                          {interest}
                        </motion.button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-3">
                      What skills do you have? (Select all that apply)
                    </label>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {skillOptions.map((skill) => (
                        <motion.button
                          key={skill}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          type="button"
                          onClick={() => toggleArrayItem(
                            profileData.skills, 
                            skill, 
                            (items) => setProfileData({ ...profileData, skills: items })
                          )}
                          className={`p-3 text-sm font-medium rounded-lg border-2 transition-all ${
                            profileData.skills.includes(skill)
                              ? 'border-green-500 bg-green-50 text-green-700'
                              : 'border-gray-200 bg-white/70 text-gray-700 hover:border-green-300'
                          }`}
                        >
                          {skill}
                        </motion.button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-3">
                      When are you typically available to help?
                    </label>
                    <div className="space-y-2">
                      {[
                        { value: 'flexible', label: 'Flexible - I can help when needed' },
                        { value: 'weekdays', label: 'Weekdays only' },
                        { value: 'weekends', label: 'Weekends only' },
                        { value: 'evenings', label: 'Evenings after work' },
                        { value: 'emergency', label: 'Emergency situations only' }
                      ].map((option) => (
                        <label key={option.value} className="flex items-center space-x-3 cursor-pointer">
                          <input
                            type="radio"
                            name="availability"
                            value={option.value}
                            checked={profileData.availability === option.value}
                            onChange={(e) => setProfileData({ ...profileData, availability: e.target.value })}
                            className="text-orange-500 focus:ring-orange-500"
                          />
                          <span className="text-gray-700">{option.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Step 5: Profile Picture */}
              {currentStep === 5 && (
                <motion.div
                  key="step5"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-6"
                >
                  <div className="text-center">
                    <div className="mb-6">
                      <div className="w-32 h-32 mx-auto bg-gradient-to-br from-orange-400 to-yellow-500 rounded-full flex items-center justify-center shadow-lg mb-4 overflow-hidden">
                        {renderProfilePicture()}
                      </div>
                      
                      <label className="inline-flex items-center space-x-2 bg-orange-500 text-white px-6 py-3 rounded-lg cursor-pointer hover:bg-orange-600 transition-colors">
                        <Camera className="h-5 w-5" />
                        <span>Choose Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleProfilePictureChange}
                          className="hidden"
                        />
                      </label>
                    </div>
                    
                    <div className="bg-blue-50/80 backdrop-blur-sm p-4 rounded-lg">
                      <p className="text-sm text-blue-700">
                        Adding a profile picture helps build trust in the community and makes it easier for others to recognize you when providing or receiving help.
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Navigation Buttons */}
            <div className="flex justify-between pt-8 border-t border-gray-200 mt-8">
              <button
                type="button"
                onClick={handleBack}
                disabled={currentStep === 1}
                className="flex items-center space-x-2 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ArrowLeft className="h-5 w-5" />
                <span>Back</span>
              </button>

              <button
                type="button"
                onClick={handleNext}
                disabled={!isStepValid() || isSubmitting}
                className="flex items-center space-x-2 px-6 py-3 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <Loader className="h-5 w-5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : currentStep === totalSteps ? (
                  <>
                    <Save className="h-5 w-5" />
                    <span>Complete Profile</span>
                  </>
                ) : (
                  <>
                    <span>Next</span>
                    <ChevronRight className="h-5 w-5" />
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default ProfileCompletion;