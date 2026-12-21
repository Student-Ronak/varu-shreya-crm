"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import {
  ArrowLeft,
  CalendarDays,
  House,
  LogOut,
  UserRound,
  ShieldCheck,
  ChevronRight,
  BusFront,
} from "lucide-react";

export type Driver = {
  id: number;
  name: string;
  phone: string;
  email?: string | null;
  photo?: string | null;
  availability?: string;
  driver_type?: string;
  is_active?: boolean | number;
};

type MeResponse = { success: boolean; driver?: Driver };
type ShellProps = { title?: string; children: (driver: Driver) => ReactNode };

const DRIVER_HOME = "/driver/dashboard";
const tabs = [
  { href: DRIVER_HOME, label: "Home", Icon: House },
  { href: "/driver/trips", label: "Trips", Icon: CalendarDays },
  { href: "/driver/profile", label: "Profile", Icon: UserRound },
];

const BACK_TRACK_CURRENT = "vdp_current_route";
const BACK_TRACK_PREVIOUS = "vdp_previous_route";

function isDriverPage(path: string | null): path is string {
  return Boolean(
    path && path.startsWith("/driver/") && path !== "/driver/login",
  );
}

export function DriverShell({ title, children }: ShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [driver, setDriver] = useState<Driver | null>(null);
  const [loading, setLoading] = useState(true);
  const [logoutPending, setLogoutPending] = useState(false);

  useEffect(() => {
    let live = true;
    api<MeResponse>("/api/driver-auth/me")
      .then((result) => {
        if (!live) return;
        if (!result.success || !result.driver) {
          router.replace("/driver/login");
          return;
        }
        setDriver(result.driver);
      })
      .catch(() => {
        if (live) router.replace("/driver/login");
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [router]);

  // Remember driver-to-driver navigation without changing existing API/session logic.
  useEffect(() => {
    if (!isDriverPage(pathname)) return;
    try {
      const last = sessionStorage.getItem(BACK_TRACK_CURRENT);
      if (last !== pathname) {
        if (isDriverPage(last)) {
          sessionStorage.setItem(BACK_TRACK_PREVIOUS, last);
        } else {
          sessionStorage.removeItem(BACK_TRACK_PREVIOUS);
        }
        sessionStorage.setItem(BACK_TRACK_CURRENT, pathname);
      }
    } catch {
      // Storage might be restricted; the dashboard fallback still works.
    }
  }, [pathname]);

  function goBack() {
    let previous: string | null = null;
    try {
      previous = sessionStorage.getItem(BACK_TRACK_PREVIOUS);
    } catch {
      // Ignore blocked session storage.
    }

    // Use real browser history for visits made within the Driver Portal.
    // For a directly opened/bookmarked link, never send drivers to an external site.
    if (
      isDriverPage(previous) &&
      previous !== pathname &&
      window.history.length > 1
    ) {
      router.back();
    } else {
      router.push(DRIVER_HOME);
    }
  }

  async function logout() {
    if (logoutPending) return;
    setLogoutPending(true);
    try {
      await api("/api/driver-auth/logout", { method: "POST" });
    } catch {
      // Session may have expired; redirect regardless.
    } finally {
      try {
        sessionStorage.removeItem(BACK_TRACK_CURRENT);
        sessionStorage.removeItem(BACK_TRACK_PREVIOUS);
      } catch {
        // Ignore blocked storage.
      }
      setDriver(null);
      router.replace("/driver/login");
      router.refresh();
    }
  }

  if (loading || !driver) {
    return (
      <div className="vdp-loading" role="status">
        {loading ? "Loading Driver Portal…" : "Redirecting to login…"}
      </div>
    );
  }

  const showBack = pathname !== DRIVER_HOME;

  return (
    <div className="vdp-app">
      <div className="vdp-frame">
        <header className="vdp-topbar vdp-header-updated">
          <div className="vdp-header-left">
            {showBack && (
              <button
                type="button"
                onClick={goBack}
                className="vdp-header-back"
                title="Go to previous Driver page"
                aria-label="Go back"
              >
                <ArrowLeft size={20} strokeWidth={1.9} />
              </button>
            )}
            <Link
              href={DRIVER_HOME}
              className="vdp-topbrand"
              aria-label="Driver home"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/varu-shreya-logo.webp"
                alt="Varu Shreya logo"
                width={42}
                height={42}
              />
              {/* <span>
                <strong>VARU SHREYA</strong>
                <small>DRIVER PORTAL</small>
              </span> */}
            </Link>
          </div>
          <button
            type="button"
            onClick={logout}
            disabled={logoutPending}
            className="vdp-icon-btn"
            title="Logout"
            aria-label="Logout"
          >
            <LogOut size={19} />
          </button>
        </header>
        <main className="vdp-content">
          {title && (
            <div className="vdp-page-heading">
              <h1>{title}</h1>
              <span className="vdp-page-verified">
                <ShieldCheck size={15} /> Secure access
              </span>
            </div>
          )}
          {children(driver)}
        </main>
        <nav className="vdp-bottom-nav" aria-label="Driver navigation">
          {tabs.map(({ href, label, Icon }) => {
            const selected =
              pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                className={`vdp-tab ${selected ? "vdp-tab-active" : ""}`}
                aria-current={selected ? "page" : undefined}
              >
                <Icon size={21} strokeWidth={selected ? 2.2 : 1.8} />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

export function DriverStatus({ availability }: { availability?: string }) {
  const status =
    availability === "on_trip"
      ? "On Trip"
      : availability === "unavailable"
        ? "Unavailable"
        : "Available";
  const tone =
    availability === "on_trip"
      ? "vdp-status-trip"
      : availability === "unavailable"
        ? "vdp-status-off"
        : "vdp-status-on";
  return (
    <span className={`vdp-status ${tone}`}>
      <span className="vdp-status-dot" />
      {status}
    </span>
  );
}

export function ActionLink({
  href,
  children,
  icon,
}: {
  href: string;
  children: ReactNode;
  icon: ReactNode;
}) {
  return (
    <Link className="vdp-action" href={href}>
      <span className="vdp-action-icon">{icon}</span>
      <span>{children}</span>
      <ChevronRight size={15} className="vdp-action-chevron" />
    </Link>
  );
}

export function EmptyState({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="vdp-empty">
      <span className="vdp-empty-icon">
        <BusFront size={26} />
      </span>
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
