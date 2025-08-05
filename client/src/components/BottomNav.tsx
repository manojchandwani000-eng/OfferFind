import { Home, CreditCard, MapPin, Heart, User } from "lucide-react";
import { Link, useLocation } from "wouter";

const navItems = [
  { path: "/", icon: Home, label: "Home" },
  { path: "/bank-offers", icon: CreditCard, label: "Offers" },
  { path: "/nearby", icon: MapPin, label: "Nearby" },
  { path: "/saved", icon: Heart, label: "Saved" },
  { path: "/cards", icon: User, label: "Cards" },
];

export default function BottomNav() {
  const [location] = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50">
      <div className="max-w-md mx-auto px-4">
        <div className="flex justify-around items-center py-2">
          {navItems.map((item) => {
            const isActive = location === item.path;
            const Icon = item.icon;
            
            return (
              <Link key={item.path} href={item.path}>
                <button
                  className={`flex flex-col items-center justify-center p-2 rounded-lg transition-colors ${
                    isActive
                      ? "text-blue-600 bg-blue-50"
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? "text-blue-600" : ""}`} />
                  <span className={`text-xs mt-1 ${isActive ? "text-blue-600 font-medium" : ""}`}>
                    {item.label}
                  </span>
                </button>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}