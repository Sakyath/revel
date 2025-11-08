import { ReactNode } from "react";
import { BottomNav } from "./BottomNav";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Bell, MessageCircle, PlusCircle, Search, Home, Compass, User } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";

interface AppLayoutProps {
  children: ReactNode;
  showBottomNav?: boolean;
}

export function AppLayout({ children, showBottomNav = true }: AppLayoutProps) {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  const sideNavItems = [
    { icon: Home, label: "Home", path: "/", testId: "sidebar-home" },
    { icon: Compass, label: "Explore", path: "/explore", testId: "sidebar-explore" },
    { icon: MessageCircle, label: "Messages", path: "/messages", testId: "sidebar-messages" },
    { icon: Bell, label: "Notifications", path: "/notifications", testId: "sidebar-notifications", badge: 3 },
    { icon: PlusCircle, label: "Create", path: "/create", testId: "sidebar-create" },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-40 bg-background border-b h-14">
        <div className="max-w-6xl mx-auto px-4 h-full flex items-center justify-between gap-4">
          <Link href="/">
            <h1 className="text-xl font-bold cursor-pointer hover-elevate active-elevate-2 px-2 py-1 -mx-2 rounded-md" data-testid="logo">
              Revel
            </h1>
          </Link>

          <div className="hidden md:flex flex-1 max-w-md">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search"
                className="pl-10 bg-muted border-0"
                data-testid="input-search"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/create" className="hidden md:block">
              <Button variant="ghost" size="icon" data-testid="button-create-desktop">
                <PlusCircle className="h-5 w-5" />
              </Button>
            </Link>
            <Link href="/notifications" className="hidden md:block">
              <Button variant="ghost" size="icon" className="relative" data-testid="button-notifications-desktop">
                <Bell className="h-5 w-5" />
                <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs">
                  3
                </Badge>
              </Button>
            </Link>
            <Link href="/messages" className="hidden md:block">
              <Button variant="ghost" size="icon" data-testid="button-messages-desktop">
                <MessageCircle className="h-5 w-5" />
              </Button>
            </Link>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" data-testid="button-profile-menu">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user?.avatarUrl || undefined} />
                    <AvatarFallback>{user?.name[0]?.toUpperCase()}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <Link href={`/profile/${user?.username}`}>
                  <DropdownMenuItem className="cursor-pointer" data-testid="menu-profile">
                    <User className="mr-2 h-4 w-4" />
                    Profile
                  </DropdownMenuItem>
                </Link>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} className="cursor-pointer text-destructive" data-testid="menu-logout">
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <div className="flex-1 flex">
        <aside className="hidden md:block w-60 border-r sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto">
          <nav className="p-4 space-y-2">
            {sideNavItems.map(({ icon: Icon, label, path, testId, badge }) => (
              <Link key={path} href={path}>
                <Button
                  variant={location === path ? "secondary" : "ghost"}
                  className="w-full justify-start relative"
                  data-testid={testId}
                >
                  <Icon className="mr-3 h-5 w-5" />
                  {label}
                  {badge && (
                    <Badge className="ml-auto h-5 px-2 text-xs">
                      {badge}
                    </Badge>
                  )}
                </Button>
              </Link>
            ))}
          </nav>
        </aside>

        <main className="flex-1 pb-20 md:pb-0">
          {children}
        </main>
      </div>

      {showBottomNav && <BottomNav />}
    </div>
  );
}
