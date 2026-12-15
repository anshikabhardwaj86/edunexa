import { Navigate, Outlet } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import PageLoader from "../components/PageLoader";
import { dashboardPath } from "../utils/roles";

// Login/Register pages: logged-in users are sent to their dashboard instead.
export default function PublicOnlyRoute() {
  const { user, loading } = useAuth();

  if (loading) return <PageLoader />;
  if (user) return <Navigate to={dashboardPath(user.role)} replace />;
  return <Outlet />;
}