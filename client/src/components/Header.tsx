import { CreditCard } from "lucide-react";
import { NotificationCenter } from "./NotificationCenter";

export function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60">
      <div className="container max-w-md mx-auto flex h-16 items-center justify-between px-4">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
            <CreditCard className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              BADAoffer
            </h1>
            <p className="text-xs text-gray-500 -mt-1">Smart Offers</p>
          </div>
        </div>

        {/* Notification Center */}
        <NotificationCenter />
      </div>
    </header>
  );
}