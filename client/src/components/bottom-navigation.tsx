import { Link, useLocation } from "wouter";
import { Home, Building2, MapPin, CreditCard } from "lucide-react";

interface BottomNavigationProps {
  currentTab: string;
}

export default function BottomNavigation({ currentTab }: BottomNavigationProps) {
  const [location] = useLocation();

  const navItems = [
    {
      id: "home",
      label: "Home",
      icon: Home,
      path: "/",
    },
    {
      id: "bank-offers",
      label: "Bank Offers",
      icon: Building2,
      path: "/bank-offers",
    },
    {
      id: "nearby",
      label: "Nearby",
      icon: MapPin,
      path: "/nearby",
    },
    {
      id: "cards",
      label: "My Cards",
      icon: CreditCard,
      path: "/cards",
    },
  ];

  return (
    <nav className="fixed bottom-0 left-1/2 transform -translate-x-1/2 w-full max-w-md bg-white border-t border-gray-200 px-4 py-2">
      <div className="flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.path;
          
          return (
            <Link key={item.id} href={item.path}>
              <button className={`flex flex-col items-center space-y-1 ${
                isActive ? 'text-[hsl(var(--trust-blue))]' : 'text-gray-400'
              }`}>
                <Icon className="text-lg w-5 h-5" />
                <span className="text-xs font-medium">{item.label}</span>
              </button>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
