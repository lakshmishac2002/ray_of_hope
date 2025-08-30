import React, { useState, useEffect } from "react";
import {
  Link,
  useNavigate,
  useLocation as useRouterLocation,
} from "react-router-dom";
import {
  Plus,
  Filter,
  MapPin,
  Clock,
  User,
  MessageCircle,
  Phone,
  Heart,
  AlertTriangle,
  Stethoscope,
  Shield,
  Home,
  Search,
  RefreshCw,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { RealTimeSync } from "../lib/realTimeSync";
import { useRealTimeHelpRequests } from "../hooks/useRealTimeData";
import Header from "../components/Header";
import StatusBadge from "../components/StatusBadge";
import LoadingSpinner from "../components/LoadingSpinner";
import ViewportAnimation from "../components/ViewportAnimation";
import AnimatedText from "../components/AnimatedText";
import AnimatedSunLogo from "../components/AnimatedSunLogo";
import BackgroundElements from "../components/BackgroundElements";

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const routerLocation = useRouterLocation();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedUrgency, setSelectedUrgency] = useState<string>("all");
  const [showFilters, setShowFilters] = useState(false);
  const [isActionInProgress, setIsActionInProgress] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(
    null
  );

  // Get request ID from URL if present
  useEffect(() => {
    const params = new URLSearchParams(routerLocation.search);
    const requestId = params.get("request");
    if (requestId) {
      setSelectedRequestId(requestId);
    }
  }, [routerLocation]);

  // Use the real-time hook to get help requests
  const { requests, isLoading, error, refresh } = useRealTimeHelpRequests({
    category: selectedCategory !== "all" ? selectedCategory : undefined,
    urgency: selectedUrgency !== "all" ? selectedUrgency : undefined,
    searchTerm,
  });

  const categories = [
    { id: "all", label: "All Categories", icon: Heart },
    { id: "emergency", label: "Emergency", icon: AlertTriangle },
    { id: "medical", label: "Medical", icon: Stethoscope },
    { id: "disaster", label: "Disaster", icon: Shield },
    { id: "community", label: "Community", icon: Home },
  ];

  const getCategoryIcon = (category: string) => {
    const categoryMap = {
      emergency: AlertTriangle,
      medical: Stethoscope,
      disaster: Shield,
      community: Home,
    };
    return categoryMap[category as keyof typeof categoryMap] || Heart;
  };

  const getCategoryColor = (category: string) => {
    const colorMap = {
      emergency: "bg-red-500",
      medical: "bg-blue-500",
      disaster: "bg-orange-500",
      community: "bg-green-500",
    };
    return colorMap[category as keyof typeof colorMap] || "bg-gray-500";
  };

  const getUrgencyColor = (urgency: string) => {
    const colors = {
      critical: "bg-red-100 text-red-800",
      high: "bg-orange-100 text-orange-800",
      medium: "bg-yellow-100 text-yellow-800",
      low: "bg-green-100 text-green-800",
    };
    return (
      colors[urgency as keyof typeof colors] || "bg-gray-100 text-gray-800"
    );
  };

  const getTimeAgo = (dateString: string) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInMinutes = Math.floor(
      (now.getTime() - date.getTime()) / (1000 * 60)
    );

    if (diffInMinutes < 1) return "Just now";
    if (diffInMinutes < 60) return `${diffInMinutes} min ago`;

    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24)
      return `${diffInHours} hour${diffInHours > 1 ? "s" : ""} ago`;

    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays} day${diffInDays > 1 ? "s" : ""} ago`;
  };

  const calculateDistance = (
    lat1?: number,
    lng1?: number,
    lat2?: number,
    lng2?: number
  ) => {
    if (!lat1 || !lng1 || !lat2 || !lng2) return "Unknown";

    // Haversine formula for calculating distance
    const R = 6371; // Earth's radius in kilometers
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;

    return distance < 1
      ? `${Math.round(distance * 1000)}m`
      : `${distance.toFixed(1)}km`;
  };

  const handleOfferHelp = async (requestId: string) => {
    if (!user) {
      alert("Please sign in to offer help");
      return;
    }

    try {
      setIsActionInProgress(true);
      console.log("Offering help for request:", requestId);

      const responseData = {
        request_id: requestId,
        helper_id: user.id,
        message:
          "I can help with this request. I am available and ready to assist.",
        status: "pending",
      };

      // Use the real-time sync function to create the response
      const response = await RealTimeSync.createHelpResponse(responseData);
      console.log("Help response created:", response);

      alert(
        "✅ Your offer to help has been sent! The requester will be notified and can contact you through the app."
      );
    } catch (error: any) {
      console.error("Error offering help:", error);

      let errorMessage = "Failed to send help offer. Please try again.";

      if (
        error.message?.includes("duplicate") ||
        error.message?.includes("already exists")
      ) {
        errorMessage = "You have already offered to help with this request.";
      } else if (error.message?.includes("helper_id")) {
        errorMessage = "Authentication error. Please sign in again.";
      }

      alert(`❌ ${errorMessage}`);
    } finally {
      setIsActionInProgress(false);
    }
  };

  const handleCompleteRequest = async (requestId: string) => {
    if (!user) {
      alert("Please sign in to complete this request");
      return;
    }

    try {
      setIsActionInProgress(true);
      console.log("Completing request:", requestId);

      // Use the real-time sync function to complete the request
      const result = await RealTimeSync.completeHelpRequest(
        requestId,
        user.id,
        "Request completed successfully"
      );

      console.log("Request completed:", result);
      alert("✅ Request marked as completed! All helpers have been notified.");
    } catch (error: any) {
      console.error("Error completing request:", error);
      alert(`❌ Failed to complete request: ${error.message}`);
    } finally {
      setIsActionInProgress(false);
    }
  };

  const handleCancelRequest = async (requestId: string) => {
    if (!user) {
      alert("Please sign in to cancel this request");
      return;
    }

    const reason = prompt("Please provide a reason for cancellation:");
    if (reason === null) return; // User clicked cancel on prompt

    try {
      setIsActionInProgress(true);
      console.log("Cancelling request:", requestId);

      // Use the real-time sync function to cancel the request
      const result = await RealTimeSync.cancelHelpRequest(
        requestId,
        user.id,
        reason
      );

      console.log("Request cancelled:", result);
      alert("✅ Request has been cancelled. All helpers have been notified.");
    } catch (error: any) {
      console.error("Error cancelling request:", error);
      alert(`❌ Failed to cancel request: ${error.message}`);
    } finally {
      setIsActionInProgress(false);
    }
  };

  const handleContactRequester = (requestId: string) => {
    // In real app, this would open chat or call
    alert("💬 Opening communication with requester... (Feature coming soon)");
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
      {/* Beautiful Background Elements */}
      <BackgroundElements variant="dashboard" />

      <Header />

      <div className="pt-24 pb-12 relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Ray of Hope Hero Section */}
          <ViewportAnimation animationType="fadeUp">
            <div className="text-center mb-12 relative">
              {/* Background Glow Effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-yellow-100/30 via-orange-100/40 to-yellow-100/30 rounded-3xl blur-3xl -z-10"></div>

              <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-12 shadow-lg border border-orange-100">
                {/* Logo and Title Container */}
                <div className="flex flex-col md:flex-row items-center justify-center space-y-6 md:space-y-0 md:space-x-8 mb-8">
                  <AnimatedSunLogo size="xl" />
                  <div className="text-center md:text-left">
                    <h1
                      className="text-4xl md:text-6xl font-bold leading-tight mb-2"
                      style={{
                        background:
                          "linear-gradient(135deg, #f59e0b 0%, #d97706 25%, #fbbf24 50%, #f59e0b 75%, #d97706 100%)",
                        WebkitBackgroundClip: "text",
                        WebkitTextFillColor: "transparent",
                        backgroundClip: "text",
                        textShadow: "0 4px 8px rgba(0,0,0,0.1)",
                        filter:
                          "drop-shadow(0 2px 4px rgba(251, 191, 36, 0.3))",
                      }}
                    >
                      Ray of Hope
                    </h1>
                    <AnimatedText
                      text="Community Help Feed"
                      className="text-xl md:text-2xl text-gray-600 font-medium"
                      animationType="fadeUp"
                      delay={0.3}
                    />
                  </div>
                </div>

                {/* Subtitle */}
                <AnimatedText
                  text="Connect with helpers in your community. Browse active requests and offer assistance to those in need across India."
                  className="text-lg text-gray-600 max-w-4xl mx-auto leading-relaxed mb-8"
                  animationType="fadeUp"
                  delay={0.5}
                />

                {/* Stats Bar */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <div className="text-center bg-white/90 rounded-2xl p-4 shadow-sm">
                    <div className="text-3xl font-bold text-orange-600">
                      {requests.length}
                    </div>
                    <div className="text-gray-600 font-medium">
                      Active Requests
                    </div>
                  </div>
                  <div className="text-center bg-white/90 rounded-2xl p-4 shadow-sm">
                    <div className="text-3xl font-bold text-green-600">
                      24/7
                    </div>
                    <div className="text-gray-600 font-medium">Available</div>
                  </div>
                  <div className="text-center bg-white/90 rounded-2xl p-4 shadow-sm">
                    <div className="text-3xl font-bold text-blue-600">
                      {"<3min"}
                    </div>
                    <div className="text-gray-600 font-medium">
                      Avg Response
                    </div>
                  </div>
                  <div className="text-center bg-white/90 rounded-2xl p-4 shadow-sm">
                    <div className="text-3xl font-bold text-purple-600">
                      1,247
                    </div>
                    <div className="text-gray-600 font-medium">
                      Active Helpers
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </ViewportAnimation>

          {/* Page Header */}
          <ViewportAnimation animationType="fadeUp" delay={0.2}>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
              <div>
                <AnimatedText
                  text="Live Help Requests"
                  className="text-3xl font-bold text-gray-900"
                  animationType="fadeUp"
                  delay={0.7}
                />
                <p className="text-gray-600 mt-1 text-lg">
                  {requests.length} requests in your area • Real-time updates
                </p>
              </div>
              <div className="flex items-center space-x-4 mt-4 md:mt-0">
                <button
                  onClick={refresh}
                  className="flex items-center space-x-2 px-4 py-2 text-gray-600 hover:text-gray-900 transition-colors"
                  disabled={isLoading}
                >
                  <RefreshCw
                    className={`h-5 w-5 ${isLoading ? "animate-spin" : ""}`}
                  />
                  <span>Refresh</span>
                </button>
                <Link
                  to="/request-help"
                  className="bg-orange-500 hover:bg-orange-600 text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center space-x-2 shadow-lg hover:shadow-xl"
                >
                  <Plus className="h-5 w-5" />
                  <span>Request Help</span>
                </Link>
              </div>
            </div>
          </ViewportAnimation>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Filters Sidebar */}
            <ViewportAnimation animationType="slideLeft" delay={0.4}>
              <div className="lg:col-span-1">
                <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg p-6 sticky top-24 border border-gray-100">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    Filters
                  </h3>

                  {/* Search */}
                  <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Search
                    </label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                      <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white/70 backdrop-blur-sm"
                        placeholder="Search requests..."
                      />
                    </div>
                  </div>

                  {/* Category Filter */}
                  <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Category
                    </label>
                    <div className="space-y-2">
                      {categories.map((category) => {
                        const Icon = category.icon;
                        return (
                          <button
                            key={category.id}
                            onClick={() => setSelectedCategory(category.id)}
                            className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-left transition-colors ${
                              selectedCategory === category.id
                                ? "bg-orange-100 text-orange-700"
                                : "text-gray-700 hover:bg-gray-100"
                            }`}
                          >
                            <Icon className="h-5 w-5" />
                            <span>{category.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Urgency Filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Urgency
                    </label>
                    <select
                      value={selectedUrgency}
                      onChange={(e) => setSelectedUrgency(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white/70 backdrop-blur-sm"
                    >
                      <option value="all">All Urgency Levels</option>
                      <option value="critical">Critical</option>
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>
                </div>
              </div>
            </ViewportAnimation>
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
            {/* Requests Feed */}
            <div className="lg:col-span-3">
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
                  <div className="flex items-center space-x-2">
                    <AlertTriangle className="h-5 w-5 text-red-600" />
                    <span className="text-red-800">{error}</span>
                  </div>
                  <button
                    onClick={refresh}
                    className="mt-2 text-red-600 hover:text-red-700 underline"
                  >
                    Try again
                  </button>
                </div>
              )}

              {isLoading && requests.length === 0 ? (
                <div className="flex justify-center items-center h-64">
                  <LoadingSpinner size="lg" />
                </div>
              ) : requests.length === 0 ? (
                <ViewportAnimation animationType="fadeUp" delay={0.6}>
                  <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg p-12 text-center border border-gray-100">
                    <Heart className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                      No requests found
                    </h3>
                    <p className="text-gray-600 mb-6">
                      {searchTerm ||
                      selectedCategory !== "all" ||
                      selectedUrgency !== "all"
                        ? "Try adjusting your filters to see more requests."
                        : "There are no active help requests in your area right now."}
                    </p>
                    <Link
                      to="/request-help"
                      className="bg-orange-500 hover:bg-orange-600 text-white px-6 py-3 rounded-lg font-medium transition-colors inline-flex items-center space-x-2"
                    >
                      <Plus className="h-5 w-5" />
                      <span>Be the first to request help</span>
                    </Link>
                  </div>
                </ViewportAnimation>
              ) : (
                <div className="space-y-6">
                  {requests.map((request, index) => {
                    const CategoryIcon = getCategoryIcon(request.category);
                    const categoryColor = getCategoryColor(request.category);
                    const helpersCount = request.help_responses?.length || 0;
                    const isMyRequest = request.user_id === user.id;
                    const hasOfferedHelp = request.help_responses?.some(
                      (response) => response.helper_id === user.id
                    );
                    return (
                      <ViewportAnimation
                        key={request.id}
                        animationType="fadeUp"
                        delay={0.6 + index * 0.1}
                      >
                        <div
                          className={`bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg p-6 hover:shadow-xl transition-shadow border border-gray-100 ${
                            selectedRequestId === request.id
                              ? "ring-2 ring-orange-500"
                              : ""
                          }`}
                        >
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-start space-x-4">
                              <div
                                className={`${categoryColor} p-3 rounded-xl`}
                              >
                                <CategoryIcon className="h-6 w-6 text-white" />
                              </div>
                              <div className="flex-1">
                                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                                  {request.title}
                                </h3>
                                <p className="text-gray-600 mb-3 line-clamp-2">
                                  {request.description}
                                </p>
                                <div className="flex items-center space-x-4 text-sm text-gray-500">
                                  <div className="flex items-center space-x-1">
                                    <MapPin className="h-4 w-4" />
                                    <span>
                                      {request.location_address ||
                                        "Location not specified"}
                                      {request.location_lat &&
                                        request.location_lng &&
                                        " • "}
                                      {request.location_lat &&
                                        request.location_lng &&
                                        calculateDistance(
                                          request.location_lat,
                                          request.location_lng,
                                          19.076,
                                          72.8777
                                        )}
                                    </span>
                                  </div>
                                  <div className="flex items-center space-x-1">
                                    <Clock className="h-4 w-4" />
                                    <span>
                                      {getTimeAgo(request.created_at)}
                                    </span>
                                  </div>
                                  {!request.is_anonymous &&
                                    request.user_profiles && (
                                      <div className="flex items-center space-x-1">
                                        <User className="h-4 w-4" />
                                        <span>
                                          {request.user_profiles.name}
                                        </span>
                                        {request.user_profiles.is_verified && (
                                          <span className="text-green-600">
                                            ✓
                                          </span>
                                        )}
                                      </div>
                                    )}
                                </div>
                              </div>
                            </div>
                            <div className="flex flex-col items-end space-y-2">
                              <StatusBadge status={request.status} />
                              <span
                                className={`px-2 py-1 rounded-full text-xs font-medium ${getUrgencyColor(
                                  request.urgency
                                )}`}
                              >
                                {request.urgency.charAt(0).toUpperCase() +
                                  request.urgency.slice(1)}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                            <div className="flex items-center space-x-4 text-sm text-gray-600">
                              <span>
                                Contact:{" "}
                                <strong>{request.contact_method}</strong>
                              </span>
                              <span>
                                Helpers:{" "}
                                <strong>
                                  {helpersCount}/{request.max_helpers}
                                </strong>
                              </span>
                              {request.urgency === "critical" && (
                                <span className="text-red-600 font-medium">
                                  🚨 URGENT
                                </span>
                              )}
                            </div>

                            <div className="flex items-center space-x-3">
                              {isMyRequest ? (
                                <>
                                  <button
                                    onClick={() =>
                                      handleCompleteRequest(request.id)
                                    }
                                    disabled={
                                      isActionInProgress ||
                                      request.status === "completed"
                                    }
                                    className="flex items-center space-x-2 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                  >
                                    <CheckCircle className="h-4 w-4" />
                                    <span>Complete</span>
                                  </button>
                                  <button
                                    onClick={() =>
                                      handleCancelRequest(request.id)
                                    }
                                    disabled={
                                      isActionInProgress ||
                                      request.status === "cancelled" ||
                                      request.status === "completed"
                                    }
                                    className="flex items-center space-x-2 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                  >
                                    <XCircle className="h-4 w-4" />
                                    <span>Cancel</span>
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    onClick={() =>
                                      handleContactRequester(request.id)
                                    }
                                    className="flex items-center space-x-2 px-4 py-2 text-gray-600 hover:text-gray-900 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                                  >
                                    <MessageCircle className="h-4 w-4" />
                                    <span>Message</span>
                                  </button>
                                  <button
                                    onClick={() => handleOfferHelp(request.id)}
                                    disabled={
                                      isActionInProgress ||
                                      helpersCount >= request.max_helpers ||
                                      hasOfferedHelp ||
                                      request.status === "completed" ||
                                      request.status === "cancelled"
                                    }
                                    className="flex items-center space-x-2 px-6 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                  >
                                    <Heart className="h-4 w-4" />
                                    <span>
                                      {hasOfferedHelp
                                        ? "Help Offered"
                                        : helpersCount >= request.max_helpers
                                        ? "Full"
                                        : "Offer Help"}
                                    </span>
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </ViewportAnimation>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
