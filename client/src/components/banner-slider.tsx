import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { type BannerOffer } from "@shared/schema";
import { Button } from "@/components/ui/button";

export default function BannerSlider() {
  const [currentSlide, setCurrentSlide] = useState(0);
  
  const { data: bannerOffers } = useQuery<BannerOffer[]>({
    queryKey: ["/api/banner-offers"],
  });

  useEffect(() => {
    if (!bannerOffers || bannerOffers.length === 0) return;
    
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % bannerOffers.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [bannerOffers]);

  if (!bannerOffers || bannerOffers.length === 0) {
    return null;
  }

  return (
    <div className="relative overflow-hidden">
      <div 
        className="flex transition-transform duration-300" 
        style={{ transform: `translateX(-${currentSlide * 100}%)` }}
      >
        {bannerOffers.map((banner) => (
          <div key={banner.id} className="w-full flex-shrink-0 relative">
            <img 
              src={banner.image} 
              alt={banner.title}
              className="w-full h-48 object-cover"
            />
            <div className={`absolute inset-0 bg-gradient-to-r from-${banner.gradientFrom} to-${banner.gradientTo} flex items-center p-6`}>
              <div>
                <h3 className="text-white font-bold text-xl mb-2">{banner.title}</h3>
                <p className="text-white/90 text-sm mb-3">{banner.subtitle}</p>
                <Button className="bg-white text-purple-900 hover:bg-gray-100 px-4 py-2 rounded-lg font-semibold text-sm">
                  {banner.buttonText}
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
      
      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
        {bannerOffers.map((_, index) => (
          <div
            key={index}
            className={`w-2 h-2 rounded-full cursor-pointer ${
              index === currentSlide ? 'bg-white' : 'bg-white/50'
            }`}
            onClick={() => setCurrentSlide(index)}
          />
        ))}
      </div>
    </div>
  );
}
