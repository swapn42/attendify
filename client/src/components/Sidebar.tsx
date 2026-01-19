import { Link, useLocation } from "wouter";
import { useLogout, useUser } from "@/hooks/use-auth";
import { 
  LayoutDashboard, 
  History, 
  Settings, 
  LogOut, 
  CheckCircle2,
  X
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";

export function Sidebar({ onClose }: { onClose?: () => void }) {
  const [location] = useLocation();
  const logout = useLogout();
  const { user } = useUser();

  const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/history", label: "History", icon: History },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="h-full w-full bg-card border-r border-border flex flex-col shadow-sm">
      <div className="p-8 pb-4">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <h1 className="font-sans font-bold text-xl tracking-tight">Attendify</h1>
          </div>
          {onClose && (
            <Button variant="ghost" size="icon" onClick={onClose} className="md:hidden">
              <X className="h-6 w-6" />
            </Button>
          )}
        </div>
      </div>

      <nav className="flex-1 px-4 space-y-2">
        {navItems.map((item) => {
          const isActive = location === item.href;
          return (
            <Link key={item.href} href={item.href}>
              <div
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 cursor-pointer group",
                  isActive 
                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20" 
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <item.icon className={cn("h-5 w-5", isActive ? "stroke-2" : "stroke-1.5")} />
                <span className="font-medium">{item.label}</span>
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 mt-auto">
        <div className="bg-secondary/50 rounded-2xl p-4 mb-4">
          <p className="text-xs text-muted-foreground font-medium mb-1">Signed in as</p>
          <p className="text-sm font-semibold truncate">{user?.name || user?.email}</p>
        </div>
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-destructive hover:bg-destructive/10 transition-colors"
        >
          <LogOut className="h-5 w-5" />
          <span className="font-medium">Sign Out</span>
        </button>
      </div>
    </div>
  );
}
