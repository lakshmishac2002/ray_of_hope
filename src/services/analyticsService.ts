import { supabase } from '../lib/supabase';

export interface AnalyticsData {
  overview: {
    totalRequests: number;
    completedRequests: number;
    pendingRequests: number;
    inProgressRequests: number;
    criticalRequests: number;
    highRequests: number;
    mediumRequests: number;
    lowRequests: number;
    avgCompletionTimeMinutes: number;
  };
  byCategory: Array<{
    category: string;
    count: number;
  }>;
  trends: {
    daily: Array<{
      date: string;
      count: number;
    }>;
    weekly: Array<{
      week: string;
      count: number;
    }>;
  };
  performance: {
    responseTime: number;
    successRate: number;
    userSatisfaction: number;
  };
}

class AnalyticsService {
  async getHelpRequestAnalytics(userId?: string, daysBack: number = 30): Promise<AnalyticsData> {
    try {
      // Get basic statistics using the database function
      const { data: statsData, error: statsError } = await supabase
        .rpc('get_help_request_stats', {
          user_id: userId || null,
          days_back: daysBack
        });

      if (statsError) throw statsError;

      // Get trend data
      const { data: trendData, error: trendError } = await supabase
        .from('help_requests')
        .select('created_at, status, category')
        .gte('created_at', new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000).toISOString())
        .eq('user_id', userId || '')
        .order('created_at', { ascending: true });

      if (trendError && userId) throw trendError;

      // Process trend data
      const dailyTrends = this.processDailyTrends(trendData || []);
      const weeklyTrends = this.processWeeklyTrends(trendData || []);

      // Calculate performance metrics
      const performance = await this.calculatePerformanceMetrics(userId);

      return {
        overview: statsData?.overview || {
          totalRequests: 0,
          completedRequests: 0,
          pendingRequests: 0,
          inProgressRequests: 0,
          criticalRequests: 0,
          highRequests: 0,
          mediumRequests: 0,
          lowRequests: 0,
          avgCompletionTimeMinutes: 0
        },
        byCategory: statsData?.by_category || [],
        trends: {
          daily: dailyTrends,
          weekly: weeklyTrends
        },
        performance
      };
    } catch (error) {
      console.error('Error getting analytics:', error);
      throw error;
    }
  }

  private processDailyTrends(data: any[]): Array<{ date: string; count: number }> {
    const dailyMap = new Map<string, number>();
    
    data.forEach(item => {
      const date = new Date(item.created_at).toISOString().split('T')[0];
      dailyMap.set(date, (dailyMap.get(date) || 0) + 1);
    });

    return Array.from(dailyMap.entries()).map(([date, count]) => ({
      date,
      count
    }));
  }

  private processWeeklyTrends(data: any[]): Array<{ week: string; count: number }> {
    const weeklyMap = new Map<string, number>();
    
    data.forEach(item => {
      const date = new Date(item.created_at);
      const weekStart = new Date(date.setDate(date.getDate() - date.getDay()));
      const weekKey = weekStart.toISOString().split('T')[0];
      weeklyMap.set(weekKey, (weeklyMap.get(weekKey) || 0) + 1);
    });

    return Array.from(weeklyMap.entries()).map(([week, count]) => ({
      week,
      count
    }));
  }

  private async calculatePerformanceMetrics(userId?: string) {
    try {
      // Calculate average response time
      const { data: responseData } = await supabase
        .from('help_responses')
        .select(`
          created_at,
          help_requests!inner (
            created_at,
            user_id
          )
        `)
        .eq(userId ? 'help_requests.user_id' : 'helper_id', userId || '')
        .limit(100);

      let avgResponseTime = 0;
      if (responseData && responseData.length > 0) {
        const responseTimes = responseData.map(item => {
          const requestTime = new Date(item.help_requests.created_at).getTime();
          const responseTime = new Date(item.created_at).getTime();
          return (responseTime - requestTime) / (1000 * 60); // minutes
        });
        avgResponseTime = responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length;
      }

      // Calculate success rate
      const { data: completedRequests } = await supabase
        .from('help_requests')
        .select('id')
        .eq('status', 'completed')
        .eq('user_id', userId || '');

      const { data: totalRequests } = await supabase
        .from('help_requests')
        .select('id')
        .eq('user_id', userId || '');

      const successRate = totalRequests && totalRequests.length > 0 
        ? (completedRequests?.length || 0) / totalRequests.length * 100 
        : 0;

      // Mock user satisfaction (would come from ratings in real app)
      const userSatisfaction = 85 + Math.random() * 10; // 85-95%

      return {
        responseTime: Math.round(avgResponseTime * 10) / 10,
        successRate: Math.round(successRate * 10) / 10,
        userSatisfaction: Math.round(userSatisfaction * 10) / 10
      };
    } catch (error) {
      console.error('Error calculating performance metrics:', error);
      return {
        responseTime: 0,
        successRate: 0,
        userSatisfaction: 0
      };
    }
  }

  async trackEvent(eventName: string, properties: Record<string, any> = {}) {
    try {
      // In a real app, you might send this to an analytics service like Mixpanel, Amplitude, etc.
      console.log('Analytics Event:', eventName, properties);
      
      // For now, we'll store basic events in a simple format
      const { error } = await supabase
        .from('analytics_events')
        .insert({
          event_name: eventName,
          properties: properties,
          user_id: properties.userId || null,
          created_at: new Date().toISOString()
        });

      if (error) {
        console.warn('Failed to track analytics event:', error);
      }
    } catch (error) {
      console.warn('Analytics tracking error:', error);
    }
  }

  async getCommunityStats() {
    try {
      const { data: userStats } = await supabase
        .from('user_profiles')
        .select('role, is_verified, created_at');

      const { data: requestStats } = await supabase
        .from('help_requests')
        .select('category, status, urgency, created_at');

      const totalUsers = userStats?.length || 0;
      const verifiedUsers = userStats?.filter(u => u.is_verified).length || 0;
      const helpers = userStats?.filter(u => u.role === 'helper' || u.role === 'both').length || 0;
      
      const totalRequests = requestStats?.length || 0;
      const completedRequests = requestStats?.filter(r => r.status === 'completed').length || 0;
      const activeRequests = requestStats?.filter(r => r.status === 'pending' || r.status === 'in_progress').length || 0;

      return {
        users: {
          total: totalUsers,
          verified: verifiedUsers,
          helpers: helpers,
          verificationRate: totalUsers > 0 ? (verifiedUsers / totalUsers) * 100 : 0
        },
        requests: {
          total: totalRequests,
          completed: completedRequests,
          active: activeRequests,
          completionRate: totalRequests > 0 ? (completedRequests / totalRequests) * 100 : 0
        },
        growth: {
          newUsersThisWeek: userStats?.filter(u => 
            new Date(u.created_at) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
          ).length || 0,
          newRequestsThisWeek: requestStats?.filter(r => 
            new Date(r.created_at) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
          ).length || 0
        }
      };
    } catch (error) {
      console.error('Error getting community stats:', error);
      throw error;
    }
  }
}

export const analyticsService = new AnalyticsService();