"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { api } from "@/lib/api";

// ==========================================
// TYPES
// ==========================================

type Permission = {
  module_id: number;
  module_name: string;
  module_key: string;
  route: string | null;
  sort_order?: number;
  can_view: boolean;
  can_add: boolean;
  can_edit: boolean;
  can_delete: boolean;
  can_status: boolean;
};

type Admin = {
  id: number;
  role_id: number;
  name: string;
  email: string;
  phone?: string | null;
  profile_image?: string | null;
  role_name: string;
  role_code: string;
  is_super_admin: boolean;
};

type PermissionAction =
  | "can_view"
  | "can_add"
  | "can_edit"
  | "can_delete"
  | "can_status";

type PermissionMap = Record<string, Record<PermissionAction, boolean>>;

type AuthContextType = {
  admin: Admin | null;
  permissions: Permission[];
  permissionMap: PermissionMap;
  loading: boolean;
  isAuthenticated: boolean;
  refresh: () => Promise<boolean>;
  logout: () => Promise<void>;
  can: (moduleKey: string, action?: PermissionAction) => boolean;
};

type MeResponse = {
  success: boolean;
  admin: Admin;
  permissions: Permission[];
  permission_map: PermissionMap;
};

// ==========================================
// CONTEXT
// ==========================================

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ==========================================
// AUTH PROVIDER
// ==========================================

export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<Admin | null>(null);

  const [permissions, setPermissions] = useState<Permission[]>([]);

  const [permissionMap, setPermissionMap] = useState<PermissionMap>({});

  const [loading, setLoading] = useState(true);

  // Prevent older auth requests from overwriting newer state
  const requestIdRef = useRef(0);

  // ========================================
  // RESET AUTH STATE
  // ========================================

  const clearAuth = useCallback(() => {
    setAdmin(null);
    setPermissions([]);
    setPermissionMap({});
  }, []);

  // ========================================
  // CURRENT ADMIN + DYNAMIC PERMISSIONS
  // ========================================

  const refresh = useCallback(async (): Promise<boolean> => {
    const requestId = ++requestIdRef.current;

    setLoading(true);

    try {
      const response = await api<MeResponse>("/api/auth/me", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      if (!response.success || !response.admin) {
        throw new Error("Authentication verification failed");
      }

      if (requestId !== requestIdRef.current) {
        return false;
      }

      setAdmin(response.admin);
      setPermissions(response.permissions || []);
      setPermissionMap(response.permission_map || {});

      return true;
    } catch {
      // 401 is expected when the visitor is not logged in.
      // Avoid unhandled errors and Next.js development overlay.

      if (requestId === requestIdRef.current) {
        clearAuth();
      }

      return false;
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [clearAuth]);

  // ========================================
  // CHECK SESSION ON INITIAL LOAD
  // ========================================

  useEffect(() => {
    void refresh();

    return () => {
      // Invalidate pending requests on unmount
      requestIdRef.current += 1;
    };
  }, [refresh]);

  // ========================================
  // LOGOUT
  // ========================================

  const logout = useCallback(async () => {
    // Invalidate pending refresh requests
    requestIdRef.current += 1;

    try {
      await api("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } finally {
      clearAuth();
      setLoading(false);
    }
  }, [clearAuth]);

  // ========================================
  // DYNAMIC ROLE PERMISSION CHECK
  // ========================================

  const can = useCallback(
    (moduleKey: string, action: PermissionAction = "can_view"): boolean => {
      if (!admin) {
        return false;
      }

      if (admin.is_super_admin) {
        return true;
      }

      return Boolean(permissionMap[moduleKey]?.[action]);
    },
    [admin, permissionMap],
  );

  // ========================================
  // PROVIDER
  // ========================================

  return (
    <AuthContext.Provider
      value={{
        admin,
        permissions,
        permissionMap,
        loading,
        isAuthenticated: Boolean(admin),
        refresh,
        logout,
        can,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// ==========================================
// CUSTOM AUTH HOOK
// ==========================================

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
