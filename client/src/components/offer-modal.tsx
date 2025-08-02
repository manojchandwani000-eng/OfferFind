import { type Offer, type Bank } from "@shared/schema";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Share2, Bookmark, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface OfferModalProps {
  offer: Offer;
  bank?: Bank;
  onClose: () => void;
}

export default function OfferModal({ offer, bank, onClose }: OfferModalProps) {
  const { toast } = useToast();
  
  const handleUseOffer = () => {
    toast({
      title: "Redirecting...",
      description: "Taking you to the merchant website.",
    });
    onClose();
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: offer.title,
        text: offer.description,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast({
        title: "Link copied!",
        description: "Offer link has been copied to clipboard.",
      });
    }
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-md mx-auto max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-gray-800">
            {offer.title}
          </DialogTitle>
        </DialogHeader>
        
        <img 
          src={offer.image} 
          alt={offer.title}
          className="w-full h-40 object-cover rounded-xl mb-4"
        />
        
        <div className="space-y-4">
          <div>
            <h3 className="font-semibold text-gray-800 mb-2">Offer Details</h3>
            <p className="text-gray-600 text-sm">{offer.fullDescription}</p>
          </div>
          
          <div>
            <h3 className="font-semibold text-gray-800 mb-2">Bank & Card Details</h3>
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">Bank:</span>
                <span className="text-sm font-medium">{bank?.name}</span>
              </div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">Card Type:</span>
                <span className="text-sm font-medium">{offer.cardType}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Valid Until:</span>
                <span className="text-sm font-medium">{offer.validUntil}</span>
              </div>
            </div>
          </div>
          
          <div>
            <h3 className="font-semibold text-gray-800 mb-2">Terms & Conditions</h3>
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <ul className="text-xs text-gray-600 space-y-1">
                {offer.termsAndConditions.map((term, index) => (
                  <li key={index}>• {term}</li>
                ))}
              </ul>
            </div>
          </div>
          
          <div className="flex space-x-3 pt-4">
            <Button 
              className="flex-1 bg-[hsl(var(--trust-blue))] text-white hover:bg-[hsl(var(--trust-blue))]/90 py-3 rounded-xl font-semibold"
              onClick={handleUseOffer}
            >
              Use Offer
            </Button>
            <Button 
              variant="outline"
              className="px-4 py-3 border border-gray-300 rounded-xl text-gray-700"
              onClick={handleShare}
            >
              <Share2 className="w-4 h-4" />
            </Button>
            <Button 
              variant="outline"
              className="px-4 py-3 border border-gray-300 rounded-xl text-gray-700"
            >
              <Bookmark className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
