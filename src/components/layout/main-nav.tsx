
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  BookUser,
  CalendarDays,
  CreditCard,
  LayoutDashboard,
  Newspaper,
  Shield,
  Gavel,
  Users,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { useUser as useFirebaseAuthUser } from "@/firebase";
import { useResidents } from "@/context/residents-context";
import { useMemo } from "react";

const navItems = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/directory", icon: BookUser, label: "Directory" },
  { href: "/board", icon: Users, label: "Board" },
  { href: "/newsletters", icon: Newspaper, label: "Newsletters" },
  { href: "/events", icon: CalendarDays, label: "Events" },
  { href: "/rules", icon: Gavel, label: "Rules & Tips"},
  { href: "/payments", icon: CreditCard, label: "Payments" },
  {
    href: "/alerts",
    icon: Bell,
    label: "Alerts",
    badge: "2",
  },
];

export function MainNav({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  const pathname = usePathname();
  const { user } = useFirebaseAuthUser();
  const { residents } = useResidents();

  const userRole = useMemo(() => {
    if (!user) return 'user';
    const resident = residents.find(r => r.members.some(m => m.email === user.email));
    if (resident) {
      const member = resident.members.find(m => m.email === user.email);
      return member?.role || 'user';
    }
    return 'user';
  }, [user, residents]);


  return (
    <nav
      className={cn(
        "flex flex-col gap-2 p-2 text-sm font-medium lg:px-4",
        className
      )}
      {...props}
    >
      {navItems.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 transition-all hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            pathname.startsWith(item.href)
              ? "bg-sidebar-accent text-sidebar-accent-foreground"
              : "text-sidebar-foreground"
          )}
        >
          <item.icon className="h-4 w-4" />
          {item.label}
          {item.badge && (
            <Badge className="ml-auto flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sidebar-primary text-sidebar-primary-foreground">
              {item.badge}
            </Badge>
          )}
        </Link>
      ))}
       {userRole === 'admin' && (
        <Link
          href="/admin"
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 transition-all hover:bg-sidebar-accent hover:text-sidebar-accent-foreground mt-auto",
            pathname.startsWith("/admin")
              ? "bg-sidebar-accent text-sidebar-accent-foreground"
              : "text-sidebar-foreground"
          )}
        >
          <Shield className="h-4 w-4" />
          Admin
        </Link>
      )}
    </nav>
  );
}
