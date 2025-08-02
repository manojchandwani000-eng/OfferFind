import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type Offer, type Bank } from "@shared/schema";
import { Clock, Bookmark, BookmarkCheck, Flame } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";

interface OfferCardProps {
  offer: Offer;
  bank?: Bank;
  onClick: () => void;
}

export default function OfferCard({ offer, bank, onClick }: OfferCardProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: bookmarkStatus } = useQuery<{ isBookmarked: boolean }>({
    queryKey: ["/api/bookmarks", offer.id, "status"],
  });

  const addBookmarkMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/bookmarks", {
        offerId: offer.id,
        userId: "default_user",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bookmarks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bookmarks", offer.id, "status"] });
      toast({
        title: "Offer saved!",
        description: "The offer has been added to your bookmarks.",
      });
    },
  });

  const removeBookmarkMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", `/api/bookmarks/${offer.id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bookmarks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bookmarks", offer.id, "status"] });
      toast({
        title: "Bookmark removed",
        description: "The offer has been removed from your bookmarks.",
      });
    },
  });

  const handleBookmarkClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (bookmarkStatus?.isBookmarked) {
      removeBookmarkMutation.mutate();
    } else {
      addBookmarkMutation.mutate();
    }
  };

  const getDiscountColor = (discountType: string) => {
    switch (discountType) {
      case "percentage":
        return "bg-[hsl(var(--alert-red))]";
      case "flat":
        return "bg-[hsl(var(--success-green))]";
      case "cashback":
        return "bg-[hsl(var(--warning-amber))]";
      default:
        return "bg-[hsl(var(--alert-red))]";
    }
  };

  const getCardTypeColor = (cardType: string) => {
    switch (cardType) {
      case "Credit Card":
        return "bg-green-100 text-green-700";
      case "Debit Card":
        return "bg-blue-100 text-blue-700";
      case "UPI":
        return "bg-purple-100 text-purple-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  return (
    <div 
      className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden cursor-pointer hover:shadow-md transition-shadow"
      onClick={onClick}
    >
      <div className="relative">
        <img 
          src={offer.image} 
          alt={offer.title}
          className="w-full h-24 object-cover"
        />
        <div className={`absolute top-2 right-2 ${getDiscountColor(offer.discountType)} text-white px-2 py-1 rounded-lg text-xs font-bold`}>
          {offer.discountValue}
        </div>
        {offer.isTrending && (
          <div className="absolute top-2 left-2 bg-black/70 text-white px-2 py-1 rounded-lg text-xs">
            <Flame className="inline w-3 h-3 text-orange-400 mr-1" />
            Trending
          </div>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold text-gray-800">{offer.title}</h3>
          {bank && (
            <div className="flex items-center space-x-2">
              <img 
                src={bank.logo} 
                alt={`${bank.name} logo`}
                className="w-8 h-5 object-contain rounded"
              />
            </div>
          )}
        </div>
        <p className="text-sm text-gray-600 mb-3">{offer.description}</p>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <span className="text-xs text-gray-500">
              <Clock className="inline w-3 h-3 mr-1" />
              Valid till {offer.validUntil}
            </span>
            <span className={`text-xs px-2 py-1 rounded ${getCardTypeColor(offer.cardType)}`}>
              {offer.cardType}
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-[hsl(var(--trust-blue))] hover:bg-blue-50 p-1"
            onClick={handleBookmarkClick}
          >
            {bookmarkStatus?.isBookmarked ? (
              <BookmarkCheck className="w-4 h-4" />
            ) : (
              <Bookmark className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
