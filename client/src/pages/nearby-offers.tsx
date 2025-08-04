import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MapPin, Clock, CreditCard, Tag, RefreshCw, AlertCircle, Navigation, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useGeolocation } from "@/hooks/use-geolocation";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/header";
import BottomNavigation from "@/components/bottom-navigation";

interface NearbyOffer {
  id: string;
  title: string;
  description: string;
  fullDescription: string;
  bankId: string;
  categoryId: string;
  merchantId: string | null;
  cardType: string;
  discountValue: string;
  validUntil: string;
  image: string;
  distance: number;
  merchantLocation?: {
    id: string;
    name: string;
    address: string;
    latitude: string;
    longitude: string;
    city: string;
  };
}

export default function NearbyOffers() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [notificationEnabled, setNotificationEnabled] = useState(false);
  const [lastNotificationCheck, setLastNotificationCheck] = useState<number>(0);
  
  // Use real geolocation hook
  const { 
    latitude, 
    longitude, 
    error: locationError, 
    loading: locationLoading, 
    refreshLocation 
  } = useGeolocation({ 
    enableHighAccuracy: true, 
    timeout: 10000,
    watch: true // Watch for location changes
  });

  // Fetch nearby offers using real location data
  const { data: nearbyOffers, isLoading, error, refetch } = useQuery<NearbyOffer[]>({
    queryKey: ['/api/nearby-offers', latitude, longitude],
    queryFn: async () => {
      if (!latitude || !longitude) return [];
      
      const response = await fetch(
        `/api/nearby-offers?latitude=${latitude}&longitude=${longitude}&radius=5`
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch nearby offers');
      }
      
      return response.json();
    },
    enabled: !!(latitude && longitude),
    staleTime: 2 * 60 * 1000, // 2 minutes - refresh frequently for location-based data
  });

  // Check for location-based offers (Domino's-style notifications)
  const checkLocationOffersMutation = useMutation({
    mutationFn: async ({ userId, lat, lng }: { userId: string; lat: number; lng: number }) => {
      const response = await fetch('/api/check-location-offers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, latitude: lat, longitude: lng }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to check location offers');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      if (data.matches && data.matches.length > 0) {
        // Show real-time notification for nearby offers
        data.matches.forEach((match: any) => {
          toast({
            title: `🎯 Near ${match.merchant.name}!`,
            description: `${match.offer.discountValue} off with your ${match.matchingCards[0]?.cardType || 'card'} - ${Math.round(match.distance * 1000)}m away`,
            duration: 8000,
          });
        });
      }
    },
  });

  // Auto-check for location-based offers when user moves
  useEffect(() => {
    if (latitude && longitude && notificationEnabled) {
      const now = Date.now();
      // Check every 30 seconds to avoid spam
      if (now - lastNotificationCheck > 30000) { 
        checkLocationOffersMutation.mutate({ 
          userId: 'default_user', // In real app, use actual user ID
          lat: latitude, 
          lng: longitude 
        });
        setLastNotificationCheck(now);
      }
    }
  }, [latitude, longitude, notificationEnabled, lastNotificationCheck]);

  const enableNotifications = () => {
    setNotificationEnabled(true);
    toast({
      title: "🔔 Location Notifications Enabled",
      description: "You'll get alerts when you're near merchants with card offers!",
    });
  };

  const formatDistance = (distance: number) => {
    if (distance < 1) {
      return `${Math.round(distance * 1000)}m`;
    }
    return `${distance.toFixed(1)}km`;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header title="Nearby Offers" />
      
      <div className="px-4 py-4">
        {/* Location Status */}
        {locationError && (
          <Alert className="mb-4 border-red-200 bg-red-50">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-red-800">
              {locationError} 
              <Button 
                variant="link" 
                size="sm" 
                onClick={refreshLocation}
                className="p-0 ml-2 h-auto text-red-600"
              >
                Try Again
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {locationLoading && (
          <Alert className="mb-4 border-blue-200 bg-blue-50">
            <Navigation className="h-4 w-4 animate-pulse" />
            <AlertDescription className="text-blue-800">
              Getting your location...
            </AlertDescription>
          </Alert>
        )}

        {latitude && longitude && !notificationEnabled && (
          <Alert className="mb-4 border-amber-200 bg-amber-50">
            <Bell className="h-4 w-4" />
            <AlertDescription className="text-amber-800">
              Enable notifications to get Domino's-style alerts when you're near offers!
              <Button 
                variant="link" 
                size="sm" 
                onClick={enableNotifications}
                className="p-0 ml-2 h-auto text-amber-600"
              >
                Enable Now
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {notificationEnabled && (
          <div className="mb-4 p-3 bg-green-50 rounded-lg border border-green-200">
            <div className="flex items-center gap-2 text-green-800 text-sm">
              <Bell className="h-4 w-4" />
              <span>Real-time location notifications enabled</span>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => {
                  refreshLocation();
                  refetch();
                }}
                disabled={locationLoading || isLoading}
                className="ml-auto"
              >
                <RefreshCw className={`h-4 w-4 ${(locationLoading || isLoading) ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </div>
        )}

        {/* Location Info */}
        {latitude && longitude && (
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-800">Nearby Offers</h2>
            <span className="text-sm text-gray-500">
              {nearbyOffers?.length || 0} offers within 5km
            </span>
          </div>
        )}

        {/* Loading State */}
        {isLoading && latitude && longitude && (
          <div className="flex justify-center items-center py-8">
            <RefreshCw className="h-6 w-6 animate-spin text-gray-400" />
            <span className="ml-2 text-gray-600">Finding nearby offers...</span>
          </div>
        )}

        {/* Offers List */}
        {nearbyOffers && nearbyOffers.length > 0 && (
          <div className="space-y-4 pb-24">
            {nearbyOffers.map((offer) => (
              <Card key={offer.id} className="overflow-hidden border-0 shadow-sm">
                <div className="relative">
                  <img 
                    src={offer.image} 
                    alt={offer.title}
                    className="w-full h-32 object-cover"
                  />
                  <div className="absolute top-2 right-2 bg-red-500 text-white px-2 py-1 rounded-full text-xs font-bold">
                    {offer.discountValue}
                  </div>
                  <div className="absolute bottom-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-xs">
                    {formatDistance(offer.distance)} away
                  </div>
                  <div className="absolute top-2 left-2">
                    <Badge variant="secondary" className="bg-green-500 text-white">
                      <MapPin className="h-3 w-3 mr-1" />
                      NEARBY
                    </Badge>
                  </div>
                </div>
                
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <CardTitle className="text-lg">{offer.title}</CardTitle>
                      {offer.merchantLocation && (
                        <CardDescription className="text-sm text-gray-600">
                          {offer.merchantLocation.address}
                        </CardDescription>
                      )}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-0">
                  <p className="text-sm text-gray-700 mb-3">
                    {offer.description}
                  </p>
                  
                  <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      <span>Valid till {offer.validUntil}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <CreditCard className="h-3 w-3" />
                      <span>{offer.cardType}</span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button className="flex-1" size="sm">
                      <Tag className="h-4 w-4 mr-1" />
                      Use Offer
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        if (offer.merchantLocation) {
                          const url = `https://maps.google.com/?q=${offer.merchantLocation.latitude},${offer.merchantLocation.longitude}`;
                          window.open(url, '_blank');
                        }
                      }}
                    >
                      <Navigation className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* No Location Permission */}
        {!latitude && !longitude && !locationLoading && (
          <div className="text-center py-12">
            <MapPin className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-800 mb-2">
              Location Access Required
            </h3>
            <p className="text-gray-600 text-sm mb-6">
              Enable location to discover personalized offers from merchants around you and get real-time notifications like Domino's!
            </p>
            <Button 
              onClick={refreshLocation}
              className="bg-[hsl(var(--trust-blue))] hover:bg-[hsl(var(--trust-blue))]/90"
            >
              <MapPin className="h-4 w-4 mr-2" />
              Enable Location Access
            </Button>
          </div>
        )}

        {/* No Nearby Offers */}
        {nearbyOffers && nearbyOffers.length === 0 && latitude && longitude && !isLoading && (
          <div className="text-center py-12">
            <MapPin className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-800 mb-2">
              No Nearby Offers
            </h3>
            <p className="text-gray-600 text-sm mb-6">
              No offers found within 5km of your current location. Try refreshing or check back later.
            </p>
            <Button onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        )}
      </div>

      <BottomNavigation currentTab="nearby" />
    </div>
  );
}
