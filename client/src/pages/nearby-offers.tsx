import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Header from "@/components/header";
import OfferCard from "@/components/offer-card";
import OfferModal from "@/components/offer-modal";
import BottomNavigation from "@/components/bottom-navigation";
import { type Offer, type Bank } from "@shared/schema";
import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NearbyOffers() {
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);
  const [locationEnabled, setLocationEnabled] = useState<boolean>(false);

  const { data: offers } = useQuery<Offer[]>({
    queryKey: ["/api/offers"],
  });

  const { data: banks } = useQuery<Bank[]>({
    queryKey: ["/api/banks"],
  });

  const handleEnableLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          console.log("Location enabled:", position.coords);
          setLocationEnabled(true);
        },
        (error) => {
          console.error("Location error:", error);
        }
      );
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header title="Nearby Offers" />
      
      <div className="px-4 py-4">
        {!locationEnabled ? (
          <div className="text-center py-12">
            <MapPin className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-800 mb-2">
              Enable Location Access
            </h3>
            <p className="text-gray-600 text-sm mb-6">
              Allow location access to discover nearby merchant offers and deals
            </p>
            <Button 
              onClick={handleEnableLocation}
              className="bg-[hsl(var(--trust-blue))] hover:bg-[hsl(var(--trust-blue))]/90"
            >
              <MapPin className="w-4 h-4 mr-2" />
              Enable Location
            </Button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-800">Nearby Offers</h2>
              <span className="text-sm text-gray-500">
                Within 5km
              </span>
            </div>
            
            <div className="space-y-4 pb-24">
              {offers && offers.length > 0 ? (
                offers.slice(0, 2).map((offer) => (
                  <OfferCard
                    key={offer.id}
                    offer={offer}
                    bank={banks?.find(b => b.id === offer.bankId)}
                    onClick={() => setSelectedOffer(offer)}
                  />
                ))
              ) : (
                <div className="text-center py-8">
                  <p className="text-gray-500">No nearby offers found</p>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <BottomNavigation currentTab="nearby" />
      
      {selectedOffer && (
        <OfferModal
          offer={selectedOffer}
          bank={banks?.find(b => b.id === selectedOffer.bankId)}
          onClose={() => setSelectedOffer(null)}
        />
      )}
    </div>
  );
}
