import { Navigate, Outlet } from "react-router";
import { useUser } from "../../lib/useUser";
import type { Role } from "../../types/auth";
import { Status } from "../Status";

/** Shows the page only to logged-in users, and only to these roles if any are given */
export function RequireLogin({ roles }: { roles?: Role[] }) {
  const { user, error } = useUser();
  if (user === undefined)
    return (
      <div className="p-6">
        <Status error={error} />
      </div>
    );
  if (user === null) return <Navigate to="/chat/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return <Outlet />;
}
