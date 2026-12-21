"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";

import {
  LayoutDashboard,
  Menu,
  X,
  LogOut,
  ChevronRight,
  Bell,
  Search,
  UserRound,
  PanelLeftClose,
  CalendarDays,
  CarFront,
  UsersRound,
  Wallet,
  BarChart3,
  ReceiptText,
  CalendarCheck2,
  ChevronsLeft,
} from "lucide-react";

// ==========================================
// HELPERS
// ==========================================
import "./admin-shell.css";

const normalize = (path: string) => path.replace(/\/+$/, "") || "/";

// The menu items still come from authenticated permissions (tbl_admin_modules
// via your existing auth API). This allow-list only limits which CRM modules
// are visible for the current booking-workspace phase.
const bookingWorkspaceKeys = new Set([
  "dashboard",
  "bookings",
  "drivers",
  "vehicles",
  "payments",
  "vehicle_calendar",
  "reports",
  "receipts",
  "admin_users",
  "roles",
]);

const bookingWorkspaceRoutes = new Set([
  "/dashboard",
  "/bookings",
  "/drivers",
  "/vehicles",
  "/payments",
  "/vehicle-calendar",
  "/reports",
  "/receipts",
  "/admin-users",
  "/roles",
]);

const moduleIcons = {
  dashboard: LayoutDashboard,
  bookings: CalendarCheck2,
  drivers: UsersRound,
  vehicles: CarFront,
  payments: Wallet,
  vehicle_calendar: CalendarDays,
  reports: BarChart3,
  receipts: ReceiptText,
  staff: LayoutDashboard,
};

// ==========================================
// ADMIN SHELL
// ==========================================

function AdminShellContent({ children }: { children: React.ReactNode }) {
  const { admin, permissions, loading, logout, can } = useAuth();

  const pathname = usePathname();
  const router = useRouter();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  // ========================================
  // AUTHENTICATION
  // ========================================

  useEffect(() => {
    if (!loading && !admin) {
      router.replace("/login");
    }
  }, [admin, loading, router]);

  // ========================================
  // CLOSE MOBILE SIDEBAR ON ROUTE CHANGE
  // ========================================

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // ========================================
  // LOGOUT
  // ========================================

  async function handleLogout() {
    if (signingOut) return;

    setSigningOut(true);

    try {
      await logout();
      router.replace("/login");
    } catch (error) {
      console.error("Logout failed", error);
    } finally {
      setSigningOut(false);
    }
  }

  // ========================================
  // LOADING
  // ========================================

  if (loading) {
    return <div className="vc-loading">Loading your workspace…</div>;
  }

  if (!admin) {
    return null;
  }

  // ========================================
  // DYNAMIC MODULE ACCESS — WORKS FOR FUTURE MODULES
  // ========================================

  const current = normalize(pathname);

  // Sidebar still shows only modules granted can_view.
  const modules = permissions
    .filter(
      (p) =>
        p.can_view &&
        p.route &&
        bookingWorkspaceKeys.has(p.module_key) &&
        bookingWorkspaceRoutes.has(normalize(p.route)),
    )
    // Auth API normally returns tbl_admin_modules.sort_order order.
    // Preserve that order; don't hardcode a different menu sequence.
    .filter(
      (p, index, all) =>
        all.findIndex(
          (item) => normalize(item.route!) === normalize(p.route!),
        ) === index,
    );

  // Resolve a route to its owning module, including nested Add/Edit pages.
  // Use the complete permission list, not just visible sidebar items, so a
  // role with can_add/can_edit but no can_view can still be checked correctly.
  const matchedModule = permissions
    .filter(
      (p) =>
        p.route &&
        (current === normalize(p.route) ||
          current.startsWith(`${normalize(p.route)}/`)),
    )
    .sort((a, b) => normalize(b.route!).length - normalize(a.route!).length)[0];

  const moduleRoute = matchedModule?.route
    ? normalize(matchedModule.route)
    : "";
  const subPath = moduleRoute
    ? current.slice(moduleRoute.length).replace(/^\/+/, "")
    : "";
  const action = subPath.split("/")[0];

  // One permission rule for every registered module.
  const requiredPermission =
    action === "add" || action === "create" || action === "new"
      ? "can_add"
      : action === "edit" || action === "update"
        ? "can_edit"
        : "can_view";

  const permitted =
    Boolean(admin.is_super_admin) ||
    Boolean(matchedModule && can(matchedModule.module_key, requiredPermission));

  // Sidebar highlighting automatically follows nested routes.
  const activeModule = modules.find(
    (p) =>
      p.route &&
      (current === normalize(p.route) ||
        current.startsWith(`${normalize(p.route)}/`)),
  );

  // Automatically label Add/Edit pages for every module.
  const moduleName = matchedModule?.module_name || "Workspace";
  const singularName = moduleName.endsWith("ies")
    ? `${moduleName.slice(0, -3)}y`
    : moduleName.endsWith("s")
      ? moduleName.slice(0, -1)
      : moduleName;

  const pageTitle =
    action === "add" || action === "create" || action === "new"
      ? `Add ${singularName}`
      : action === "edit" || action === "update"
        ? `Edit ${singularName}`
        : moduleName;

  // ========================================
  // MAIN LAYOUT
  // ========================================

  return (
    <div className={`vc-app ${collapsed ? "vc-collapsed" : ""}`}>
      {/* ====================================
          SIDEBAR
      ==================================== */}

      <aside className={`vc-sidebar ${mobileOpen ? "vc-sidebar-open" : ""}`}>
        {/* BRAND */}

        <div className="vc-brandrow vs-booking-brandrow">
          <Link
            href="/dashboard"
            className="vc-brand"
            aria-label="Varu Shreya Dashboard"
          >
            <Image
              src="/varu-shreya-logo.webp"
              alt="Varu Shreya logo"
              width={75}
              height={53}
              priority
              className="vc-brand-logo"
            />

            <div className="vc-brand-name">
              <strong>VARU SHREYA</strong>
              <span>TRAVEL CRM</span>
            </div>
          </Link>

          <button
            type="button"
            className="vc-mobile-close"
            aria-label="Close sidebar"
            onClick={() => setMobileOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        {/* SIDEBAR NAVIGATION */}

        <div className="vc-sidebar-scroll">
          <div className="vc-side-label vs-booking-section-label">
            BOOKING WORKSPACE
          </div>

          <nav className="vc-navigation" aria-label="Admin navigation">
            {modules.map((p) => {
              const moduleRoute = normalize(p.route!);

              const active =
                current === moduleRoute ||
                current.startsWith(`${moduleRoute}/`);

              return (
                <Link
                  href={p.route!}
                  key={p.module_id}
                  title={p.module_name}
                  className={`vc-navitem vs-booking-navitem ${active ? "vc-active" : ""}`}
                  onClick={() => setMobileOpen(false)}
                >
                  <span
                    aria-hidden="true"
                    className="vc-navglyph vs-booking-menu-icon"
                  >
                    {(() => {
                      const Icon =
                        moduleIcons[p.module_key as keyof typeof moduleIcons] ||
                        CalendarDays;
                      return <Icon size={18} strokeWidth={1.8} />;
                    })()}
                  </span>

                  <span className="vc-navname">{p.module_name}</span>

                  {active && (
                    <ChevronRight className="vc-navchevron" size={15} />
                  )}
                </Link>
              );
            })}

            {modules.length === 0 && (
              <p className="vc-no-modules">No modules assigned.</p>
            )}
          </nav>
        </div>

        {/* ADMIN PROFILE */}

        <div className="vc-sidebar-footer">
          <div className="vc-useravatar">
            {admin.name?.slice(0, 1).toUpperCase() || "A"}
          </div>

          <div className="vc-userinfo">
            <strong>{admin.name}</strong>
            <span>{admin.role_name}</span>
          </div>

          <button
            type="button"
            className="vc-logout"
            title="Log out"
            aria-label="Log out"
            disabled={signingOut}
            onClick={() => void handleLogout()}
          >
            <LogOut size={19} />
          </button>
        </div>
      </aside>

      {/* ====================================
          MOBILE OVERLAY
      ==================================== */}

      {mobileOpen && (
        <button
          type="button"
          className="vc-mobile-overlay"
          aria-label="Close menu"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* ====================================
          MAIN CONTENT
      ==================================== */}

      <div className="vc-shell-main">
        {/* TOP HEADER */}

        <header className="vc-topbar">
          <div className="vc-top-left">
            <button
              type="button"
              className="vc-icon-button vc-desktop-toggle vs-booking-hamburger"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              onClick={() => setCollapsed((v) => !v)}
            >
              {collapsed ? <Menu size={20} /> : <PanelLeftClose size={20} />}
            </button>

            <button
              type="button"
              className="vc-icon-button vc-hamburger vs-booking-hamburger"
              aria-label="Open menu"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={21} />
            </button>

            <div className="vc-breadcrumb">
              <span>Workspace</span>
              <ChevronRight size={14} />
              <strong>{pageTitle}</strong>
            </div>
          </div>

          {/* RIGHT HEADER */}

          <div className="vc-top-right">
            <div className="vc-top-search">
              <Search size={16} />
              <span>Travel Management CRM</span>
            </div>

            <div className="vc-icon-button vc-bell" aria-label="Notifications">
              <Bell size={19} />
            </div>

            <span className="vc-topdivider" />

            <div className="vc-top-profile">
              <div className="vc-top-avatar">
                <UserRound size={19} />
              </div>

              <div>
                <strong>{admin.name}</strong>
                <span>{admin.role_name}</span>
              </div>
            </div>
          </div>
        </header>

        {/* ====================================
            PAGE CONTENT
        ==================================== */}

        <main className="vc-main-content">
          {permitted ? (
            children
          ) : (
            <section className="vc-access">
              <h1>Access denied</h1>
              <p>You don&apos;t have permission to view this page.</p>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}

// Suspense boundary for runtime navigation hooks (Next.js 16).
export default function AdminShell({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <span className="text-sm text-slate-500">
            Loading your workspace…
          </span>
        </div>
      }
    >
      <AdminShellContent>{children}</AdminShellContent>
    </Suspense>
  );
}
