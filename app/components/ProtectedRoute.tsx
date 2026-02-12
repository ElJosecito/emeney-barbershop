import React, { useEffect } from "react";
import { Outlet, useNavigate } from "react-router";
import { useAuth } from "../store/useAuth";

export function ProtectedRoute({ redirectTo = "/login" }: { redirectTo?: string }) {
  const user = useAuth((s) => s.user);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      navigate(redirectTo, { replace: true });
    }
  }, [user, navigate, redirectTo]);

  if (!user) return null;
  
  return <Outlet />;
}

export default ProtectedRoute;
