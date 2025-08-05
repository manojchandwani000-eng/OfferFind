import { User, Search, Settings } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Link } from "wouter";
import NotificationBell from "@/components/notification-bell";
import Logo from "@/components/logo";

interface HeaderProps {
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  title?: string;
}

export default function Header({ searchQuery = "", onSearchChange, title }: HeaderProps) {
  return (
    <header className="bg-[hsl(var(--trust-blue))] text-white p-4 shadow-lg">
      <div className="flex items-center justify-between mb-4">
        <Logo size="md" showText={true} />
        <div className="flex-1 text-center">
          {title && title !== "BADAoffer" && (
            <h2 className="text-lg font-semibold text-white/90">{title}</h2>
          )}
        </div>
        <div className="flex items-center space-x-3">
          <NotificationBell />
          <Link href="/admin">
            <Settings className="w-5 h-5 cursor-pointer hover:text-white/80" />
          </Link>
          <Link href="/login">
            <User className="w-5 h-5 cursor-pointer hover:text-white/80" />
          </Link>
        </div>
      </div>
      
      {onSearchChange && (
        <div className="relative">
          <Input
            type="text"
            placeholder="Search offers (e.g., Dominos HDFC offer)"
            className="w-full p-3 pl-10 rounded-xl bg-white/10 backdrop-blur-sm text-white placeholder-white/70 border border-white/20 focus:outline-none focus:ring-2 focus:ring-white/30"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/70 w-4 h-4" />
        </div>
      )}
    </header>
  );
}
