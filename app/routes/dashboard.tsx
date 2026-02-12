import React, { useEffect } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../store/useAuth";

export default function Dashboard() {
  const user = useAuth((s) => s.user);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      navigate("/login", { replace: true });
    }
  }, [user, navigate]);

  if (!user) return null;

  return (
    <main className="pt-16 p-4 container mx-auto">
      <h1 className="text-2xl font-bold">Dashboard protegido</h1>
      <p className="mt-4">Contenido accesible sólo para usuarios autenticados.</p>
    </main>
  );
}
