import { supabase, createNotification, batchCreateNotifications } from '../lib/supabase';

export interface NotificationTemplate {
  type: 'help_request' | 'help_response' | 'emergency_alert' | 'system';
  title: string;
  message: string;
  data?: Record<string, any>;
}

class NotificationService {
  async requestNotificationPermission(): Promise<boolean> {
    if (!('Notification' in window)) {
      console.warn('This browser does not support notifications');
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    if (Notification.permission === 'denied') {
      return false;
    }

    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }

  async sendNotification(userId: string, template: NotificationTemplate) {
    try {
      const notification = await createNotification({
        user_id: userId,
        type: template.type,
        title: template.title,
        message: template.message,
        data: template.data || {},
        is_read: false
      });

      // Send browser notification if permission granted
      if (Notification.permission === 'granted') {
        new Notification(template.title, {
          body: template.message,
          icon: '/favicon.svg',
          tag: notification.id,
          requireInteraction: template.type === 'emergency_alert'
        });
      }

      return notification;
    } catch (error) {
      console.error('Error sending notification:', error);
      throw error;
    }
  }

  async sendBulkNotifications(notifications: Array<{ userId: string; template: NotificationTemplate }>) {
    try {
      const notificationData = notifications.map(({ userId, template }) => ({
        user_id: userId,
        type: template.type,
        title: template.title,
        message: template.message,
        data: template.data || {},
        is_read: false
      }));

      const result = await batchCreateNotifications(notificationData);

      // Send browser notifications for each
      if (Notification.permission === 'granted') {
        notifications.forEach(({ template }) => {
          new Notification(template.title, {
            body: template.message,
            icon: '/favicon.svg',
            requireInteraction: template.type === 'emergency_alert'
          });
        });
      }

      return result;
    } catch (error) {
      console.error('Error sending bulk notifications:', error);
      throw error;
    }
  }

  // Predefined notification templates
  getHelpRequestTemplate(category: string, location: string): NotificationTemplate {
    return {
      type: 'help_request',
      title: 'New Help Request Nearby',
      message: `Someone needs ${category} assistance near ${location}`,
      data: { category, location }
    };
  }

  getHelpResponseTemplate(helperName: string, category: string): NotificationTemplate {
    return {
      type: 'help_response',
      title: 'Helper Responded!',
      message: `${helperName} has offered to help with your ${category} request`,
      data: { helperName, category }
    };
  }

  getEmergencyAlertTemplate(alertType: string, area: string): NotificationTemplate {
    return {
      type: 'emergency_alert',
      title: 'Emergency Alert',
      message: `${alertType} alert for ${area}. Please stay safe and follow local authorities' instructions.`,
      data: { alertType, area, priority: 'high' }
    };
  }

  getSystemNotificationTemplate(title: string, message: string, data?: Record<string, any>): NotificationTemplate {
    return {
      type: 'system',
      title,
      message,
      data
    };
  }

  async notifyNearbyHelpers(requestId: string, category: string, lat: number, lng: number, radius: number = 10) {
    try {
      // Use the database function to find and notify nearby helpers
      const { data, error } = await supabase.rpc('auto_match_help_request', {
        request_id: requestId
      });

      if (error) throw error;

      console.log('Notified nearby helpers:', data);
      return data;
    } catch (error) {
      console.error('Error notifying nearby helpers:', error);
      throw error;
    }
  }

  async sendEmergencyBroadcast(alertType: string, area: string, message: string) {
    try {
      // Get all users in the affected area (simplified - in real app would use geolocation)
      const { data: users, error } = await supabase
        .from('user_profiles')
        .select('id')
        .ilike('location', `%${area}%`)
        .limit(1000);

      if (error) throw error;

      if (users && users.length > 0) {
        const notifications = users.map(user => ({
          userId: user.id,
          template: this.getEmergencyAlertTemplate(alertType, area)
        }));

        await this.sendBulkNotifications(notifications);
        console.log(`Emergency broadcast sent to ${users.length} users in ${area}`);
      }
    } catch (error) {
      console.error('Error sending emergency broadcast:', error);
      throw error;
    }
  }

  async scheduleNotification(userId: string, template: NotificationTemplate, delayMinutes: number) {
    // In a real app, you'd use a job queue like Bull or a cron service
    setTimeout(async () => {
      await this.sendNotification(userId, template);
    }, delayMinutes * 60 * 1000);
  }
}

export const notificationService = new NotificationService();