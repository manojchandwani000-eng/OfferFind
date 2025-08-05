import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";

interface NotificationState {
  permission: NotificationPermission;
  isSupported: boolean;
  isSubscribed: boolean;
}

interface PushNotificationOptions {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  tag?: string;
  data?: any;
  requireInteraction?: boolean;
  actions?: Array<{
    action: string;
    title: string;
    icon?: string;
  }>;
}

export function useNotifications() {
  const { toast } = useToast();
  const [state, setState] = useState<NotificationState>({
    permission: "default",
    isSupported: false,
    isSubscribed: false,
  });

  useEffect(() => {
    // Check if notifications are supported
    const isSupported = "Notification" in window && "serviceWorker" in navigator;
    
    setState(prev => ({
      ...prev,
      isSupported,
      permission: isSupported ? Notification.permission : "denied",
    }));

    // Check if user is already subscribed
    if (isSupported) {
      checkSubscriptionStatus();
    }
  }, []);

  const checkSubscriptionStatus = async () => {
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      
      setState(prev => ({
        ...prev,
        isSubscribed: !!subscription,
      }));
    } catch (error) {
      console.error("Error checking subscription status:", error);
    }
  };

  const requestPermission = async (): Promise<boolean> => {
    if (!state.isSupported) {
      toast({
        title: "Notifications Not Supported",
        description: "Your browser doesn't support push notifications",
        variant: "destructive",
      });
      return false;
    }

    try {
      const permission = await Notification.requestPermission();
      
      setState(prev => ({
        ...prev,
        permission,
      }));

      if (permission === "granted") {
        toast({
          title: "Notifications Enabled!",
          description: "You'll receive location-based offer alerts",
        });
        return true;
      } else if (permission === "denied") {
        toast({
          title: "Notifications Blocked",
          description: "Enable notifications in browser settings to receive offer alerts",
          variant: "destructive",
        });
      }
      
      return false;
    } catch (error) {
      console.error("Error requesting notification permission:", error);
      toast({
        title: "Permission Error",
        description: "Failed to request notification permission",
        variant: "destructive",
      });
      return false;
    }
  };

  const showNotification = async (options: PushNotificationOptions): Promise<void> => {
    if (state.permission !== "granted") {
      // Fallback to toast notification
      toast({
        title: options.title,
        description: options.body,
      });
      return;
    }

    try {
      const notificationOptions: NotificationOptions = {
        body: options.body,
        icon: options.icon || "/icon-192x192.png",
        badge: options.badge || "/badge-72x72.png",
        tag: options.tag || "badaoffer-notification",
        data: options.data,
        requireInteraction: options.requireInteraction || false,
      };

      // Use service worker if available, otherwise use direct notification
      if ("serviceWorker" in navigator) {
        const registration = await navigator.serviceWorker.ready;
        await registration.showNotification(options.title, notificationOptions);
      } else {
        new Notification(options.title, notificationOptions);
      }
    } catch (error) {
      console.error("Error showing notification:", error);
      // Fallback to toast
      toast({
        title: options.title,
        description: options.body,
      });
    }
  };

  const subscribeToNotifications = async (userId: string): Promise<boolean> => {
    if (!state.isSupported || state.permission !== "granted") {
      return false;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      
      // Generate VAPID key for push subscription
      const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY || 
        "BEl62iUYgUivxIkv69yViEuiBIa40HnvfzMrNklhHR6r1I_O8N88iFLJB2VNkJKW_N3MYVrHSRE2LtjHPG6fWZY";
      
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });

      // Send subscription to server
      const response = await fetch("/api/notifications/subscribe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("badaoffer_token")}`,
        },
        body: JSON.stringify({
          userId,
          subscription,
          endpoint: subscription.endpoint,
          keys: {
            p256dh: subscription.getKey("p256dh"),
            auth: subscription.getKey("auth"),
          },
        }),
      });

      if (response.ok) {
        setState(prev => ({ ...prev, isSubscribed: true }));
        toast({
          title: "Push Notifications Enabled!",
          description: "You'll receive real-time offer alerts",
        });
        return true;
      }
      
      return false;
    } catch (error) {
      console.error("Error subscribing to notifications:", error);
      toast({
        title: "Subscription Failed",
        description: "Failed to enable push notifications",
        variant: "destructive",
      });
      return false;
    }
  };

  const unsubscribeFromNotifications = async (): Promise<void> => {
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      
      if (subscription) {
        await subscription.unsubscribe();
        setState(prev => ({ ...prev, isSubscribed: false }));
        
        toast({
          title: "Notifications Disabled",
          description: "You won't receive push notifications anymore",
        });
      }
    } catch (error) {
      console.error("Error unsubscribing from notifications:", error);
    }
  };

  // Demo notification for testing
  const showDemoNotification = () => {
    showNotification({
      title: "🎯 Nearby Offer Alert!",
      body: "Get 20% off at McDonald's - Only 150m away!",
      tag: "demo-location-alert",
      requireInteraction: true,
      data: {
        type: "location_alert",
        offerId: "demo-offer-123",
        distance: 150,
      },
      actions: [
        {
          action: "view",
          title: "View Offer",
          icon: "/icon-view.png",
        },
        {
          action: "dismiss",
          title: "Dismiss",
          icon: "/icon-dismiss.png",
        },
      ],
    });
  };

  return {
    ...state,
    requestPermission,
    showNotification,
    subscribeToNotifications,
    unsubscribeFromNotifications,
    showDemoNotification,
  };
}

// Helper function to convert VAPID key
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  
  return outputArray;
}