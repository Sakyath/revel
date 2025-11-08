import { Home, Compass, PlusCircle, Bell, User } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/AuthContext";
import { Badge } from "@/components/ui/badge";

export function BottomNav() {
  const [location] = useLocation();
  const { user } = useAuth();

  const navItems = [
    { icon: Home, label: "Home", path: "/", testId: "nav-home" },
    { icon: Compass, label: "Explore", path: "/explore", testId: "nav-explore" },
    { icon: PlusCircle, label: "Create", path: "/create", testId: "nav-create" },
    { icon: Bell, label: "Notifications", path: "/notifications", testId: "nav-notifications", badge: true },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 h-16 bg-background border-t flex items-center justify-around px-2 z-50 md:hidden">
      {navItems.map(({ icon: Icon, label, path, testId, badge }) => (
        <Link key={path} href={path}>
          <Button
            variant="ghost"
            size="icon"
            className={`relative h-12 w-12 ${location === path ? 'text-primary' : 'text-muted-foreground'}`}
            data-testid={testId}
          >
            <Icon className="h-6 w-6" />
            {badge && (
              <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs">
                3
              </Badge>
            )}
            <span className="sr-only">{label}</span>
          </Button>
        </Link>
      ))}
      <Link href={`/profile/${user?.username}`}>
        <Button
          variant="ghost"
          size="icon"
          className={`h-12 w-12 ${location.startsWith('/profile') ? 'text-primary' : 'text-muted-foreground'}`}
          data-testid="nav-profile"
        >
          <Avatar className="h-7 w-7">
            <AvatarImage src={user?.avatarUrl || undefined} />
            <AvatarFallback className="text-xs">{user?.name[0]?.toUpperCase()}</AvatarFallback>
          </Avatar>
          <span className="sr-only">Profile</span>
        </Button>
      </Link>
    </nav>
  );
}
