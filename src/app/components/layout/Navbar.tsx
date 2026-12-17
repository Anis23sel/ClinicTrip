"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import "flag-icons/css/flag-icons.min.css";
import {
  Activity,
  BedDouble,
  ConciergeBell,
  Car,
  Building2,
  Calendar,
  CalendarDays,
  ClipboardList,
  Menu,
  X,
  ChevronDown,
  CircleUserRound,
  User as UserIcon,
  LogOut,
  Search,
  Bell,
  FileText,
  Heart,
  Hotel,
  Images,
  Link2,
  MessageSquare,
  LayoutDashboard,
  ReceiptText,
  Stethoscope,
  Users,
} from "lucide-react";
import { createClient } from "@/app/utils/supabase/client";
import type { User } from "@supabase/supabase-js";

type DashboardRole = "patient" | "clinic" | "accommodation" | "admin";
type DashboardMenuItem = {
  tab: string;
  label: string;
  icon: typeof LayoutDashboard;
};

const dashboardPaths: Record<DashboardRole, string> = {
  patient: "/dashboard/patient",
  clinic: "/dashboard/clinic",
  accommodation: "/dashboard/accommodation",
  admin: "/dashboard/admin",
};

const dashboardMenuItems: Record<DashboardRole, DashboardMenuItem[]> = {
  patient: [
    { tab: "overview", label: "Overview", icon: LayoutDashboard },
    { tab: "consultations", label: "My Consultations", icon: Calendar },
    { tab: "messages", label: "Messages", icon: MessageSquare },
    { tab: "invoices", label: "Invoices", icon: ReceiptText },
    { tab: "profile", label: "Profile", icon: UserIcon },
    { tab: "documents", label: "Documents", icon: FileText },
    { tab: "favorites", label: "Favorites", icon: Heart },
  ],
  clinic: [
    { tab: "overview", label: "Overview", icon: LayoutDashboard },
    { tab: "profile", label: "Clinic Profile", icon: Building2 },
    { tab: "doctors", label: "Doctors", icon: Users },
    { tab: "procedures", label: "Procedures", icon: Stethoscope },
    { tab: "accommodations", label: "Accommodations", icon: Hotel },
    { tab: "gallery", label: "Gallery", icon: Images },
    { tab: "bookings", label: "Consultations", icon: CalendarDays },
    { tab: "messages", label: "Messages", icon: MessageSquare },
  ],
  accommodation: [
    { tab: "overview", label: "Overview", icon: LayoutDashboard },
    { tab: "property", label: "Property profile", icon: Building2 },
    { tab: "rooms", label: "Rooms & rates", icon: BedDouble },
    { tab: "services", label: "Services", icon: ConciergeBell },
    { tab: "transfers", label: "Transfers", icon: Car },
    { tab: "gallery", label: "Gallery", icon: Images },
    { tab: "reservations", label: "Stay requests", icon: ClipboardList },
  ],
  admin: [
    { tab: "overview", label: "Overview", icon: Activity },
    { tab: "patients", label: "Patients", icon: Users },
    { tab: "clinics", label: "Clinics", icon: Building2 },
    { tab: "accommodations", label: "Accommodations", icon: Hotel },
    { tab: "associations", label: "Clinic partnerships", icon: Link2 },
  ],
};

type NotificationItem = {
  requestId: string;
  name: string;
  procedure: string;
  createdAt: string;
};

export default function Navbar() {
  const supabase = createClient();
  const router = useRouter();
  const pathname = usePathname();
  const isActiveNavLink = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const [currencyMenuOpen, setCurrencyMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notificationMenuOpen, setNotificationMenuOpen] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);

  const [language, setLanguage] = useState("EN");
  const [currency, setCurrency] = useState("USD");

  const [user, setUser] = useState<User | null>(null);
  const [dashboardPath, setDashboardPath] = useState<string | null>(null);
  const [dashboardRole, setDashboardRole] = useState<DashboardRole | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const languageMenuRef = useRef<HTMLDivElement>(null);
  const currencyMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const notificationMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => setHasScrolled(window.scrollY > 8);

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const languageOptions = {
    EN: { flag: "gb", label: "English" },
    FR: { flag: "fr", label: "Français" },
    ES: { flag: "es", label: "Español" },
    TR: { flag: "tr", label: "Türkçe" },
    AR: { flag: "sa", label: "العربية" },
  } as const;

  const currencyOptions = {
    USD: { symbol: "$", label: "USD - $" },
    EUR: { symbol: "€", label: "EUR - €" },
    GBP: { symbol: "£", label: "GBP - £" },
    TRY: { symbol: "₺", label: "TRY - ₺" },
  } as const;

  const navLinks = [
    { href: "/about", label: "About us" },
    { href: "/faq", label: "FAQ" },
    { href: "/contact", label: "Contact" },
  ];

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;

      if (languageMenuRef.current && !languageMenuRef.current.contains(target)) {
        setLanguageMenuOpen(false);
      }
      if (currencyMenuRef.current && !currencyMenuRef.current.contains(target)) {
        setCurrencyMenuOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setUserMenuOpen(false);
      }
      if (notificationMenuRef.current && !notificationMenuRef.current.contains(target)) {
        setNotificationMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Handle user authentication and notifications
  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null;

    const getUserAndNotifications = async () => {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        setUser(null);
        setDashboardPath(null);
        setDashboardRole(null);
        setNotifications([]);
        setLoadingUser(false);
        return;
      }

      setUser(user);

      // Determine dashboard path and fetch notifications based on user role
      const { data: profile } = await supabase
        .from("profiles")
        .select("id, role")
        .eq("user_id", user.id)
        .single();

      if (profile?.role === "patient") {
        setDashboardRole("patient");
        setDashboardPath(dashboardPaths.patient);

        const { data: patient } = await supabase
          .from("patients")
          .select("id")
          .eq("profile_id", profile.id)
          .single();

        if (patient) {
          const { data: reqs } = await supabase
            .from("Patient_request")
            .select("id, id_clinic, procedure")
            .eq("id_patient", patient.id);

          if (reqs && reqs.length > 0) {
            const { data: messagesData } = await supabase
              .from("messages")
              .select("request_id, receiver_id, sender_id, is_read, created_at")
              .eq("receiver_id", user.id)
              .eq("is_read", false);

            const unreadItems: NotificationItem[] = [];
            for (const r of reqs) {
              const reqMsgs = (messagesData || []).filter((m) => m.request_id === r.id);
              if (reqMsgs.length > 0) {
                reqMsgs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

                const { data: clinic } = await supabase
                  .from("clinics")
                  .select("clinic_name")
                  .eq("id", r.id_clinic)
                  .single();

                unreadItems.push({
                  requestId: r.id,
                  name: clinic?.clinic_name || "Clinic",
                  procedure: r.procedure || "Consultation",
                  createdAt: reqMsgs[0].created_at,
                });
              }
            }
            setNotifications(unreadItems);
          } else {
            setNotifications([]);
          }
        }
      } else if (profile?.role === "clinic") {
        setDashboardRole("clinic");
        setDashboardPath(dashboardPaths.clinic);

        const { data: clinic } = await supabase
          .from("clinics")
          .select("id")
          .eq("profile_id", profile.id)
          .single();

        if (clinic) {
          const { data: reqs } = await supabase
            .from("Patient_request")
            .select("id, id_patient, procedure")
            .eq("id_clinic", clinic.id);

          if (reqs && reqs.length > 0) {
            const { data: messagesData } = await supabase
              .from("messages")
              .select("request_id, receiver_id, sender_id, is_read, created_at")
              .eq("receiver_id", user.id)
              .eq("is_read", false);

            const unreadItems: NotificationItem[] = [];
            for (const r of reqs) {
              const reqMsgs = (messagesData || []).filter((m) => m.request_id === r.id);
              if (reqMsgs.length > 0) {
                reqMsgs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

                const { data: pat } = await supabase
                  .from("patients")
                  .select("first_name, last_name")
                  .eq("id", r.id_patient)
                  .single();

                const patName = pat ? `${pat.first_name || ""} ${pat.last_name || ""}`.trim() : "Patient";

                unreadItems.push({
                  requestId: r.id,
                  name: patName,
                  procedure: r.procedure || "Consultation",
                  createdAt: reqMsgs[0].created_at,
                });
              }
            }
            setNotifications(unreadItems);
          } else {
            setNotifications([]);
          }
        }
      } else if (profile?.role === "admin") {
        setDashboardRole("admin");
        setDashboardPath(dashboardPaths.admin);
      } else if (profile?.role === "accommodation") {
        setDashboardRole("accommodation");
        setDashboardPath(dashboardPaths.accommodation);
        setNotifications([]);
      } else {
        setDashboardRole(null);
        setDashboardPath(null);
        setNotifications([]);
      }

      setLoadingUser(false);
    };

    getUserAndNotifications();

    // Set up real-time subscription for notifications
    const channelName = `navbar-messages-realtime-${Math.random()}`;
    channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "messages",
        },
        () => {
          getUserAndNotifications();
        }
      )
      .subscribe();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        getUserAndNotifications();
      } else {
        setUser(null);
        setDashboardPath(null);
        setDashboardRole(null);
        setNotifications([]);
      }
    });

    return () => {
      subscription.unsubscribe();
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [supabase]);

  // Handle notification click: close the menu, update local state, and navigate to the dashboard with the requestId query parameter
  const handleNotificationClick = (requestId: string) => {
    setNotificationMenuOpen(false);

    // Remove the clicked notification from the local state to reflect that it has been read
    setNotifications((prev) => prev.filter((n) => n.requestId !== requestId));

    if (dashboardPath) {
      router.push(`${dashboardPath}?tab=messages&requestId=${encodeURIComponent(requestId)}`);
    }
  };

  // Sign out
  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setDashboardPath(null);
    setDashboardRole(null);
    setNotifications([]);
    setMobileMenuOpen(false);
    window.location.href = "/";
  };

  return (
    <nav className={`sticky top-0 z-50 border-b border-border bg-card transition-shadow duration-300 ${hasScrolled ? "shadow-lg shadow-black-cherry/10" : "shadow-none"}`}>
      <div className="mx-auto flex h-19 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        
        {/* Logo */}
        <div className="flex items-center gap-2">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-10 w-10 text-[#C8104E]"
            aria-hidden="true"
          >
            {/* Upper heart */}
            <path d="M4.2 12.6C2.8 10.6 3 7.6 5.2 5.8c2-1.6 4.9-1.2 6.8 1 1.9-2.2 4.8-2.6 6.8-1 2.2 1.8 2.4 4.8 1 6.8" />
            {/* Lower V with subtle gaps */}
            <path d="M6.4 15.2 12 20.5l5.6-5.3" />
            {/* Center plus */}
            <path d="M12 9.5v5" />
            <path d="M9.5 12h5" />
          </svg>
          <Link href="/" className="shrink-0">
            <span className="text-2xl font-bold tracking-widest text-primary">CLINIC TRIP</span>
          </Link>
        </div>

        {/* Navigation */}
        <div className="hidden items-center gap-3 md:flex lg:gap-5">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActiveNavLink(link.href) ? "page" : undefined}
              className={`group relative rounded-xl px-2 py-1 text-lg text-foreground transition-all duration-200 hover:-translate-y-1 hover:bg-accent hover:text-primary hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                isActiveNavLink(link.href)
                  ? "font-bold text-primary"
                  : "font-bold"
              }`}
            >
              {link.label}
              <span className={`absolute inset-x-2 -bottom-0.5 h-0.5 origin-left rounded-full bg-primary transition-transform duration-200 ${isActiveNavLink(link.href) ? "scale-x-100" : "scale-x-0"}`} />
            </Link>
          ))}

          <Link
            href="/search"
            className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-base font-bold text-primary-foreground shadow-md transition-all duration-200 hover:-translate-y-1 hover:bg-foreground hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <Search size={19} strokeWidth={2.25} />
            <span>Search</span>
          </Link>
        </div>

        {/* Right: Language, Currency, Notifications, Profile */}
        <div className="hidden items-center gap-4 md:flex">
          <div className="group relative z-10 flex h-10 w-fit items-center gap-0 rounded-xl bg-card shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
            
            {/* Language Selector */}
            <div ref={languageMenuRef} className="relative hidden h-full md:flex items-center">
              <button
                onClick={() => setLanguageMenuOpen((prev) => !prev)}
                className="flex h-full items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-all duration-200 hover:bg-accent hover:text-primary hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <span
                  className={`fi fi-${
                    languageOptions[language as keyof typeof languageOptions].flag
                  }`}
                />
                <ChevronDown size={16} strokeWidth={2} />
              </button>

              {languageMenuOpen && (
                <div className="absolute left-0 top-full mt-2 w-48 overflow-hidden rounded-lg border border-border bg-card shadow-lg z-50">
                  {Object.entries(languageOptions).map(([code, lang]) => (
                    <button
                      key={code}
                      onClick={() => {
                        setLanguage(code);
                        setLanguageMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-accent"
                    >
                      <span className={`fi fi-${lang.flag}`} />
                      <span>{lang.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Currency */}
            <div ref={currencyMenuRef} className="relative hidden h-full md:flex items-center">
              <button
                onClick={() => {
                  setCurrencyMenuOpen((prev) => !prev);
                  setLanguageMenuOpen(false);
                  setNotificationMenuOpen(false);
                }}
                className="flex h-full w-16 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-all duration-200 hover:bg-accent hover:text-primary hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <span className="text-sm font-medium">
                  {currencyOptions[currency as keyof typeof currencyOptions].symbol}
                </span>
                <ChevronDown size={16} strokeWidth={2} />
              </button>

              {currencyMenuOpen && (
                <div className="absolute left-0 top-full mt-2 w-40 overflow-hidden rounded-lg border border-border bg-card shadow-lg z-50">
                  {Object.entries(currencyOptions).map(([code, curr]) => (
                    <button
                      key={code}
                      onClick={() => {
                        setCurrency(code);
                        setCurrencyMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-accent"
                    >
                      <span>{curr.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 rounded-xl border border-border transition-colors duration-200 group-hover:border-primary"
            />
          </div>

          {/* Notifications Bell Dropdown */}
          {user && dashboardPath && (dashboardRole === "patient" || dashboardRole === "clinic") && (
            <div ref={notificationMenuRef} className="relative">
              <button
                onClick={() => {
                  setNotificationMenuOpen((prev) => !prev);
                  setLanguageMenuOpen(false);
                  setCurrencyMenuOpen(false);
                  setUserMenuOpen(false);
                }}
                className="group relative flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-foreground shadow-sm transition-all duration-200 hover:-translate-y-1 hover:scale-105 hover:border-primary hover:bg-accent hover:text-primary hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary/30"
                title="Notifications"
              >
                <Bell size={18} strokeWidth={2} className="text-foreground transition-transform duration-200 group-hover:rotate-[-8deg]" />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white">
                    {notifications.length}
                  </span>
                )}
              </button>

              {notificationMenuOpen && (
                <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-border bg-card p-2 shadow-xl z-50">
                  <div className="flex items-center justify-between px-3 py-2 border-b border-border">
                    <p className="text-sm font-semibold text-foreground">Notifications</p>
                    <span className="text-xs text-muted-foreground">{notifications.length} unread</span>
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-border">
                    {notifications.length === 0 ? (
                      <p className="py-6 text-center text-xs text-muted-foreground">
                        No new messages or notifications.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.requestId}
                          onClick={() => handleNotificationClick(n.requestId)}
                          className="w-full text-left flex items-start gap-3 p-3 transition hover:bg-accent"
                        >
                          <div className="mt-1 rounded-full bg-blush-terracotta p-2 text-primary shrink-0">
                            <MessageSquare size={14} />
                          </div>
                          <div className="flex-1 overflow-hidden">
                            <p className="truncate text-xs font-semibold text-foreground">{n.name}</p>
                            <p className="truncate text-xs text-muted-foreground">{n.procedure}</p>
                            <p className="text-[10px] text-muted-foreground mt-1">
                              {new Date(n.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </p>
                          </div>
                          <span className="h-2 w-2 rounded-full bg-red-600 shrink-0 self-center" />
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="h-5 w-px bg-border" />

          {/* Authentification / User Menu */}
          {!loadingUser && (
            <>
              {!user ? (
                <>
                  <Link href="/login" className="text-base text-foreground transition-colors hover:text-primary">
                    Sign in
                  </Link>
                  <Link
                    href="/signup"
                    className="rounded-lg border border-primary px-4 py-2 text-base text-primary transition-all hover:bg-primary hover:text-primary-foreground"
                  >
                    Join us
                  </Link>
                </>
              ) : (
                <div ref={userMenuRef} className="relative">
                  <button
                    onClick={() => {
                      setUserMenuOpen((prev) => !prev);
                      setLanguageMenuOpen(false);
                      setCurrencyMenuOpen(false);
                      setNotificationMenuOpen(false);
                    }}
                    className="group flex h-10 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-sm font-semibold text-foreground shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-primary hover:bg-accent hover:text-primary hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary/30"
                    title="User account"
                  >
                    <CircleUserRound size={22} strokeWidth={1.8} className="text-primary transition-transform duration-200 group-hover:scale-110" />
                    <ChevronDown size={16} strokeWidth={2} className="text-muted-foreground transition-transform duration-200 group-hover:translate-y-0.5" />
                  </button>

                  {userMenuOpen && (
                    <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-border bg-card p-2 shadow-xl z-50">
                      <div className="px-3 py-2">
                        <p className="text-xs text-muted-foreground">Logged in as</p>
                        <p className="truncate text-sm font-semibold text-foreground">{user.email}</p>
                      </div>

                      <div className="my-1 h-px bg-border" />

                      {/* Dashboard Links */}
                      {dashboardPath && dashboardRole && (
                        <div className="max-h-80 space-y-1 overflow-y-auto">
                          {dashboardMenuItems[dashboardRole].map(({ tab, label, icon: Icon }) => (
                            <Link
                              key={tab}
                              href={`${dashboardPath}?tab=${tab}`}
                              onClick={() => setUserMenuOpen(false)}
                              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground transition-colors hover:bg-accent"
                            >
                              <Icon size={16} /> {label}
                            </Link>
                          ))}
                        </div>
                      )}

                      <div className="my-1 h-px bg-border" />

                      <button
                        onClick={handleSignOut}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-red-600 transition-colors hover:bg-red-50 dark:hover:bg-red-900/10"
                      >
                        <LogOut size={16} /> Sign out
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Menu Mobile */}
        <button
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="p-2 text-foreground md:hidden"
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-border bg-card md:hidden">
          <div className="space-y-2 px-4 py-4">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                aria-current={isActiveNavLink(link.href) ? "page" : undefined}
                className={`group relative block rounded-xl px-4 py-3 text-lg text-foreground transition-all duration-200 hover:-translate-y-0.5 hover:bg-accent hover:text-primary hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  isActiveNavLink(link.href)
                    ? "bg-accent font-bold text-primary"
                    : "font-bold"
                }`}
              >
                {link.label}
                <span className={`absolute inset-x-4 bottom-1 h-0.5 origin-left rounded-full bg-primary transition-transform duration-200 ${isActiveNavLink(link.href) ? "scale-x-100" : "scale-x-0"}`} />
              </Link>
            ))}
            <Link href="/search" onClick={() => setMobileMenuOpen(false)} className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-base font-bold text-primary-foreground shadow-md transition-all hover:bg-foreground hover:shadow-lg">
              <Search size={19} strokeWidth={2.25} /> Search
            </Link>
            {!loadingUser && (user ? (
              <div className="space-y-2 border-t border-border pt-4">
                <p className="truncate text-center text-sm font-semibold">{user.email}</p>
                {dashboardPath && dashboardRole ? (
                  <div className="grid grid-cols-2 gap-2">
                    {dashboardMenuItems[dashboardRole].map(({ tab, label }) => (
                      <Link key={tab} href={`${dashboardPath}?tab=${tab}`} onClick={() => setMobileMenuOpen(false)} className="rounded-lg border border-border px-3 py-2 text-center text-sm hover:bg-accent">
                        {label}
                      </Link>
                    ))}
                  </div>
                ) : null}
                <button onClick={handleSignOut} className="w-full rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50">Sign out</button>
              </div>
            ) : !loadingUser ? (
              <div className="flex gap-3 border-t border-border pt-4">
                <Link href="/login" onClick={() => setMobileMenuOpen(false)} className="flex-1 py-2 text-center text-base text-foreground transition-colors hover:text-primary">Sign in</Link>
                <Link href="/signup" onClick={() => setMobileMenuOpen(false)} className="flex-1 rounded-lg border border-primary px-4 py-2 text-center text-base text-primary transition-colors hover:bg-primary hover:text-primary-foreground">Join us</Link>
              </div>
            ) : null)}
          </div>
        </div>
      )}
    </nav>
  );
}
