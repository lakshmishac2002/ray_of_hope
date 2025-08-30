import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  User,
  Camera,
  Edit3,
  Save,
  X,
  Heart,
  Clock,
  MapPin,
  Phone,
  Mail,
  Shield,
  Bell,
  Eye,
  EyeOff,
  Award,
  TrendingUp,
  Calendar,
  Settings,
  LogOut,
  AlertCircle,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../contexts/AuthContext";
import Header from "../components/Header";
import ViewportAnimation from "../components/ViewportAnimation";
import StatusBadge from "../components/StatusBadge";
import BackgroundElements from "../components/BackgroundElements";
import LoadingSpinner from "../components/LoadingSpinner";
import { uploadProfilePicture } from "../lib/supabase";

interface UserActivity {
  id: string;
  type: "help_given" | "help_received" | "milestone";
  title: string;
  description: string;
  date: string;
  location: string;
  status: "completed" | "in-progress" | "pending";
}

interface UserStats {
  helpGiven: number;
  helpReceived: number;
  responseTime: string;
  rating: number;
  joinDate: string;
}

const UserProfile: React.FC = () => {
  const { user, profile, updateProfile, signOut } = useAuth();
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [profileData, setProfileData] = useState({
    name: profile?.name || "",
    phone: profile?.phone || "",
    bio:
      profile?.bio ||
      "Passionate about helping my community and making a positive impact.",
    location: profile?.location || "Mumbai, Maharashtra",
    emergency_contact: profile?.emergency_contact || "+91 98765 43210",
    profilePicture: null as File | null,
  });
  const [activities, setActivities] = useState<UserActivity[]>([]);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [notifications, setNotifications] = useState({
    helpRequests: true,
    emergencyAlerts: true,
    communityUpdates: false,
    emailNotifications: true,
  });
  const [privacy, setPrivacy] = useState({
    showProfile: true,
    showActivity: false,
    showLocation: true,
    showContact: false,
  });

  // Mock data
  const mockActivities: UserActivity[] = [
    {
      id: "1",
      type: "help_given",
      title: "Helped with Medical Emergency",
      description: "Provided first aid assistance to elderly person",
      date: "2024-01-15",
      location: "Bandra, Mumbai",
      status: "completed",
    },
    {
      id: "2",
      type: "help_received",
      title: "Received Grocery Assistance",
      description: "Community member helped with weekly groceries",
      date: "2024-01-10",
      location: "Andheri, Mumbai",
      status: "completed",
    },
    {
      id: "3",
      type: "milestone",
      title: "Verified Helper Badge Earned",
      description: "Completed identity verification and background check",
      date: "2024-01-05",
      location: "Mumbai, Maharashtra",
      status: "completed",
    },
    {
      id: "4",
      type: "help_given",
      title: "Community Kitchen Volunteer",
      description: "Helped serve meals at local community kitchen",
      date: "2024-01-03",
      location: "Dharavi, Mumbai",
      status: "completed",
    },
  ];

  const mockStats: UserStats = {
    helpGiven: 23,
    helpReceived: 7,
    responseTime: "4.2 min",
    rating: 4.8,
    joinDate: "2023-12-01",
  };

  useEffect(() => {
    if (!user) {
      navigate("/auth");
      return;
    }

    // Update form data when profile changes
    if (profile) {
      setProfileData({
        name: profile.name || "",
        phone: profile.phone || "",
        bio:
          profile.bio ||
          "Passionate about helping my community and making a positive impact.",
        location: profile.location || "Mumbai, Maharashtra",
        emergency_contact: profile.emergency_contact || "+91 98765 43210",
        profilePicture: null,
      });

      // Set profile image URL if available
      if (profile.profile_picture_url) {
        setProfileImageUrl(profile.profile_picture_url);
      }
    }

    // Simulate API calls
    setActivities(mockActivities);
    setStats(mockStats);
  }, [user, profile, navigate]);

  const handleSave = async () => {
    try {
      setIsSaving(true);
      setUploadError(null);

      // Prepare profile updates
      const updates: any = {
        name: profileData.name,
        phone: profileData.phone,
        bio: profileData.bio,
        location: profileData.location,
        emergency_contact: profileData.emergency_contact,
      };

      // Handle profile picture upload if there's a new one
      if (profileData.profilePicture && user?.id) {
        try {
          const result = await uploadProfilePicture(
            user.id,
            profileData.profilePicture
          );
          updates.profile_picture_url = result.publicUrl;
          setProfileImageUrl(result.publicUrl);
        } catch (uploadError: any) {
          console.error("Profile picture upload failed:", uploadError);
          setUploadError(uploadError.message);

          // Continue with profile update even if image upload fails
          console.log("Continuing with profile update without image...");
        }
      }

      // Update profile in database
      await updateProfile(updates);

      setIsEditing(false);

      // Show success message if there was an upload error but profile was saved
      if (uploadError) {
        alert(
          "Profile updated successfully, but profile picture upload failed. You can try uploading the image again later."
        );
      }
    } catch (error: any) {
      console.error("Failed to update profile:", error);
      alert(`Failed to update profile: ${error.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleProfilePictureChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (file) {
      // Clear any previous upload errors
      setUploadError(null);

      // Validate file type
      if (!file.type.startsWith("image/")) {
        setUploadError("Please select a valid image file");
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setUploadError("Image size should be less than 5MB");
        return;
      }

      setProfileData({ ...profileData, profilePicture: file });

      // Create a preview URL
      const previewUrl = URL.createObjectURL(file);
      setProfileImageUrl(previewUrl);
    }
  };

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      console.log("Starting logout process...");

      // Use the optimized signOut function
      await signOut();
      console.log("Logout successful, navigating to home...");

      // Navigate to home page
      navigate("/", { replace: true });
    } catch (error: any) {
      console.error("Logout error:", error);

      // Even if logout fails, clear local state and redirect
      alert(
        "Logout encountered an issue, but you will be redirected to the home page."
      );
      navigate("/", { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "help_given":
        return Heart;
      case "help_received":
        return User;
      case "milestone":
        return Award;
      default:
        return Clock;
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case "help_given":
        return "text-green-600 bg-green-100";
      case "help_received":
        return "text-blue-600 bg-blue-100";
      case "milestone":
        return "text-purple-600 bg-purple-100";
      default:
        return "text-gray-600 bg-gray-100";
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((word) => word.charAt(0))
      .join("")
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
            console.error("Failed to load profile image:", e);
            setProfileImageUrl(null);
          }}
        />
      );
    }

    // Fallback to initials
    return (
      <div className="w-full h-full flex items-center justify-center text-white text-4xl font-bold">
        {getInitials(profileData.name || "User")}
      </div>
    );
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen relative">
      <BackgroundElements variant="default" />
      <Header />

      <div className="pt-24 pb-12 relative z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Profile Header */}
          <ViewportAnimation animationType="fadeUp">
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg p-8 mb-8 border border-gray-100">
              <div className="flex flex-col md:flex-row items-start md:items-center space-y-6 md:space-y-0 md:space-x-8">
                {/* Profile Picture */}
                <div className="relative">
                  <div className="w-32 h-32 bg-gradient-to-br from-orange-400 to-yellow-500 rounded-full flex items-center justify-center shadow-lg overflow-hidden">
                    {renderProfilePicture()}
                  </div>
                  {isEditing && (
                    <label className="absolute bottom-0 right-0 bg-orange-500 text-white p-2 rounded-full cursor-pointer hover:bg-orange-600 transition-colors shadow-lg">
                      <Camera className="h-4 w-4" />
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleProfilePictureChange}
                        className="hidden"
                      />
                    </label>
                  )}

                  {/* Upload Error Display */}
                  {uploadError && (
                    <div className="absolute top-full left-0 mt-2 p-2 bg-red-100 border border-red-300 rounded-lg text-red-700 text-xs max-w-xs">
                      <div className="flex items-center space-x-1">
                        <AlertCircle className="h-3 w-3 flex-shrink-0" />
                        <span>{uploadError}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Profile Info */}
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      {isEditing ? (
                        <input
                          type="text"
                          value={profileData.name}
                          onChange={(e) =>
                            setProfileData({
                              ...profileData,
                              name: e.target.value,
                            })
                          }
                          className="text-3xl font-bold text-gray-900 bg-white/70 border-b-2 border-orange-300 focus:border-orange-500 outline-none rounded px-2 py-1"
                        />
                      ) : (
                        <h1 className="text-3xl font-bold text-gray-900">
                          {profileData.name}
                        </h1>
                      )}
                      <div className="flex items-center space-x-4 mt-2">
                        <span className="flex items-center space-x-1 text-gray-600">
                          <MapPin className="h-4 w-4" />
                          <span>{profileData.location}</span>
                        </span>
                        <span className="flex items-center space-x-1 text-yellow-600">
                          <Award className="h-4 w-4" />
                          <span>Verified Helper</span>
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      {isEditing ? (
                        <>
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={handleSave}
                            disabled={isSaving}
                            className="bg-green-500 text-white p-2 rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50 flex items-center space-x-2"
                          >
                            {isSaving ? (
                              <LoadingSpinner size="sm" color="white" />
                            ) : (
                              <Save className="h-5 w-5" />
                            )}
                          </motion.button>
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => {
                              setIsEditing(false);
                              setUploadError(null);
                              // Reset form data
                              setProfileData({
                                name: profile?.name || "",
                                phone: profile?.phone || "",
                                bio:
                                  profile?.bio ||
                                  "Passionate about helping my community and making a positive impact.",
                                location:
                                  profile?.location || "Mumbai, Maharashtra",
                                emergency_contact:
                                  profile?.emergency_contact ||
                                  "+91 98765 43210",
                                profilePicture: null,
                              });
                              // Reset profile image URL
                              if (profile?.profile_picture_url) {
                                setProfileImageUrl(profile.profile_picture_url);
                              } else {
                                setProfileImageUrl(null);
                              }
                            }}
                            className="bg-gray-500 text-white p-2 rounded-lg hover:bg-gray-600 transition-colors"
                          >
                            <X className="h-5 w-5" />
                          </motion.button>
                        </>
                      ) : (
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => setIsEditing(true)}
                          className="bg-orange-500 text-white p-2 rounded-lg hover:bg-orange-600 transition-colors"
                        >
                          <Edit3 className="h-5 w-5" />
                        </motion.button>
                      )}
                    </div>
                  </div>

                  {isEditing ? (
                    <textarea
                      value={profileData.bio}
                      onChange={(e) =>
                        setProfileData({ ...profileData, bio: e.target.value })
                      }
                      className="w-full text-gray-600 bg-white/70 border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none"
                      rows={3}
                    />
                  ) : (
                    <p className="text-gray-600 mb-4">{profileData.bio}</p>
                  )}

                  {/* Quick Stats */}
                  {stats && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-green-600">
                          {stats.helpGiven}
                        </div>
                        <div className="text-sm text-gray-600">Help Given</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-blue-600">
                          {stats.helpReceived}
                        </div>
                        <div className="text-sm text-gray-600">
                          Help Received
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-purple-600">
                          {stats.rating}
                        </div>
                        <div className="text-sm text-gray-600">Rating</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-orange-600">
                          {stats.responseTime}
                        </div>
                        <div className="text-sm text-gray-600">
                          Avg Response
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </ViewportAnimation>

          {/* Tab Navigation */}
          <ViewportAnimation animationType="slideUp" delay={0.2}>
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg mb-8 border border-gray-100">
              <div className="border-b border-gray-200">
                <nav className="flex space-x-8 px-8">
                  {[
                    { id: "overview", label: "Overview", icon: User },
                    { id: "activity", label: "Activity History", icon: Clock },
                    { id: "settings", label: "Settings", icon: Settings },
                    { id: "privacy", label: "Privacy", icon: Shield },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center space-x-2 py-4 border-b-2 font-medium transition-colors ${
                          activeTab === tab.id
                            ? "border-orange-500 text-orange-600"
                            : "border-transparent text-gray-500 hover:text-gray-700"
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className="p-8">
                <AnimatePresence mode="wait">
                  {/* Overview Tab */}
                  {activeTab === "overview" && (
                    <motion.div
                      key="overview"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.3 }}
                    >
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {/* Contact Information */}
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900 mb-4">
                            Contact Information
                          </h3>
                          <div className="space-y-4">
                            <div className="flex items-center space-x-3">
                              <Mail className="h-5 w-5 text-gray-400" />
                              <span className="text-gray-700">
                                {user.email}
                              </span>
                            </div>
                            <div className="flex items-center space-x-3">
                              <Phone className="h-5 w-5 text-gray-400" />
                              {isEditing ? (
                                <input
                                  type="tel"
                                  value={profileData.phone}
                                  onChange={(e) =>
                                    setProfileData({
                                      ...profileData,
                                      phone: e.target.value,
                                    })
                                  }
                                  className="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white/70"
                                  placeholder="Enter phone number"
                                />
                              ) : (
                                <span className="text-gray-700">
                                  {profileData.phone || "Not provided"}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center space-x-3">
                              <MapPin className="h-5 w-5 text-gray-400" />
                              {isEditing ? (
                                <input
                                  type="text"
                                  value={profileData.location}
                                  onChange={(e) =>
                                    setProfileData({
                                      ...profileData,
                                      location: e.target.value,
                                    })
                                  }
                                  className="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white/70"
                                  placeholder="Enter location"
                                />
                              ) : (
                                <span className="text-gray-700">
                                  {profileData.location}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Emergency Contact */}
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900 mb-4">
                            Emergency Contact
                          </h3>
                          <div className="space-y-4">
                            <div className="flex items-center space-x-3">
                              <Shield className="h-5 w-5 text-red-500" />
                              {isEditing ? (
                                <input
                                  type="tel"
                                  value={profileData.emergency_contact}
                                  onChange={(e) =>
                                    setProfileData({
                                      ...profileData,
                                      emergency_contact: e.target.value,
                                    })
                                  }
                                  className="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white/70"
                                  placeholder="Enter emergency contact"
                                />
                              ) : (
                                <span className="text-gray-700">
                                  {profileData.emergency_contact}
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-gray-500">
                              This contact will be notified in case of
                              emergencies
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Logout Button */}
                      <div className="mt-8 pt-8 border-t border-gray-200">
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={handleLogout}
                          disabled={isLoggingOut}
                          className="bg-red-500 hover:bg-red-600 disabled:bg-red-300 text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center space-x-2 disabled:cursor-not-allowed"
                        >
                          {isLoggingOut ? (
                            <>
                              <LoadingSpinner size="sm" color="white" />
                              <span>Signing Out...</span>
                            </>
                          ) : (
                            <>
                              <LogOut className="h-5 w-5" />
                              <span>Sign Out</span>
                            </>
                          )}
                        </motion.button>
                      </div>
                    </motion.div>
                  )}
                  {/* <div className="fixed top-24 right-4 z-40 bg-white dark:bg-gray-900 rounded-full p-2 shadow-lg border border-gray-200 dark:border-gray-700">
                    <img
                      src="/badge_black.png"
                      alt="Powered by Bolt"
                      className="h-16 w-16 dark:hidden"
                    />
                    <img
                      src="/badge_white.png"
                      alt="Powered by Bolt"
                      className="h-16 w-16 hidden dark:block"
                    />
                  </div> */}
                  {/* Activity Tab */}
                  {activeTab === "activity" && (
                    <motion.div
                      key="activity"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.3 }}
                    >
                      <h3 className="text-lg font-semibold text-gray-900 mb-6">
                        Recent Activity
                      </h3>
                      <div className="space-y-6">
                        {activities.map((activity, index) => {
                          const Icon = getActivityIcon(activity.type);
                          return (
                            <motion.div
                              key={activity.id}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: index * 0.1 }}
                              className="flex items-start space-x-4 p-4 bg-gray-50/80 backdrop-blur-sm rounded-lg"
                            >
                              <div
                                className={`p-2 rounded-lg ${getActivityColor(
                                  activity.type
                                )}`}
                              >
                                <Icon className="h-5 w-5" />
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center justify-between mb-2">
                                  <h4 className="font-semibold text-gray-900">
                                    {activity.title}
                                  </h4>
                                  <StatusBadge
                                    status={activity.status}
                                    size="sm"
                                  />
                                </div>
                                <p className="text-gray-600 text-sm mb-2">
                                  {activity.description}
                                </p>
                                <div className="flex items-center space-x-4 text-xs text-gray-500">
                                  <span className="flex items-center space-x-1">
                                    <Calendar className="h-3 w-3" />
                                    <span>
                                      {new Date(
                                        activity.date
                                      ).toLocaleDateString()}
                                    </span>
                                  </span>
                                  <span className="flex items-center space-x-1">
                                    <MapPin className="h-3 w-3" />
                                    <span>{activity.location}</span>
                                  </span>
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}

                  {/* Settings Tab */}
                  {activeTab === "settings" && (
                    <motion.div
                      key="settings"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.3 }}
                    >
                      <h3 className="text-lg font-semibold text-gray-900 mb-6">
                        Notification Settings
                      </h3>
                      <div className="space-y-6">
                        {Object.entries(notifications).map(([key, value]) => (
                          <div
                            key={key}
                            className="flex items-center justify-between p-4 bg-gray-50/80 backdrop-blur-sm rounded-lg"
                          >
                            <div className="flex items-center space-x-3">
                              <Bell className="h-5 w-5 text-gray-400" />
                              <div>
                                <div className="font-medium text-gray-900 capitalize">
                                  {key.replace(/([A-Z])/g, " $1").trim()}
                                </div>
                                <div className="text-sm text-gray-500">
                                  {key === "helpRequests" &&
                                    "Get notified when someone needs help nearby"}
                                  {key === "emergencyAlerts" &&
                                    "Receive emergency alerts in your area"}
                                  {key === "communityUpdates" &&
                                    "Updates about community events and news"}
                                  {key === "emailNotifications" &&
                                    "Receive notifications via email"}
                                </div>
                              </div>
                            </div>
                            <button
                              onClick={() =>
                                setNotifications({
                                  ...notifications,
                                  [key]: !value,
                                })
                              }
                              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                                value ? "bg-orange-500" : "bg-gray-300"
                              }`}
                            >
                              <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                  value ? "translate-x-6" : "translate-x-1"
                                }`}
                              />
                            </button>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}

                  {/* Privacy Tab */}
                  {activeTab === "privacy" && (
                    <motion.div
                      key="privacy"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.3 }}
                    >
                      <h3 className="text-lg font-semibold text-gray-900 mb-6">
                        Privacy Controls
                      </h3>
                      <div className="space-y-6">
                        {Object.entries(privacy).map(([key, value]) => (
                          <div
                            key={key}
                            className="flex items-center justify-between p-4 bg-gray-50/80 backdrop-blur-sm rounded-lg"
                          >
                            <div className="flex items-center space-x-3">
                              {value ? (
                                <Eye className="h-5 w-5 text-green-500" />
                              ) : (
                                <EyeOff className="h-5 w-5 text-gray-400" />
                              )}
                              <div>
                                <div className="font-medium text-gray-900 capitalize">
                                  {key.replace(/([A-Z])/g, " $1").trim()}
                                </div>
                                <div className="text-sm text-gray-500">
                                  {key === "showProfile" &&
                                    "Allow others to view your profile information"}
                                  {key === "showActivity" &&
                                    "Display your activity history to others"}
                                  {key === "showLocation" &&
                                    "Share your location with helpers"}
                                  {key === "showContact" &&
                                    "Allow direct contact from other users"}
                                </div>
                              </div>
                            </div>
                            <button
                              onClick={() =>
                                setPrivacy({ ...privacy, [key]: !value })
                              }
                              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                                value ? "bg-green-500" : "bg-gray-300"
                              }`}
                            >
                              <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                  value ? "translate-x-6" : "translate-x-1"
                                }`}
                              />
                            </button>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </ViewportAnimation>
        </div>
      </div>
    </div>
  );
};

export default UserProfile;
