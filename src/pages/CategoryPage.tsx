import React, { useState, useEffect, Suspense } from "react";
import { useParams, Link } from "react-router-dom";
import {
  AlertTriangle,
  Stethoscope,
  Shield,
  Home,
  ArrowLeft,
  TrendingUp,
  TrendingDown,
  Calendar,
  MapPin,
  Users,
  Clock,
} from "lucide-react";
import { motion } from "framer-motion";
import Header from "../components/Header";
import { LazyIndiaMap, MapLoadingFallback } from "../components/LazyComponents";
import AnimatedText from "../components/AnimatedText";

interface TimelineEvent {
  id: string;
  date: string;
  title: string;
  description: string;
  location: string;
  impact: number;
  type: "success" | "milestone" | "challenge";
}

interface CategoryStats {
  totalServices: number;
  activeHelpers: number;
  responseTime: string;
  successRate: number;
  monthlyGrowth: number;
}

const CategoryPage: React.FC = () => {
  const { category } = useParams<{ category: string }>();
  const [timelineEvents, setTimelineEvents] = useState<TimelineEvent[]>([]);
  const [stats, setStats] = useState<CategoryStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const categoryConfig = {
    emergency: {
      icon: AlertTriangle,
      title: "Emergency Services",
      description: "Immediate assistance and crisis response across India",
      color: "from-red-500 to-red-600",
      bgColor: "bg-red-50",
      textColor: "text-red-800",
    },
    medical: {
      icon: Stethoscope,
      title: "Medical Services",
      description: "Healthcare support and medical emergency response",
      color: "from-blue-500 to-blue-600",
      bgColor: "bg-blue-50",
      textColor: "text-blue-800",
    },
    disaster: {
      icon: Shield,
      title: "Disaster Response",
      description: "Natural disaster relief and emergency management",
      color: "from-orange-500 to-orange-600",
      bgColor: "bg-orange-50",
      textColor: "text-orange-800",
    },
    community: {
      icon: Home,
      title: "Community Services",
      description: "Local community support and neighborhood assistance",
      color: "from-green-500 to-green-600",
      bgColor: "bg-green-50",
      textColor: "text-green-800",
    },
  };

  const config = categoryConfig[category as keyof typeof categoryConfig];

  // Mock timeline data
  const mockTimeline: Record<string, TimelineEvent[]> = {
    emergency: [
      {
        id: "1",
        date: "2024-01-15",
        title: "Mumbai Emergency Response Network Launch",
        description:
          "Launched comprehensive emergency response system covering 24 districts",
        location: "Mumbai, Maharashtra",
        impact: 1200,
        type: "milestone",
      },
      {
        id: "2",
        date: "2024-02-03",
        title: "Delhi Fire Emergency Response",
        description:
          "Successfully coordinated response to major fire incident in Connaught Place",
        location: "New Delhi",
        impact: 450,
        type: "success",
      },
      {
        id: "3",
        date: "2024-02-20",
        title: "Bangalore Traffic Emergency System",
        description:
          "Implemented AI-powered traffic emergency detection and response",
        location: "Bangalore, Karnataka",
        impact: 800,
        type: "milestone",
      },
    ],
    medical: [
      {
        id: "4",
        date: "2024-01-08",
        title: "Telemedicine Network Expansion",
        description:
          "Extended telemedicine services to rural areas across 5 states",
        location: "Multiple States",
        impact: 2500,
        type: "milestone",
      },
      {
        id: "5",
        date: "2024-01-25",
        title: "Chennai Medical Emergency Response",
        description:
          "Rapid response to cardiac emergency, patient saved within 8 minutes",
        location: "Chennai, Tamil Nadu",
        impact: 1,
        type: "success",
      },
    ],
    disaster: [
      {
        id: "6",
        date: "2024-01-12",
        title: "Kerala Flood Relief Operations",
        description:
          "Coordinated relief efforts during monsoon flooding, 5000+ people assisted",
        location: "Kerala",
        impact: 5000,
        type: "success",
      },
      {
        id: "7",
        date: "2024-02-10",
        title: "Cyclone Preparedness System",
        description: "Launched early warning system for coastal states",
        location: "Odisha, Andhra Pradesh",
        impact: 10000,
        type: "milestone",
      },
    ],
    community: [
      {
        id: "8",
        date: "2024-01-05",
        title: "Community Kitchen Network",
        description:
          "Established community kitchens in 50 cities for food security",
        location: "Pan India",
        impact: 15000,
        type: "milestone",
      },
      {
        id: "9",
        date: "2024-02-15",
        title: "Senior Citizen Support Program",
        description:
          "Launched dedicated support program for elderly community members",
        location: "Multiple Cities",
        impact: 3000,
        type: "success",
      },
    ],
  };

  const mockStats: Record<string, CategoryStats> = {
    emergency: {
      totalServices: 15420,
      activeHelpers: 2847,
      responseTime: "3.2 min",
      successRate: 94.5,
      monthlyGrowth: 12.3,
    },
    medical: {
      totalServices: 8934,
      activeHelpers: 1653,
      responseTime: "5.8 min",
      successRate: 96.2,
      monthlyGrowth: 8.7,
    },
    disaster: {
      totalServices: 3421,
      activeHelpers: 892,
      responseTime: "15.4 min",
      successRate: 89.3,
      monthlyGrowth: 15.6,
    },
    community: {
      totalServices: 22156,
      activeHelpers: 4521,
      responseTime: "25.3 min",
      successRate: 91.8,
      monthlyGrowth: 6.4,
    },
  };

  useEffect(() => {
    if (!category || !config) return;

    setIsLoading(true);
    // Simulate API call
    setTimeout(() => {
      setTimelineEvents(mockTimeline[category] || []);
      setStats(mockStats[category] || null);
      setIsLoading(false);
    }, 1000);
  }, [category, config]);

  if (!config) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <h1 className="mb-4 text-2xl font-bold text-gray-900">
            Category Not Found
          </h1>
          <Link to="/" className="text-orange-600 hover:text-orange-700">
            Return to Home
          </Link>
        </div>
      </div>
    );
  }

  const Icon = config.icon;

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      {/* <div className="fixed z-40 p-2 bg-white border border-gray-200 rounded-full shadow-lg top-24 right-4 dark:bg-gray-900 dark:border-gray-700">
        <img
          src="/badge_black.png"
          alt="Powered by Bolt"
          className="w-16 h-16 dark:hidden"
        />
        <img
          src="/badge_white.png"
          alt="Powered by Bolt"
          className="hidden w-16 h-16 dark:block"
        />
      </div> */}
      <div className="pt-24 pb-12">
        <div className="px-4 mx-auto max-w-7xl sm:px-6 lg:px-8">
          {/* Header Section */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mb-8"
          >
            <Link
              to="/"
              className="inline-flex items-center mb-4 space-x-2 text-gray-600 transition-colors hover:text-orange-600"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Back to Home</span>
            </Link>

            <div className="flex items-center mb-4 space-x-4">
              <div
                className={`bg-gradient-to-r ${config.color} p-4 rounded-2xl shadow-lg`}
              >
                <Icon className="w-8 h-8 text-white" />
              </div>
              <div>
                <AnimatedText
                  text={config.title}
                  className="text-3xl font-bold text-gray-900 md:text-4xl"
                  animationType="fadeUp"
                />
                <AnimatedText
                  text={config.description}
                  className="mt-2 text-xl text-gray-600"
                  animationType="fadeUp"
                  delay={0.2}
                />
              </div>
            </div>
          </motion.div>

          {/* Statistics Cards */}
          {stats && (
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="grid grid-cols-1 gap-6 mb-8 md:grid-cols-2 lg:grid-cols-5"
            >
              <div className="p-6 bg-white shadow-lg rounded-2xl">
                <div className="flex items-center mb-2 space-x-3">
                  <Users className="w-6 h-6 text-orange-600" />
                  <span className="text-sm font-medium text-gray-600">
                    Total Services
                  </span>
                </div>
                <div className="text-3xl font-bold text-gray-900">
                  {stats.totalServices.toLocaleString()}
                </div>
              </div>

              <div className="p-6 bg-white shadow-lg rounded-2xl">
                <div className="flex items-center mb-2 space-x-3">
                  <Users className="w-6 h-6 text-green-600" />
                  <span className="text-sm font-medium text-gray-600">
                    Active Helpers
                  </span>
                </div>
                <div className="text-3xl font-bold text-gray-900">
                  {stats.activeHelpers.toLocaleString()}
                </div>
              </div>

              <div className="p-6 bg-white shadow-lg rounded-2xl">
                <div className="flex items-center mb-2 space-x-3">
                  <Clock className="w-6 h-6 text-blue-600" />
                  <span className="text-sm font-medium text-gray-600">
                    Avg Response
                  </span>
                </div>
                <div className="text-3xl font-bold text-gray-900">
                  {stats.responseTime}
                </div>
              </div>

              <div className="p-6 bg-white shadow-lg rounded-2xl">
                <div className="flex items-center mb-2 space-x-3">
                  <TrendingUp className="w-6 h-6 text-purple-600" />
                  <span className="text-sm font-medium text-gray-600">
                    Success Rate
                  </span>
                </div>
                <div className="text-3xl font-bold text-gray-900">
                  {stats.successRate}%
                </div>
              </div>

              <div className="p-6 bg-white shadow-lg rounded-2xl">
                <div className="flex items-center mb-2 space-x-3">
                  {stats.monthlyGrowth > 0 ? (
                    <TrendingUp className="w-6 h-6 text-green-600" />
                  ) : (
                    <TrendingDown className="w-6 h-6 text-red-600" />
                  )}
                  <span className="text-sm font-medium text-gray-600">
                    Monthly Growth
                  </span>
                </div>
                <div
                  className={`text-3xl font-bold ${
                    stats.monthlyGrowth > 0 ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {stats.monthlyGrowth > 0 ? "+" : ""}
                  {stats.monthlyGrowth}%
                </div>
              </div>
            </motion.div>
          )}

          {/* Map Section */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="mb-12"
          >
            <Suspense fallback={<MapLoadingFallback />}>
              <LazyIndiaMap category={category || "emergency"} height="600px" />
            </Suspense>
          </motion.div>

          {/* Timeline Section */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="p-8 bg-white shadow-lg rounded-2xl"
          >
            <div className="flex items-center mb-8 space-x-3">
              <Calendar className="w-6 h-6 text-orange-600" />
              <h2 className="text-2xl font-bold text-gray-900">
                Service Timeline
              </h2>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center h-32">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  className="w-8 h-8 border-orange-500 rounded-full border-3 border-t-transparent"
                />
              </div>
            ) : (
              <div className="space-y-8">
                {timelineEvents.map((event, index) => (
                  <motion.div
                    key={event.id}
                    initial={{ opacity: 0, x: -30 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6, delay: index * 0.1 }}
                    className="flex items-start space-x-4"
                  >
                    <div className="flex-shrink-0">
                      <div
                        className={`w-4 h-4 rounded-full ${
                          event.type === "success"
                            ? "bg-green-500"
                            : event.type === "milestone"
                            ? "bg-blue-500"
                            : "bg-orange-500"
                        }`}
                      />
                      <div className="w-0.5 h-16 bg-gray-200 ml-1.5 mt-2" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">
                          {event.title}
                        </h3>
                        <span className="text-sm text-gray-500">
                          {new Date(event.date).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="mb-2 text-gray-600">{event.description}</p>
                      <div className="flex items-center space-x-4 text-sm text-gray-500">
                        <div className="flex items-center space-x-1">
                          <MapPin className="w-4 h-4" />
                          <span>{event.location}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Users className="w-4 h-4" />
                          <span>
                            {event.impact.toLocaleString()} people impacted
                          </span>
                        </div>
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            event.type === "success"
                              ? "bg-green-100 text-green-800"
                              : event.type === "milestone"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-orange-100 text-orange-800"
                          }`}
                        >
                          {event.type}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default CategoryPage;
