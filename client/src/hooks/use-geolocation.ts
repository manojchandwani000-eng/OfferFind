import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { notificationService } from '@/services/notification-service';

interface LocationState {
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  error: string | null;
  loading: boolean;
  timestamp: number | null;
  permissionDenied: boolean;
}

interface GeolocationOptions {
  enableHighAccuracy?: boolean;
  timeout?: number;
  maximumAge?: number;
  watch?: boolean;
  enableLocationAlerts?: boolean;
  userId?: string;
}

export function useGeolocation(options: GeolocationOptions = {}) {
  const [location, setLocation] = useState<LocationState>({
    latitude: null,
    longitude: null,
    accuracy: null,
    error: null,
    loading: true,
    timestamp: null,
    permissionDenied: false,
  });

  const {
    enableHighAccuracy = true,
    timeout = 10000,
    maximumAge = 60000,
    watch = false,
    enableLocationAlerts = true,
    userId = 'demo_user_1',
  } = options;

  const { toast } = useToast();

  useEffect(() => {
    if (!navigator.geolocation) {
      setLocation(prev => ({
        ...prev,
        error: 'Geolocation is not supported by this browser',
        loading: false,
      }));
      return;
    }

    const handleSuccess = async (position: GeolocationPosition) => {
      setLocation({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        error: null,
        loading: false,
        timestamp: position.timestamp,
        permissionDenied: false,
      });

      // Check for location-based offers when position updates
      if (enableLocationAlerts && userId) {
        try {
          await notificationService.checkLocationOffers(
            userId,
            position.coords.latitude,
            position.coords.longitude
          );
        } catch (error) {
          console.error('Failed to check location offers:', error);
        }
      }
    };

    const handleError = (error: GeolocationPositionError) => {
      let errorMessage = 'Unknown geolocation error';
      let permissionDenied = false;
      
      switch (error.code) {
        case error.PERMISSION_DENIED:
          errorMessage = 'Location access denied by user';
          permissionDenied = true;
          toast({
            title: "Location Access Needed",
            description: "Please enable location access to get nearby offers and real-time alerts",
            variant: "destructive",
          });
          break;
        case error.POSITION_UNAVAILABLE:
          errorMessage = 'Location information unavailable';
          break;
        case error.TIMEOUT:
          errorMessage = 'Location request timed out';
          break;
      }

      setLocation(prev => ({
        ...prev,
        error: errorMessage,
        loading: false,
        permissionDenied,
      }));
    };

    const geoOptions: PositionOptions = {
      enableHighAccuracy,
      timeout,
      maximumAge,
    };

    let watchId: number | null = null;

    if (watch) {
      watchId = navigator.geolocation.watchPosition(
        handleSuccess,
        handleError,
        geoOptions
      );
    } else {
      navigator.geolocation.getCurrentPosition(
        handleSuccess,
        handleError,
        geoOptions
      );
    }

    return () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [enableHighAccuracy, timeout, maximumAge, watch, enableLocationAlerts, userId, toast]);

  const refreshLocation = () => {
    setLocation(prev => ({ ...prev, loading: true, error: null }));
    
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          error: null,
          loading: false,
          timestamp: position.timestamp,
          permissionDenied: false,
        });

        // Check for offers immediately after manual refresh
        if (enableLocationAlerts && userId) {
          try {
            await notificationService.checkLocationOffers(
              userId,
              position.coords.latitude,
              position.coords.longitude
            );
          } catch (error) {
            console.error('Failed to check location offers:', error);
          }
        }
      },
      (error) => {
        let errorMessage = 'Unknown geolocation error';
        
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Location access denied by user';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Location information unavailable';
            break;
          case error.TIMEOUT:
            errorMessage = 'Location request timed out';
            break;
        }

        setLocation(prev => ({
          ...prev,
          error: errorMessage,
          loading: false,
          permissionDenied,
        }));
      },
      {
        enableHighAccuracy,
        timeout,
        maximumAge: 0, // Force fresh location for manual refresh
      }
    );
  };

  return {
    ...location,
    refreshLocation,
  };
}

// Utility function to calculate distance between two coordinates (Haversine formula)
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c; // Distance in kilometers
  
  return distance;
}

// Check if user is near a merchant location (within specified radius)
export function isNearLocation(
  userLat: number,
  userLon: number,
  merchantLat: number,
  merchantLon: number,
  radiusKm: number = 1 // Default 1km radius
): boolean {
  const distance = calculateDistance(userLat, userLon, merchantLat, merchantLon);
  return distance <= radiusKm;
}