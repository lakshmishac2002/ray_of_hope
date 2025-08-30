import React, { useEffect, useState, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup, Circle } from "react-leaflet";
import { Icon, LatLngExpression } from "leaflet";
import { motion } from "framer-motion";
import "leaflet/dist/leaflet.css";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import {
  AlertTriangle,
  MapPin,
  Search,
  Clock,
  User,
  Heart,
  Shield,
  Home,
  RefreshCw,
  Stethoscope,
  Database,
  Wifi,
  WifiOff,
} from "lucide-react";

// Fix for default markers in React Leaflet
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

delete (Icon.Default.prototype as any)._getIconUrl;
Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

interface MapLocation {
  id: string;
  position: LatLngExpression;
  type: "helper" | "request";
  urgency?: "low" | "medium" | "high" | "critical";
  title: string;
  description: string;
  distance: number;
  category?: string;
  address?: string;
  createdAt?: string;
  requestId?: string;
}

interface HelpRequest {
  id: string;
  title: string;
  description: string;
  category: "emergency" | "medical" | "disaster" | "community";
  urgency: "low" | "medium" | "high" | "critical";
  status: "pending" | "in_progress" | "completed" | "cancelled";
  location_lat: number | null;
  location_lng: number | null;
  location_address: string | null;
  user_id: string;
  created_at: string;
  user_profiles?: {
    name: string;
    is_verified: boolean;
  };
  help_responses?: Array<{
    id: string;
    helper_id: string;
    user_profiles?: {
      name: string;
      is_verified: boolean;
      location?: string;
    };
  }>;
}

interface InteractiveMapProps {
  height?: string;
  center?: LatLngExpression;
  zoom?: number;
  showSearch?: boolean;
}

const InteractiveMap: React.FC<InteractiveMapProps> = ({
  height = "400px",
  center = [20.5937, 78.9629], // Center of India
  zoom = 5,
  showSearch = true,
}) => {
  const [locations, setLocations] = useState<MapLocation[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isMapHovered, setIsMapHovered] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<
    "connected" | "disconnected" | "checking"
  >("checking");
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const [filteredLocations, setFilteredLocations] = useState<MapLocation[]>([]);
  const [dataFetched, setDataFetched] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    fetchHelpRequests();

    // Only set up real-time subscription if Supabase is configured
    if (isSupabaseConfigured) {
      const channel = supabase
        .channel("help_requests_changes")
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "help_requests",
          },
          (payload) => {
            console.log("Real-time update received:", payload);
            // Trigger a refresh when data changes
            setRefreshTrigger((prev) => prev + 1);
          }
        )
        .subscribe();

      // Set up refresh interval
      const interval = setInterval(() => {
        fetchHelpRequests();
      }, 30000); // Refresh every 30 seconds

      return () => {
        clearInterval(interval);
        supabase.removeChannel(channel);
      };
    }
  }, []);

  // Refresh when triggered by real-time updates
  useEffect(() => {
    if (refreshTrigger > 0) {
      fetchHelpRequests();
    }
  }, [refreshTrigger]);

  useEffect(() => {
    // Filter locations based on search query
    if (!searchQuery) {
      setFilteredLocations(locations);
      return;
    }

    const filtered = locations.filter(
      (location) =>
        location.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        location.description
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        location.address?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        location.category?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    setFilteredLocations(filtered);
  }, [locations, searchQuery]);

  const generateDemoData = (): MapLocation[] => {
    return [
      {
        id: "demo-1",
        requestId: "demo-1",
        position: [19.076, 72.8777], // Mumbai
        type: "request",
        urgency: "high",
        title: "Medical Emergency - Need Blood Donation",
        description:
          "Urgent need for O+ blood for accident victim at KEM Hospital",
        distance: 2.5,
        category: "medical",
        address: "KEM Hospital, Parel, Mumbai",
        createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(), // 30 minutes ago
      },
      {
        id: "demo-2",
        requestId: "demo-2",
        position: [28.6139, 77.209], // Delhi
        type: "request",
        urgency: "critical",
        title: "Flood Relief - Food & Water Needed",
        description:
          "Families stranded due to flooding, need immediate food and water supplies",
        distance: 15.2,
        category: "disaster",
        address: "Yamuna Bank, Delhi",
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
      },
      {
        id: "demo-3",
        requestId: "demo-3",
        position: [13.0827, 80.2707], // Chennai
        type: "request",
        urgency: "medium",
        title: "Community Kitchen Support",
        description: "Help needed to prepare meals for homeless shelter",
        distance: 8.7,
        category: "community",
        address: "T. Nagar, Chennai",
        createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(), // 4 hours ago
      },
      {
        id: "demo-4",
        position: [19.1, 72.9], // Near Mumbai
        type: "helper",
        title: "Helper: Dr. Priya Sharma",
        description:
          "Verified medical professional available for emergency assistance",
        distance: 3.2,
        address: "Andheri, Mumbai",
      },
      {
        id: "demo-5",
        position: [28.7, 77.1], // Near Delhi
        type: "helper",
        title: "Helper: Volunteer Team Alpha",
        description: "Disaster relief volunteers with supplies and transport",
        distance: 12.8,
        address: "Gurgaon, Delhi NCR",
      },
    ];
  };

  const checkSupabaseConnection = async (): Promise<boolean> => {
    if (!isSupabaseConfigured) {
      return false;
    }

    try {
      // Simple connection test
      const { data, error } = await supabase
        .from("user_profiles")
        .select("id")
        .limit(1);

      return !error;
    } catch (error) {
      console.error("Supabase connection test failed:", error);
      return false;
    }
  };

  const fetchHelpRequests = async () => {
    setIsLoading(true);
    setError(null);
    setConnectionStatus("checking");

    // If Supabase is not configured, show demo data
    if (!isSupabaseConfigured) {
      console.log("Supabase not configured, showing demo data");
      setConnectionStatus("disconnected");
      setDataFetched(true);
      setIsLoading(false);

      const demoLocations = generateDemoData();
      setLocations(demoLocations);
      setFilteredLocations(demoLocations);
      return;
    }

    // Test connection first
    const isConnected = await checkSupabaseConnection();
    if (!isConnected) {
      console.log("Supabase connection failed, falling back to demo data");
      setConnectionStatus("disconnected");
      setError("Unable to connect to database. Showing demo data.");
      setDataFetched(true);
      setIsLoading(false);

      const demoLocations = generateDemoData();
      setLocations(demoLocations);
      setFilteredLocations(demoLocations);
      return;
    }

    setConnectionStatus("connected");

    try {
      console.log("Fetching help requests with location data...");

      // Fetch help requests with valid location data
      const { data: requestsData, error: requestError } = await supabase
        .from("help_requests")
        .select(
          `
          id,
          title,
          description,
          category,
          urgency,
          status,
          location_lat,
          location_lng,
          location_address,
          user_id,
          created_at,
          user_profiles!help_requests_user_id_fkey (
            name,
            is_verified
          ),
          help_responses (
            id,
            helper_id,
            user_profiles!help_responses_helper_id_fkey (
              name,
              is_verified,
              location
            )
          )
        `
        )
        .in("status", ["pending", "in_progress"])
        .not("location_lat", "is", null)
        .not("location_lng", "is", null)
        .order("created_at", { ascending: false });

      if (requestError) {
        throw requestError;
      }

      console.log("Fetched help requests:", requestsData);
      setDataFetched(true);

      if (!requestsData || requestsData.length === 0) {
        console.log(
          "No help requests found with valid coordinates, showing demo data"
        );
        const demoLocations = generateDemoData();
        setLocations(demoLocations);
        setFilteredLocations(demoLocations);
        setIsLoading(false);
        return;
      }

      // Process help requests into map locations
      const mapLocations: MapLocation[] = [];

      // Add request locations
      requestsData.forEach((request) => {
        if (request.location_lat && request.location_lng) {
          // Calculate a rough distance (would be replaced with actual distance calculation)
          const distance = calculateDistance(
            request.location_lat,
            request.location_lng
          );

          mapLocations.push({
            id: `request-${request.id}`,
            requestId: request.id,
            position: [
              request.location_lat,
              request.location_lng,
            ] as LatLngExpression,
            type: "request",
            urgency: request.urgency,
            title: request.title,
            description: request.description,
            distance,
            category: request.category,
            address: request.location_address || undefined,
            createdAt: request.created_at,
          });
        }
      });

      // Add helper locations (from help responses)
      const helpersAdded = new Set<string>();

      requestsData.forEach((request) => {
        if (request.help_responses) {
          request.help_responses.forEach((response) => {
            if (
              response.user_profiles &&
              !helpersAdded.has(response.helper_id)
            ) {
              // Only add each helper once
              helpersAdded.add(response.helper_id);

              // Try to get helper location from their profile
              if (response.user_profiles.location) {
                // For a real app, you'd use geocoding to get coordinates from the location string
                // Here we'll generate a position near the request for demo purposes
                const helperPosition = generateNearbyPosition(
                  request.location_lat!,
                  request.location_lng!
                );
                const distance = calculateDistance(
                  helperPosition[0],
                  helperPosition[1]
                );

                mapLocations.push({
                  id: `helper-${response.helper_id}`,
                  position: helperPosition,
                  type: "helper",
                  title: `Helper: ${response.user_profiles.name}`,
                  description: `${
                    response.user_profiles.is_verified
                      ? "Verified"
                      : "Unverified"
                  } helper available to assist`,
                  distance,
                  address: response.user_profiles.location,
                });
              }
            }
          });
        }
      });

      console.log("Processed map locations:", mapLocations);

      // If no locations found, show demo data
      if (mapLocations.length === 0) {
        console.log("No locations processed, showing demo data");
        const demoLocations = generateDemoData();
        setLocations(demoLocations);
        setFilteredLocations(demoLocations);
      } else {
        setLocations(mapLocations);
        setFilteredLocations(mapLocations);
      }
    } catch (err: any) {
      console.error("Error fetching map data:", err);
      setConnectionStatus("disconnected");

      // Provide specific error messages based on error type
      let errorMessage = "Failed to load map data";

      if (err.message?.includes("fetch")) {
        errorMessage =
          "Network connection failed. Please check your internet connection.";
      } else if (err.message?.includes("timeout")) {
        errorMessage = "Request timed out. Please try again.";
      } else if (
        err.message?.includes("unauthorized") ||
        err.message?.includes("401")
      ) {
        errorMessage =
          "Authentication failed. Please check your Supabase credentials.";
      } else if (
        err.message?.includes("forbidden") ||
        err.message?.includes("403")
      ) {
        errorMessage = "Access denied. Please check your database permissions.";
      } else if (
        err.message?.includes("not found") ||
        err.message?.includes("404")
      ) {
        errorMessage = "Database not found. Please check your Supabase URL.";
      } else if (err.message) {
        errorMessage = `Database error: ${err.message}`;
      }

      setError(errorMessage);

      // Show demo data as fallback
      console.log("Showing demo data due to error");
      const demoLocations = generateDemoData();
      setLocations(demoLocations);
      setFilteredLocations(demoLocations);
    } finally {
      setIsLoading(false);
      setDataFetched(true);
    }
  };

  // Generate a position near a given point (for helper locations)
  const generateNearbyPosition = (
    lat: number,
    lng: number
  ): LatLngExpression => {
    // Add a small random offset (roughly within 1-3km)
    const latOffset = (Math.random() - 0.5) * 0.03;
    const lngOffset = (Math.random() - 0.5) * 0.03;

    return [lat + latOffset, lng + lngOffset];
  };

  // Calculate a distance based on coordinates
  const calculateDistance = (lat: number, lng: number): number => {
    // For demo purposes, calculate a realistic distance
    // In a real app, you'd calculate distance from user's current location
    const userLat = 19.076; // Mumbai coordinates as example
    const userLng = 72.8777;

    // Haversine formula for calculating distance
    const R = 6371; // Earth's radius in kilometers
    const dLat = ((lat - userLat) * Math.PI) / 180;
    const dLng = ((lng - userLng) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((userLat * Math.PI) / 180) *
        Math.cos((lat * Math.PI) / 180) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;

    // Round to 1 decimal place
    return Math.round(distance * 10) / 10;
  };

  // Format time ago
  const formatTimeAgo = (dateString: string): string => {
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

  // Disable page scrolling when map is hovered
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (isMapHovered) {
        e.preventDefault();
      }
    };

    if (isMapHovered) {
      document.body.style.overflow = "hidden";
      document.addEventListener("wheel", handleWheel, { passive: false });
    } else {
      document.body.style.overflow = "unset";
      document.removeEventListener("wheel", handleWheel);
    }

    return () => {
      document.body.style.overflow = "unset";
      document.removeEventListener("wheel", handleWheel);
    };
  }, [isMapHovered]);

  const getMarkerIcon = (location: MapLocation) => {
    const color =
      location.type === "helper"
        ? "#22c55e"
        : location.urgency === "critical"
        ? "#ef4444"
        : location.urgency === "high"
        ? "#f97316"
        : location.urgency === "medium"
        ? "#eab308"
        : "#6b7280";

    return new Icon({
      iconUrl: `data:image/svg+xml;base64,${btoa(`
        <svg width="30" height="45" viewBox="0 0 30 45" xmlns="http://www.w3.org/2000/svg">
          <path d="M15 0C6.7 0 0 6.7 0 15C0 26.25 15 45 15 45S30 26.25 30 15C30 6.7 23.3 0 15 0Z" fill="${color}" stroke="white" stroke-width="2"/>
          <circle cx="15" cy="15" r="8" fill="white"/>
          <circle cx="15" cy="15" r="5" fill="${color}"/>
        </svg>
      `)}`,
      iconSize: [30, 45],
      iconAnchor: [15, 45],
      popupAnchor: [0, -45],
    });
  };

  const getCircleColor = (urgency?: string) => {
    switch (urgency) {
      case "critical":
        return "#ef4444";
      case "high":
        return "#f97316";
      case "medium":
        return "#eab308";
      case "low":
        return "#6b7280";
      default:
        return "#22c55e";
    }
  };

  const getCategoryBadge = (category?: string) => {
    switch (category) {
      case "emergency":
        return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-white";
      case "medical":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-white";
      case "disaster":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-white";
      case "community":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-white";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-800/30 dark:text-white";
    }
  };

  const getCategoryIcon = (category?: string) => {
    switch (category) {
      case "emergency":
        return <AlertTriangle className="h-4 w-4" />;
      case "medical":
        return <Stethoscope className="h-4 w-4" />;
      case "disaster":
        return <Shield className="h-4 w-4" />;
      case "community":
        return <Home className="h-4 w-4" />;
      default:
        return <MapPin className="h-4 w-4" />;
    }
  };

  const handleRefresh = () => {
    fetchHelpRequests();
  };

  const getConnectionStatusIcon = () => {
    switch (connectionStatus) {
      case "connected":
        return (
          <Wifi className="h-4 w-4 text-green-600 dark:text-dark-status-success" />
        );
      case "disconnected":
        return (
          <WifiOff className="h-4 w-4 text-red-600 dark:text-dark-status-error" />
        );
      case "checking":
        return (
          <RefreshCw className="h-4 w-4 text-yellow-600 dark:text-dark-status-warning animate-spin" />
        );
    }
  };

  const getConnectionStatusText = () => {
    switch (connectionStatus) {
      case "connected":
        return "Connected to database";
      case "disconnected":
        return isSupabaseConfigured
          ? "Database connection failed"
          : "Database not configured";
      case "checking":
        return "Checking connection...";
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="relative bg-white dark:bg-dark-bg-secondary rounded-2xl shadow-lg overflow-hidden"
      ref={mapContainerRef}
      onMouseEnter={() => setIsMapHovered(true)}
      onMouseLeave={() => setIsMapHovered(false)}
    >
      {/* Connection Status Banner */}
      {(connectionStatus === "disconnected" || error) && (
        <div className="absolute top-4 left-4 right-4 z-[1000]">
          <div
            className={`border rounded-lg p-4 shadow-lg ${
              connectionStatus === "disconnected"
                ? "bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-dark-status-warning/30"
                : "bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-dark-status-error/30"
            }`}
          >
            <div className="flex items-center space-x-2">
              {getConnectionStatusIcon()}
              <div>
                <h3
                  className={`text-sm font-semibold ${
                    connectionStatus === "disconnected"
                      ? "text-amber-800 dark:text-dark-status-warning"
                      : "text-red-800 dark:text-dark-status-error"
                  }`}
                >
                  {connectionStatus === "disconnected"
                    ? "Demo Mode"
                    : "Connection Error"}
                </h3>
                <p
                  className={`text-xs mt-1 ${
                    connectionStatus === "disconnected"
                      ? "text-amber-700 dark:text-dark-status-warning/80"
                      : "text-red-700 dark:text-dark-status-error/80"
                  }`}
                >
                  {error || getConnectionStatusText()}. Showing demo data.
                </p>
              </div>
              <button
                onClick={handleRefresh}
                className={`ml-auto px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                  connectionStatus === "disconnected"
                    ? "bg-amber-600 hover:bg-amber-700 text-white dark:bg-dark-status-warning dark:hover:bg-dark-status-warning/80"
                    : "bg-red-600 hover:bg-red-700 text-white dark:bg-dark-status-error dark:hover:bg-dark-status-error/80"
                }`}
              >
                Retry
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search Bar */}
      {showSearch && (
        <div
          className={`absolute ${
            connectionStatus === "disconnected" || error ? "top-20" : "top-4"
          } left-4 right-4 z-[1000]`}
        >
          <div className="bg-white/95 dark:bg-dark-bg-secondary/95 backdrop-blur-sm rounded-lg shadow-lg p-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400 dark:text-dark-text-muted" />
              <input
                type="text"
                placeholder="Search locations, categories, or descriptions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 dark:border-dark-border-subtle rounded-lg focus:ring-2 focus:ring-orange-500 dark:focus:ring-dark-interactive-primary focus:border-transparent bg-white dark:bg-dark-bg-tertiary text-gray-900 dark:text-white"
              />
            </div>
          </div>
        </div>
      )}

      {/* Loading Overlay */}
      {isLoading && !dataFetched && (
        <div className="absolute inset-0 bg-white/80 dark:bg-dark-bg-primary/80 backdrop-blur-sm z-[1000] flex items-center justify-center">
          <div className="text-center">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              className="w-8 h-8 border-3 border-orange-500 dark:border-dark-interactive-primary border-t-transparent rounded-full mx-auto mb-2"
            />
            <p className="text-sm text-gray-600 dark:text-white">
              Loading map data...
            </p>
          </div>
        </div>
      )}

      {/* Map Container - ALWAYS VISIBLE */}
      <div
        style={{ height, width: "100%" }}
        className={`${isMapHovered ? "cursor-grab" : ""}`}
      >
        <MapContainer
          center={center}
          zoom={zoom}
          style={{ height: "100%", width: "100%" }}
          zoomControl={true}
          scrollWheelZoom={isMapHovered}
          dragging={true}
          touchZoom={true}
          doubleClickZoom={true}
          boxZoom={true}
          keyboard={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {filteredLocations.map((location) => (
            <React.Fragment key={location.id}>
              {/* Enhanced Marker */}
              <Marker
                position={location.position}
                icon={getMarkerIcon(location)}
              >
                <Popup>
                  <div className="p-3 min-w-[250px]">
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-2 text-lg">
                      {location.title}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-white mb-3">
                      {location.description}
                    </p>
                    <div className="space-y-2 text-sm">
                      {location.address && (
                        <div className="flex items-center space-x-2">
                          <MapPin className="h-4 w-4 text-gray-500 dark:text-white" />
                          <span className="text-gray-700 dark:text-white">
                            {location.address}
                          </span>
                        </div>
                      )}
                      {location.createdAt && (
                        <div className="flex items-center space-x-2">
                          <Clock className="h-4 w-4 text-gray-500 dark:text-white" />
                          <span className="text-gray-700 dark:text-white">
                            {formatTimeAgo(location.createdAt)}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center space-x-2">
                        {location.category && (
                          <span
                            className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium ${getCategoryBadge(
                              location.category
                            )}`}
                          >
                            {getCategoryIcon(location.category)}
                            <span>
                              {location.category.charAt(0).toUpperCase() +
                                location.category.slice(1)}
                            </span>
                          </span>
                        )}
                      </div>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          location.type === "helper"
                            ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-white"
                            : location.urgency === "critical"
                            ? "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-white"
                            : location.urgency === "high"
                            ? "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-white"
                            : location.urgency === "medium"
                            ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-white"
                            : "bg-gray-100 text-gray-800 dark:bg-gray-800/30 dark:text-white"
                        }`}
                      >
                        {location.type === "helper"
                          ? "Helper"
                          : location.urgency}
                      </span>
                    </div>
                    <div className="mt-3 pt-3 border-t border-gray-200 dark:border-dark-border-subtle">
                      <div className="flex justify-between items-center">
                        <span className="text-orange-600 dark:text-dark-interactive-primary font-medium">
                          {location.distance} km away
                        </span>
                        <a
                          href={`/dashboard?request=${location.requestId}`}
                          className="bg-orange-500 hover:bg-orange-600 dark:bg-dark-interactive-primary dark:hover:bg-dark-interactive-primaryHover text-white py-2 px-4 rounded-lg text-sm font-medium transition-colors"
                        >
                          {location.type === "helper"
                            ? "Contact Helper"
                            : "Offer Help"}
                        </a>
                      </div>
                    </div>
                  </div>
                </Popup>
              </Marker>

              {/* Coverage Circle for urgent requests */}
              {location.type === "request" &&
                (location.urgency === "critical" ||
                  location.urgency === "high") && (
                  <Circle
                    center={location.position}
                    radius={location.urgency === "critical" ? 2000 : 1000}
                    pathOptions={{
                      color: getCircleColor(location.urgency),
                      fillColor: getCircleColor(location.urgency),
                      fillOpacity: 0.1,
                      weight: 2,
                    }}
                  />
                )}
            </React.Fragment>
          ))}
        </MapContainer>
      </div>

      {/* Enhanced Map Legend - ALWAYS VISIBLE */}
      <div className="absolute bottom-4 right-4 bg-white/95 dark:bg-dark-bg-secondary/95 backdrop-blur-sm rounded-lg shadow-lg p-4 z-[1000] max-w-xs">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
            Activity Map
          </h4>
          {getConnectionStatusIcon()}
        </div>
        <div className="space-y-2 text-xs">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <span className="dark:text-white">
              Available Helpers (
              {filteredLocations.filter((l) => l.type === "helper").length})
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-red-500 rounded-full"></div>
            <span className="dark:text-white">
              Critical Requests (
              {filteredLocations.filter((l) => l.urgency === "critical").length}
              )
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
            <span className="dark:text-white">
              High Priority (
              {filteredLocations.filter((l) => l.urgency === "high").length})
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
            <span className="dark:text-white">
              Medium Priority (
              {filteredLocations.filter((l) => l.urgency === "medium").length})
            </span>
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-gray-200 dark:border-dark-border-subtle text-xs text-gray-600 dark:text-white">
          <p>🇮🇳 Covering all major Indian cities</p>
          <p className="mt-1 flex items-center space-x-1">
            <span>{getConnectionStatusText()}</span>
          </p>
          {connectionStatus === "connected" && (
            <p className="mt-1">
              Last updated: {new Date().toLocaleTimeString()}
            </p>
          )}
        </div>
      </div>

      {/* Refresh Button */}
      <div className="absolute top-4 right-4 z-[1000]">
        <button
          onClick={handleRefresh}
          className="bg-white dark:bg-dark-bg-tertiary p-2 rounded-full shadow-md hover:bg-gray-100 dark:hover:bg-dark-bg-elevated transition-colors"
          title="Refresh map data"
        >
          <RefreshCw
            className={`h-5 w-5 text-gray-600 dark:text-white ${
              isLoading ? "animate-spin" : ""
            }`}
          />
        </button>
      </div>

      {/* Scroll Lock Indicator */}
      {isMapHovered && (
        <div className="absolute top-14 right-4 bg-orange-500 dark:bg-dark-interactive-primary text-white px-3 py-1 rounded-lg text-sm font-medium z-[1000]">
          Map Active - Scroll Locked
        </div>
      )}
    </motion.div>
  );
};

export default InteractiveMap;
