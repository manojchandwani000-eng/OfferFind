import { useState, useEffect } from "react";
import { Bell, Settings, MapPin, Tag, X, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { useNotifications } from "@/hooks/use-notifications";
import { useToast } from "@/hooks/use-toast";

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'location_alert' | 'new_offer' | 'expiring_soon' | 'price_drop' | 'system';
  timestamp: string;
  isRead: boolean;
  data?: any;
}

export function NotificationCenter() {
  const {
    permission,
    isSupported,
    isSubscribed,
    requestPermission,
    showDemoNotification,
    subscribeToNotifications,
    unsubscribeFromNotifications,
  } = useNotifications();
  
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [notificationSettings, setNotificationSettings] = useState({
    location: true,
    newOffers: true,
    expiring: true,
    marketing: false,
  });

  // Initialize notifications
  useEffect(() => {
    setIsLoading(true);
    
    // Simulate loading delay
    const timer = setTimeout(() => {
      const demoNotifications: Notification[] = [
      {
        id: '1',
        title: '🎯 Nearby Offer Alert!',
        message: 'Get 25% off at Starbucks - Only 200m away!',
        type: 'location_alert',
        timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
        isRead: false,
        data: { distance: 200, merchant: 'Starbucks' }
      },
      {
        id: '2',
        title: '🆕 New HDFC Offer Available!',
        message: '15% cashback on dining with HDFC Credit Card',
        type: 'new_offer',
        timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
        isRead: false,
        data: { bank: 'HDFC', category: 'dining' }
      },
      {
        id: '3',
        title: '⏰ Offer Expiring Soon!',
        message: 'Amazon Prime Day offer expires tomorrow',
        type: 'expiring_soon',
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        isRead: true,
        data: { expiresAt: '2025-08-06' }
      }
    ];
    
      setNotifications(demoNotifications);
      setUnreadCount(demoNotifications.filter(n => !n.isRead).length);
      setIsLoading(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  const handleEnableNotifications = async () => {
    const granted = await requestPermission();
    if (granted) {
      // Register service worker
      try {
        if ('serviceWorker' in navigator) {
          await navigator.serviceWorker.register('/sw.js');
        }
        
        // Subscribe to push notifications if user is logged in
        const user = JSON.parse(localStorage.getItem('badaoffer_user') || '{}');
        if (user.id) {
          await subscribeToNotifications(user.id);
        }
      } catch (error) {
        console.error('Service worker registration failed:', error);
      }
    }
  };

  const markAsRead = (notificationId: string) => {
    setNotifications(prev => (prev || []).map(n => 
      n.id === notificationId ? { ...n, isRead: true } : n
    ));
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const markAllAsRead = () => {
    setNotifications(prev => (prev || []).map(n => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  const deleteNotification = (notificationId: string) => {
    setNotifications(prev => {
      const safePrev = prev || [];
      const notification = safePrev.find(n => n.id === notificationId);
      const newNotifications = safePrev.filter(n => n.id !== notificationId);
      
      if (notification && !notification.isRead) {
        setUnreadCount(count => Math.max(0, count - 1));
      }
      
      return newNotifications;
    });
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'location_alert':
        return '🎯';
      case 'new_offer':
        return '🆕';
      case 'expiring_soon':
        return '⏰';
      case 'price_drop':
        return '💰';
      default:
        return '🔔';
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const now = new Date();
    const notificationTime = new Date(timestamp);
    const diffInMinutes = Math.floor((now.getTime() - notificationTime.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-2 -right-2 h-5 w-5 rounded-full p-0 text-xs flex items-center justify-center"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      
      <PopoverContent className="w-96 p-0" align="end">
        <Card className="border-0 shadow-none">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Notifications</CardTitle>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={markAllAsRead}
                  disabled={unreadCount === 0}
                >
                  <Check className="h-4 w-4 mr-1" />
                  Mark all read
                </Button>
              </div>
            </div>
          </CardHeader>
          
          <CardContent className="space-y-4">
            {/* Notification Permission Setup */}
            {isSupported && permission !== 'granted' && (
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-start gap-3">
                  <Bell className="h-5 w-5 text-blue-600 mt-0.5" />
                  <div className="flex-1">
                    <h4 className="font-medium text-blue-900 mb-1">
                      Enable Push Notifications
                    </h4>
                    <p className="text-sm text-blue-700 mb-3">
                      Get instant alerts when you're near participating merchants with great offers!
                    </p>
                    <Button 
                      size="sm" 
                      onClick={handleEnableNotifications}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      Enable Notifications
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Demo Notification Button */}
            {permission === 'granted' && (
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={showDemoNotification}
                  className="flex-1"
                >
                  <MapPin className="h-4 w-4 mr-1" />
                  Test Location Alert
                </Button>
              </div>
            )}

            <Separator />

            {/* Notification Settings */}
            <div className="space-y-3">
              <h4 className="font-medium flex items-center gap-2">
                <Settings className="h-4 w-4" />
                Notification Settings
              </h4>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-blue-600" />
                    <span className="text-sm">Location Alerts</span>
                  </div>
                  <Switch
                    checked={notificationSettings.location}
                    onCheckedChange={(checked) =>
                      setNotificationSettings(prev => ({ ...prev, location: checked }))
                    }
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Tag className="h-4 w-4 text-green-600" />
                    <span className="text-sm">New Offers</span>
                  </div>
                  <Switch
                    checked={notificationSettings.newOffers}
                    onCheckedChange={(checked) =>
                      setNotificationSettings(prev => ({ ...prev, newOffers: checked }))
                    }
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm">⏰</span>
                    <span className="text-sm">Expiring Soon</span>
                  </div>
                  <Switch
                    checked={notificationSettings.expiring}
                    onCheckedChange={(checked) =>
                      setNotificationSettings(prev => ({ ...prev, expiring: checked }))
                    }
                  />
                </div>
              </div>
            </div>

            <Separator />

            {/* Notifications List */}
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {isLoading ? (
                <div className="text-center py-8 text-gray-500">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                  <p className="text-sm">Loading notifications...</p>
                </div>
              ) : (!notifications || notifications.length === 0) ? (
                <div className="text-center py-8 text-gray-500">
                  <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No notifications yet</p>
                </div>
              ) : (
                (notifications || []).map((notification) => (
                  <div
                    key={notification.id}
                    className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                      notification.isRead 
                        ? 'bg-gray-50 border-gray-200' 
                        : 'bg-white border-blue-200 shadow-sm'
                    }`}
                    onClick={() => markAsRead(notification.id)}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-lg">{getNotificationIcon(notification.type)}</span>
                          <h5 className={`text-sm font-medium truncate ${
                            notification.isRead ? 'text-gray-700' : 'text-gray-900'
                          }`}>
                            {notification.title}
                          </h5>
                          {!notification.isRead && (
                            <div className="w-2 h-2 rounded-full bg-blue-600 flex-shrink-0" />
                          )}
                        </div>
                        <p className={`text-xs mb-2 ${
                          notification.isRead ? 'text-gray-500' : 'text-gray-700'
                        }`}>
                          {notification.message}
                        </p>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-400">
                            {formatTimestamp(notification.timestamp)}
                          </span>
                          {notification.type === 'location_alert' && notification.data?.distance && (
                            <Badge variant="outline" className="text-xs">
                              {notification.data.distance}m away
                            </Badge>
                          )}
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteNotification(notification.id);
                        }}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </PopoverContent>
    </Popover>
  );
}