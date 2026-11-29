"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import { useToast } from "./ToastProvider";

const NAV_ITEMS = [
  {
    label: "Dashboard",
    href: "/",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z" />
      </svg>
    ),
  },
  {
    label: "Tasks",
    href: "/tasks",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M9 6h11M9 12h11M9 18h11" />
        <path d="m4 6 1.2 1.2L7.5 5M4 12l1.2 1.2L7.5 11M4 18l1.2 1.2L7.5 17" />
      </svg>
    ),
  },
  {
    label: "Diary",
    href: "/diary",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M7 3h10a2 2 0 0 1 2 2v16l-7-3-7 3V5a2 2 0 0 1 2-2z" />
      </svg>
    ),
  },
  {
    label: "Notes",
    href: "/notes",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M6 4h9l5 5v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
        <path d="M15 4v5h5" />
      </svg>
    ),
  },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const { user: currentUser, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [isOpen]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      setIsOpen(false);
      toast.success("You have been signed out.");
      router.push("/login");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to log out. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  };

  const initials = currentUser?.name?.trim()?.slice(0, 1).toUpperCase() || "M";

  return (
    <>
      <header className="mobile-topbar">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="menu-toggle"
          aria-label="Open navigation"
          aria-expanded={isOpen}
          aria-controls="primary-navigation"
        >
          <span className="menu-toggle-bars" aria-hidden="true" />
        </button>
        <Link href="/" className="mobile-brand">
          <span className="brand-mark">MD</span>
          <span>MindDock</span>
        </Link>
        <span className="mobile-avatar" aria-hidden="true">{initials}</span>
      </header>

      {isOpen ? (
        <div
          onClick={() => setIsOpen(false)}
          className="sidebar-overlay"
          aria-hidden="true"
        />
      ) : null}

      <aside className={`sidebar-panel ${isOpen ? "is-open" : ""}`}>
        <div className="sidebar-brand">
          <Link href="/" className="sidebar-logo" onClick={() => setIsOpen(false)}>
            <span className="brand-mark">MD</span>
            <span>
              <strong>MindDock</strong>
              <small>Personal workspace</small>
            </span>
          </Link>
          <button type="button" className="sidebar-close" onClick={() => setIsOpen(false)} aria-label="Close navigation">
            ×
          </button>
        </div>

        <nav id="primary-navigation" className="sidebar-nav" aria-label="Main">
          {NAV_ITEMS.map((item) => {
            const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsOpen(false)}
                className={`sidebar-link ${isActive ? "is-active" : ""}`}
                aria-current={isActive ? "page" : undefined}
              >
                <span className="sidebar-icon">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          {currentUser ? (
            <div className="sidebar-user">
              <span className="sidebar-user-avatar">{initials}</span>
              <span className="sidebar-user-copy">
                <strong>{currentUser.name}</strong>
                <small>{currentUser.email}</small>
              </span>
            </div>
          ) : null}
          {currentUser ? (
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="sidebar-logout"
            >
              {isLoggingOut ? "Signing out..." : "Sign out"}
            </button>
          ) : null}
        </div>
      </aside>
    </>
  );
}
