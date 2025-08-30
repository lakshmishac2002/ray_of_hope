import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  Users,
  AlertTriangle,
  TrendingUp,
  Database,
  Shield,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  BarChart3,
  Settings,
  Bell,
} from "lucide-react";
import Header from "../components/Header";
import {
  useSystemHealth,
  useSystemLogs,
  usePerformanceMonitoring,
} from "../hooks/useBackendMonitoring";
import { backendService } from "../services/backendService";
import ViewportAnimation from "../components/ViewportAnimation";
import BackgroundElements from "../components/BackgroundElements";

const AdminDashboard: React.FC = () => {
  const {
    health,
    isLoading: healthLoading,
    error: healthError,
    refresh: refreshHealth,
  } = useSystemHealth();
  const {
    logs,
    isLoading: logsLoading,
    refresh: refreshLogs,
  } = useSystemLogs("error", undefined, 20);
  const {
    metrics,
    isLoading: metricsLoading,
    refresh: refreshMetrics,
  } = usePerformanceMonitoring();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefreshAll = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([refreshHealth(), refreshLogs(), refreshMetrics()]);
    } catch (error) {
      console.error("Error refreshing dashboard:", error);
    } finally {
      setIsRefreshing(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "healthy":
        return "text-green-600 bg-green-100";
      case "warning":
        return "text-yellow-600 bg-yellow-100";
      case "critical":
        return "text-red-600 bg-red-100";
      default:
        return "text-gray-600 bg-gray-100";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "healthy":
        return CheckCircle;
      case "warning":
        return AlertTriangle;
      case "critical":
        return XCircle;
      default:
        return Activity;
    }
  };

  return (
    <div className="min-h-screen relative">
      <BackgroundElements variant="dashboard" />
      <Header />

      <div className="pt-24 pb-12 relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <ViewportAnimation animationType="fadeUp">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">
                  System Administration
                </h1>
                <p className="text-gray-600 mt-1">
                  Monitor and manage Ray of Hope backend systems
                </p>
              </div>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleRefreshAll}
                disabled={isRefreshing}
                className="bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center space-x-2 disabled:cursor-not-allowed"
              >
                <RefreshCw
                  className={`h-5 w-5 ${isRefreshing ? "animate-spin" : ""}`}
                />
                <span>Refresh All</span>
              </motion.button>
            </div>
          </ViewportAnimation>

          {/* System Health Overview */}
          <ViewportAnimation animationType="fadeUp" delay={0.1}>
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg p-6 mb-8 border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900 flex items-center space-x-2">
                  <Activity className="h-6 w-6 text-blue-600" />
                  <span>System Health</span>
                </h2>
                {health && (
                  <div
                    className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(
                      health.system.status
                    )}`}
                  >
                    {health.system.status.toUpperCase()}
                  </div>
                )}
              </div>

              {healthLoading ? (
                <div className="flex justify-center items-center h-32">
                  <RefreshCw className="h-8 w-8 text-blue-500 animate-spin" />
                </div>
              ) : healthError ? (
                <div className="text-center py-8">
                  <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
                  <p className="text-red-600">{healthError}</p>
                </div>
              ) : health ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {/* Users */}
                  <div className="bg-blue-50/80 backdrop-blur-sm p-4 rounded-lg">
                    <div className="flex items-center space-x-3 mb-2">
                      <Users className="h-6 w-6 text-blue-600" />
                      <span className="font-medium text-blue-900">Users</span>
                    </div>
                    <div className="space-y-1">
                      <div className="text-2xl font-bold text-blue-900">
                        {health.users.total.toLocaleString()}
                      </div>
                      <div className="text-sm text-blue-700">
                        +{health.users.new_24h} new (24h) •{" "}
                        {health.users.active_1h} active (1h)
                      </div>
                    </div>
                  </div>

                  {/* Requests */}
                  <div className="bg-green-50/80 backdrop-blur-sm p-4 rounded-lg">
                    <div className="flex items-center space-x-3 mb-2">
                      <BarChart3 className="h-6 w-6 text-green-600" />
                      <span className="font-medium text-green-900">
                        Requests
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="text-2xl font-bold text-green-900">
                        {health.requests.total.toLocaleString()}
                      </div>
                      <div className="text-sm text-green-700">
                        {health.requests.pending} pending •{" "}
                        {health.requests.critical_pending} critical
                      </div>
                    </div>
                  </div>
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
                  {/* Responses */}
                  <div className="bg-purple-50/80 backdrop-blur-sm p-4 rounded-lg">
                    <div className="flex items-center space-x-3 mb-2">
                      <TrendingUp className="h-6 w-6 text-purple-600" />
                      <span className="font-medium text-purple-900">
                        Responses
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="text-2xl font-bold text-purple-900">
                        {health.responses.total.toLocaleString()}
                      </div>
                      <div className="text-sm text-purple-700">
                        +{health.responses.new_24h} new (24h)
                      </div>
                    </div>
                  </div>

                  {/* System Status */}
                  <div className="bg-gray-50/80 backdrop-blur-sm p-4 rounded-lg">
                    <div className="flex items-center space-x-3 mb-2">
                      <Shield className="h-6 w-6 text-gray-600" />
                      <span className="font-medium text-gray-900">System</span>
                    </div>
                    <div className="space-y-1">
                      <div className="text-2xl font-bold text-gray-900">
                        {health.system.errors_1h}
                      </div>
                      <div className="text-sm text-gray-700">
                        errors (1h) • {health.system.critical_errors_24h}{" "}
                        critical (24h)
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          </ViewportAnimation>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Recent Error Logs */}
            <ViewportAnimation animationType="slideLeft" delay={0.2}>
              <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-gray-100">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-bold text-gray-900 flex items-center space-x-2">
                    <AlertTriangle className="h-5 w-5 text-red-600" />
                    <span>Recent Errors</span>
                  </h3>
                  <button
                    onClick={refreshLogs}
                    className="text-gray-500 hover:text-gray-700 transition-colors"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>

                {logsLoading ? (
                  <div className="flex justify-center items-center h-32">
                    <RefreshCw className="h-6 w-6 text-gray-500 animate-spin" />
                  </div>
                ) : logs.length === 0 ? (
                  <div className="text-center py-8">
                    <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                    <p className="text-gray-600">No recent errors</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {logs.map((log, index) => (
                      <motion.div
                        key={log.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className="p-3 bg-red-50/80 backdrop-blur-sm border border-red-200 rounded-lg"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <span
                            className={`px-2 py-1 rounded text-xs font-medium ${
                              log.level === "critical"
                                ? "bg-red-500 text-white"
                                : log.level === "error"
                                ? "bg-red-100 text-red-800"
                                : "bg-yellow-100 text-yellow-800"
                            }`}
                          >
                            {log.level.toUpperCase()}
                          </span>
                          <span className="text-xs text-gray-500">
                            {new Date(log.created_at).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-sm text-gray-800 mb-1">
                          {log.message}
                        </p>
                        <p className="text-xs text-gray-600">{log.category}</p>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </ViewportAnimation>

            {/* Performance Metrics */}
            <ViewportAnimation animationType="slideRight" delay={0.3}>
              <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-gray-100">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-bold text-gray-900 flex items-center space-x-2">
                    <Database className="h-5 w-5 text-blue-600" />
                    <span>Performance Metrics</span>
                  </h3>
                  <button
                    onClick={refreshMetrics}
                    className="text-gray-500 hover:text-gray-700 transition-colors"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>

                {metricsLoading ? (
                  <div className="flex justify-center items-center h-32">
                    <RefreshCw className="h-6 w-6 text-gray-500 animate-spin" />
                  </div>
                ) : metrics ? (
                  <div className="space-y-4">
                    {/* System Health Summary */}
                    <div className="p-4 bg-blue-50/80 backdrop-blur-sm rounded-lg">
                      <h4 className="font-medium text-blue-900 mb-2">
                        System Status
                      </h4>
                      <div className="flex items-center space-x-2">
                        {React.createElement(
                          getStatusIcon(metrics.health.system.status),
                          {
                            className: `h-5 w-5 ${
                              metrics.health.system.status === "healthy"
                                ? "text-green-600"
                                : metrics.health.system.status === "warning"
                                ? "text-yellow-600"
                                : "text-red-600"
                            }`,
                          }
                        )}
                        <span className="font-medium capitalize">
                          {metrics.health.system.status}
                        </span>
                      </div>
                    </div>

                    {/* Recent Errors Summary */}
                    <div className="p-4 bg-gray-50/80 backdrop-blur-sm rounded-lg">
                      <h4 className="font-medium text-gray-900 mb-2">
                        Error Summary
                      </h4>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-gray-600">Last Hour:</span>
                          <span className="ml-2 font-medium">
                            {metrics.health.system.errors_1h}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-600">Last 24h:</span>
                          <span className="ml-2 font-medium">
                            {metrics.health.system.critical_errors_24h}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Activity Summary */}
                    <div className="p-4 bg-green-50/80 backdrop-blur-sm rounded-lg">
                      <h4 className="font-medium text-green-900 mb-2">
                        Activity
                      </h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-green-700">
                            Active Users (1h):
                          </span>
                          <span className="font-medium">
                            {metrics.health.users.active_1h}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-green-700">
                            New Requests (24h):
                          </span>
                          <span className="font-medium">
                            {metrics.health.requests.new_24h}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-green-700">
                            New Responses (24h):
                          </span>
                          <span className="font-medium">
                            {metrics.health.responses.new_24h}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Timestamp */}
                    <div className="text-xs text-gray-500 text-center pt-2 border-t border-gray-200">
                      Last updated:{" "}
                      {new Date(metrics.timestamp).toLocaleString()}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Database className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-600">No metrics available</p>
                  </div>
                )}
              </div>
            </ViewportAnimation>
          </div>

          {/* Quick Actions */}
          <ViewportAnimation animationType="fadeUp" delay={0.4}>
            <div className="mt-8 bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-gray-100">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center space-x-2">
                <Settings className="h-5 w-5 text-gray-600" />
                <span>Quick Actions</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={async () => {
                    try {
                      const cleaned =
                        await backendService.cleanupExpiredSessions();
                      alert(`Cleaned up ${cleaned} expired sessions`);
                    } catch (error) {
                      alert("Failed to cleanup sessions");
                    }
                  }}
                  className="p-4 bg-blue-50/80 backdrop-blur-sm border border-blue-200 rounded-lg hover:bg-blue-100/80 transition-colors text-left"
                >
                  <Clock className="h-6 w-6 text-blue-600 mb-2" />
                  <h4 className="font-medium text-blue-900">
                    Cleanup Sessions
                  </h4>
                  <p className="text-sm text-blue-700">
                    Remove expired user sessions
                  </p>
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    backendService.logSystemEvent(
                      "info",
                      "admin",
                      "Manual system check initiated"
                    );
                    alert("System check logged");
                  }}
                  className="p-4 bg-green-50/80 backdrop-blur-sm border border-green-200 rounded-lg hover:bg-green-100/80 transition-colors text-left"
                >
                  <Shield className="h-6 w-6 text-green-600 mb-2" />
                  <h4 className="font-medium text-green-900">
                    Log System Check
                  </h4>
                  <p className="text-sm text-green-700">
                    Record manual system verification
                  </p>
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleRefreshAll}
                  disabled={isRefreshing}
                  className="p-4 bg-purple-50/80 backdrop-blur-sm border border-purple-200 rounded-lg hover:bg-purple-100/80 transition-colors text-left disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-6 w-6 text-purple-600 mb-2 ${
                      isRefreshing ? "animate-spin" : ""
                    }`}
                  />
                  <h4 className="font-medium text-purple-900">
                    Refresh Dashboard
                  </h4>
                  <p className="text-sm text-purple-700">
                    Update all metrics and logs
                  </p>
                </motion.button>
              </div>
            </div>
          </ViewportAnimation>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
