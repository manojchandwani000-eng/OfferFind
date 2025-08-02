import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Header from "@/components/header";
import OfferCard from "@/components/offer-card";
import OfferModal from "@/components/offer-modal";
import BottomNavigation from "@/components/bottom-navigation";
import { type Offer, type Bank, type Bookmark } from "@shared/schema";
import { Bookmark as BookmarkIcon } from "lucide-react";

export default function SavedOffers() {
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);

  const { data: bookmarks } = useQuery<Bookmark[]>({
    queryKey: ["/api/bookmarks"],
  });

  const { data: offers } = useQuery<Offer[]>({
    queryKey: ["/api/offers"],
  });

  const { data: banks } = useQuery<Bank[]>({
    queryKey: ["/api/banks"],
  });

  const savedOffers = offers?.filter(offer => 
    bookmarks?.some(bookmark => bookmark.offerId === offer.id)
  ) || [];

  return (
    <div className="min-h-screen bg-gray-50">
      <Header title="Saved Offers" />
      
      <div className="px-4 py-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-800">Your Bookmarks</h2>
          <span className="text-sm text-gray-500">
            {savedOffers.length} saved
          </span>
        </div>
        
        <div className="space-y-4 pb-24">
          {savedOffers.length > 0 ? (
            savedOffers.map((offer) => (
              <OfferCard
                key={offer.id}
                offer={offer}
                bank={banks?.find(b => b.id === offer.bankId)}
                onClick={() => setSelectedOffer(offer)}
              />
            ))
          ) : (
            <div className="text-center py-12">
              <BookmarkIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-800 mb-2">
                No Saved Offers
              </h3>
              <p className="text-gray-600 text-sm">
                Start exploring offers and save your favorites here
              </p>
            </div>
          )}
        </div>
      </div>

      <BottomNavigation currentTab="saved" />
      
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
