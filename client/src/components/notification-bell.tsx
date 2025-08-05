import { Bell, Check, X, MapPin, Percent, Store, TrendingDown } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useNotifications, type NotificationData } from '@/hooks/use-notifications';
import { formatDistance } from 'date-fns';

const getNotificationIcon = (type: NotificationData['type']) => {
  switch (type) {
    case 'new_offer':
      return <Percent className="w-4 h-4 text-green-600" />;
    case 'location_alert':
      return <MapPin className="w-4 h-4 text-blue-600" />;
    case 'price_drop':
      return <TrendingDown className="w-4 h-4 text-orange-600" />;
    case 'merchant_update':
      return <Store className="w-4 h-4 text-purple-600" />;
    default:
      return <Bell className="w-4 h-4 text-gray-600" />;
  }
};

const getNotificationColor = (type: NotificationData['type']) => {
  switch (type) {
    case 'new_offer':
      return 'bg-green-50 border-green-200';
    case 'location_alert':
      return 'bg-blue-50 border-blue-200';
    case 'price_drop':
      return 'bg-orange-50 border-orange-200';
    case 'merchant_update':
      return 'bg-purple-50 border-purple-200';
    default:
      return 'bg-gray-50 border-gray-200';
  }
};

export default function NotificationBell() {
  const { 
    notifications, 
    unreadCount, 
    markAsRead, 
    markAllAsRead, 
    clearNotifications,
    requestPermission,
    permissionStatus 
  } = useNotifications();
  const [isOpen, setIsOpen] = useState(false);

  const handleNotificationClick = (notification: NotificationData) => {
    markAsRead(notification.id);
    if (notification.offerId) {
      // Navigate to offer details
      window.location.href = `/offers/${notification.offerId}`;
    }
  };

  const enableNotifications = async () => {
    await requestPermission();
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="relative">
          <Bell className="w-5 h-5 text-white" />
          {unreadCount > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0 text-xs"
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="p-4 border-b">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">Notifications</h3>
            <div className="flex gap-2">
              {unreadCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={markAllAsRead}
                  className="h-8 px-2 text-xs"
                >
                  <Check className="w-3 h-3 mr-1" />
                  Mark all read
                </Button>
              )}
              {notifications.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearNotifications}
                  className="h-8 px-2 text-xs"
                >
                  <X className="w-3 h-3 mr-1" />
                  Clear all
                </Button>
              )}
            </div>
          </div>
        </div>

        {permissionStatus !== 'granted' && (
          <div className="p-4 bg-blue-50 border-b">
            <div className="text-sm text-blue-800 mb-2">
              Enable notifications to get instant alerts for nearby offers!
            </div>
            <Button 
              size="sm" 
              onClick={enableNotifications}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Bell className="w-3 h-3 mr-1" />
              Enable Notifications
            </Button>
          </div>
        )}

        <ScrollArea className="h-[400px]">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <Bell className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p className="text-sm">No notifications yet</p>
              <p className="text-xs text-gray-400 mt-1">
                You'll receive alerts for nearby offers and updates
              </p>
            </div>
          ) : (
            <div className="p-2">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-3 mb-2 rounded-lg border cursor-pointer transition-all hover:shadow-sm ${
                    getNotificationColor(notification.type)
                  } ${notification.isRead ? 'opacity-60' : ''}`}
                  onClick={() => handleNotificationClick(notification)}
                >
                  <div className="flex items-start gap-3">
                    {getNotificationIcon(notification.type)}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between">
                        <h4 className={`text-sm font-medium truncate ${
                          notification.isRead ? 'text-gray-600' : 'text-gray-900'
                        }`}>
                          {notification.title}
                        </h4>
                        {!notification.isRead && (
                          <div className="w-2 h-2 bg-blue-600 rounded-full flex-shrink-0 mt-2" />
                        )}
                      </div>
                      <p className={`text-xs mt-1 ${
                        notification.isRead ? 'text-gray-500' : 'text-gray-700'
                      }`}>
                        {notification.message}
                      </p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-gray-400">
                          {formatDistance(notification.timestamp, new Date(), { addSuffix: true })}
                        </span>
                        {notification.distance && (
                          <span className="text-xs text-blue-600 font-medium">
                            {Math.round(notification.distance * 1000)}m away
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}