import { useState, useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';

export interface NotificationData {
  id: string;
  title: string;
  message: string;
  type: 'new_offer' | 'location_alert' | 'price_drop' | 'merchant_update';
  timestamp: Date;
  isRead: boolean;
  offerId?: string;
  merchantId?: string;
  distance?: number;
}

interface UseNotificationsReturn {
  notifications: NotificationData[];
  unreadCount: number;
  requestPermission: () => Promise<boolean>;
  showNotification: (data: Omit<NotificationData, 'id' | 'timestamp' | 'isRead'>) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearNotifications: () => void;
  permissionStatus: NotificationPermission;
}

export function useNotifications(): UseNotificationsReturn {
  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermission>(
    typeof window !== 'undefined' && 'Notification' in window 
      ? Notification.permission 
      : 'denied'
  );
  const { toast } = useToast();

  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (!('Notification' in window)) {
      toast({
        title: "Notifications not supported",
        description: "Your browser doesn't support notifications",
        variant: "destructive",
      });
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    const permission = await Notification.requestPermission();
    setPermissionStatus(permission);
    
    if (permission === 'granted') {
      toast({
        title: "Notifications enabled!",
        description: "You'll now receive alerts for nearby offers",
      });
      return true;
    } else {
      toast({
        title: "Notifications blocked",
        description: "Enable notifications in browser settings to get alerts",
        variant: "destructive",
      });
      return false;
    }
  }, [toast]);

  const showNotification = useCallback((data: Omit<NotificationData, 'id' | 'timestamp' | 'isRead'>) => {
    const notification: NotificationData = {
      ...data,
      id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
      isRead: false,
    };

    // Add to local notifications
    setNotifications(prev => [notification, ...prev]);

    // Show browser notification if permission granted
    if (Notification.permission === 'granted') {
      const browserNotification = new Notification(data.title, {
        body: data.message,
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        tag: data.type,
        requireInteraction: data.type === 'location_alert',
        data: {
          offerId: data.offerId,
          merchantId: data.merchantId,
          distance: data.distance,
        }
      });

      browserNotification.onclick = () => {
        window.focus();
        if (data.offerId) {
          // Navigate to offer details
          window.location.href = `/offers/${data.offerId}`;
        }
        browserNotification.close();
      };

      // Auto close after 10 seconds for non-location alerts
      if (data.type !== 'location_alert') {
        setTimeout(() => {
          browserNotification.close();
        }, 10000);
      }
    }

    // Show toast notification as backup
    toast({
      title: data.title,
      description: data.message,
      duration: data.type === 'location_alert' ? 8000 : 5000,
    });
  }, [toast]);

  const markAsRead = useCallback((id: string) => {
    setNotifications(prev => 
      prev.map(notif => 
        notif.id === id ? { ...notif, isRead: true } : notif
      )
    );
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications(prev => 
      prev.map(notif => ({ ...notif, isRead: true }))
    );
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  // Auto-request permission on first visit if not already set
  useEffect(() => {
    if (permissionStatus === 'default') {
      // Delay request to avoid immediate prompt
      const timer = setTimeout(() => {
        requestPermission();
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [permissionStatus, requestPermission]);

  return {
    notifications,
    unreadCount,
    requestPermission,
    showNotification,
    markAsRead,
    markAllAsRead,
    clearNotifications,
    permissionStatus,
  };
}