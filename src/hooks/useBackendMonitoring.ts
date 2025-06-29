import { useState, useEffect } from 'react';
import { backendService, SystemHealth, UserStatistics } from '../services/backendService';

export const useSystemHealth = (refreshInterval: number = 30000) => {
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchHealth = async () => {
    try {
      setError(null);
      const healthData = await backendService.getSystemHealth();
      setHealth(healthData);
    } catch (err: any) {
      console.error('Error fetching system health:', err);
      setError(err.message || 'Failed to fetch system health');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();

    const interval = setInterval(fetchHealth, refreshInterval);
    return () => clearInterval(interval);
  }, [refreshInterval]);

  return { health, isLoading, error, refresh: fetchHealth };
};

export const useUserStatistics = (userId?: string) => {
  const [statistics, setStatistics] = useState<UserStatistics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStatistics = async () => {
    if (!userId) {
      setIsLoading(false);
      return;
    }

    try {
      setError(null);
      const stats = await backendService.getUserStatistics(userId);
      setStatistics(stats);
    } catch (err: any) {
      console.error('Error fetching user statistics:', err);
      setError(err.message || 'Failed to fetch user statistics');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStatistics();
  }, [userId]);

  return { statistics, isLoading, error, refresh: fetchStatistics };
};

export const useSystemLogs = (level?: string, category?: string, limit: number = 50) => {
  const [logs, setLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLogs = async () => {
    try {
      setError(null);
      const logsData = await backendService.getSystemLogs(level, category, limit);
      setLogs(logsData);
    } catch (err: any) {
      console.error('Error fetching system logs:', err);
      setError(err.message || 'Failed to fetch system logs');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [level, category, limit]);

  return { logs, isLoading, error, refresh: fetchLogs };
};

export const usePerformanceMonitoring = () => {
  const [metrics, setMetrics] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMetrics = async () => {
    try {
      setError(null);
      const metricsData = await backendService.getPerformanceMetrics();
      setMetrics(metricsData);
    } catch (err: any) {
      console.error('Error fetching performance metrics:', err);
      setError(err.message || 'Failed to fetch performance metrics');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();

    // Refresh every 5 minutes
    const interval = setInterval(fetchMetrics, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  return { metrics, isLoading, error, refresh: fetchMetrics };
};

export const useEmergencyContacts = (userId?: string) => {
  const [contacts, setContacts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchContacts = async () => {
    if (!userId) {
      setIsLoading(false);
      return;
    }

    try {
      setError(null);
      const contactsData = await backendService.getEmergencyContacts(userId);
      setContacts(contactsData);
    } catch (err: any) {
      console.error('Error fetching emergency contacts:', err);
      setError(err.message || 'Failed to fetch emergency contacts');
    } finally {
      setIsLoading(false);
    }
  };

  const addContact = async (name: string, phone: string, relationship?: string, isPrimary?: boolean) => {
    try {
      const newContact = await backendService.createEmergencyContact(name, phone, relationship, isPrimary);
      setContacts(prev => [newContact, ...prev]);
      return newContact;
    } catch (error) {
      console.error('Error adding emergency contact:', error);
      throw error;
    }
  };

  const updateContact = async (contactId: string, updates: any) => {
    try {
      const updatedContact = await backendService.updateEmergencyContact(contactId, updates);
      setContacts(prev => prev.map(contact => 
        contact.id === contactId ? updatedContact : contact
      ));
      return updatedContact;
    } catch (error) {
      console.error('Error updating emergency contact:', error);
      throw error;
    }
  };

  const deleteContact = async (contactId: string) => {
    try {
      await backendService.deleteEmergencyContact(contactId);
      setContacts(prev => prev.filter(contact => contact.id !== contactId));
    } catch (error) {
      console.error('Error deleting emergency contact:', error);
      throw error;
    }
  };

  useEffect(() => {
    fetchContacts();
  }, [userId]);

  return { 
    contacts, 
    isLoading, 
    error, 
    refresh: fetchContacts,
    addContact,
    updateContact,
    deleteContact
  };
};