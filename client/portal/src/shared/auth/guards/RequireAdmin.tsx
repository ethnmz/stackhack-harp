import { useEffect, useRef } from "react";
import { Navigate } from "react-router";
import { useSessionContext } from "supertokens-auth-react/recipe/session";

import { LoadingScreen } from "@/components/Spinner";
import { useUserStore } from "@/shared/stores";

interface RequireAdminProps {
  children: React.ReactNode;
}

export default function RequireAdmin({ children }: RequireAdminProps) {
  const session = useSessionContext();
  const { user, loading, fetchUser } = useUserStore();
  const fetchInitiated = useRef(false);

  useEffect(() => {
    // Only fetch user if we have a session and haven't started fetch yet
    if (
      !session.loading &&
      session.doesSessionExist &&
      !user &&
      !loading &&
      !fetchInitiated.current
    ) {
      fetchInitiated.current = true;
      fetchUser();
    }
  }, [session, user, loading, fetchUser]);

  // session loading or fetching user data
  if (session.loading || loading) {
    return <LoadingScreen fullscreen />;
  }

  // No session
  if (!session.doesSessionExist) {
    return <Navigate to="/" replace />;
  }

  // Session exists but no user data - show loading while fetch happens
  if (!user) {
    return <LoadingScreen fullscreen />;
  }

  // Final check using user from store
  if (user.role !== "admin" && user.role !== "super_admin") {
    return <Navigate to="/app" replace />;
  }

  return <>{children}</>;
}
