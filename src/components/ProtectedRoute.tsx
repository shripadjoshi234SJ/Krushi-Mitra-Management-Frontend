import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { LoadingState } from "./ui";
import type { Role } from "@/types";

/**
 * Pathless layout route guard.
 *
 * React Router v6 renders nested route elements through <Outlet />, so this
 * component MUST render an Outlet when access is granted. Returning null here
 * would unmount every child route and produce a blank page after login.
 */
export function ProtectedRoute({ roles }: { roles?: Role[] }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingState label="Checking your session..." />
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={user.role === "owner" ? "/" : "/farmer"} replace />;
  }
  return <Outlet />;
}

export function GuestRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingState label="Loading KrushiMitra..." />
      </div>
    );
  }
  if (user) {
    return <Navigate to={user.role === "owner" ? "/" : "/farmer"} replace />;
  }
  return <>{children}</>;
}
