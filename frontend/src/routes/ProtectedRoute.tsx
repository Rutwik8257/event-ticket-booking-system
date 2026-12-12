import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="p-10 text-center">
        Restoring session...
      </div>
    );
  }

  return user
    ? <Outlet />
    : <Navigate to="/login" replace />;
}