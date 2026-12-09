import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/authState";

function ProtectedRoute({ allowedRoles }) {
  const { user, isAuthenticated, authLoading } = useAuth();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="mx-auto mt-10 max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
        Verifying your session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles?.length && !allowedRoles.includes(user?.role)) {
    return (
      <div className="mx-auto mt-10 max-w-md rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
        <span className="inline-flex rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
          403 Forbidden
        </span>
        <h2 className="mt-3 text-lg font-bold text-slate-900">Access Denied</h2>
        <p className="mt-1 text-sm text-slate-500">
          Your role (<span className="font-semibold">{user?.role || "user"}</span>) does not have permission to view this page.
        </p>
        <Link
          to="/home"
          className="mt-5 inline-flex rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
        >
          Back to Dashboard
        </Link>
      </div>
    );
  }

  return <Outlet />;
}

export default ProtectedRoute;
