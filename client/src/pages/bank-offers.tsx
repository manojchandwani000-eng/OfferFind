import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Header from "@/components/header";
import BankFilter from "@/components/bank-filter";
import OfferCard from "@/components/offer-card";
import OfferModal from "@/components/offer-modal";
import BottomNavigation from "@/components/bottom-navigation";
import { type Offer, type Bank } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";

export default function BankOffers() {
  const [selectedBank, setSelectedBank] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);

  const { data: offers, isLoading: offersLoading } = useQuery<Offer[]>({
    queryKey: ["/api/offers", "", selectedBank, searchQuery],
  });

  const { data: banks } = useQuery<Bank[]>({
    queryKey: ["/api/banks"],
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <Header 
        searchQuery={searchQuery} 
        onSearchChange={setSearchQuery}
        title="Bank Offers"
      />
      
      <BankFilter 
        banks={banks || []}
        selectedBank={selectedBank}
        onBankSelect={setSelectedBank}
      />
      
      <div className="px-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-800">
            {selectedBank 
              ? `${banks?.find(b => b.id === selectedBank)?.name} Offers`
              : "All Bank Offers"
            }
          </h2>
          <span className="text-sm text-gray-500">
            {offers?.length || 0} offers
          </span>
        </div>
        
        <div className="space-y-4 pb-24">
          {offersLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <Skeleton className="w-full h-24" />
                <div className="p-4 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-full" />
                  <div className="flex justify-between">
                    <Skeleton className="h-3 w-1/3" />
                    <Skeleton className="h-4 w-4" />
                  </div>
                </div>
              </div>
            ))
          ) : offers && offers.length > 0 ? (
            offers.map((offer) => (
              <OfferCard
                key={offer.id}
                offer={offer}
                bank={banks?.find(b => b.id === offer.bankId)}
                onClick={() => setSelectedOffer(offer)}
              />
            ))
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500">No offers found matching your criteria</p>
            </div>
          )}
        </div>
      </div>

      <BottomNavigation currentTab="bank-offers" />
      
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
