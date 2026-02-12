import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../store";
import { supabase } from "../lib/supabase";

export default function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { signIn, loading, isAdmin, profile, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      if (isAdmin) {
        navigate("/reservations");
      } else {
        navigate("/schedule");
      }
    }
  }, [user, isAdmin, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const { error: signInError, profile } = await signIn(email, password);

    if (signInError) {
      setError(signInError.message || "Error al iniciar sesión");
    } else {
      if (profile?.role === "admin") {
        navigate("/reservations");
      } else {
        navigate("/schedule");
      }
    }
  };

  const handleResendVerification = async () => {
    if (!email) {
      alert('Ingresa tu correo para reenviar la verificación');
      return;
    }

    try {
      // Enviar enlace mágico como alternativa para permitir acceso/verificación
      const { error } = await supabase.auth.signInWithOtp({ email });
      if (error) {
        console.error('Error resending verification:', error);
        alert('No se pudo reenviar el correo. Intenta más tarde.');
      } else {
        alert('Se ha enviado un correo con un enlace. Revisa tu bandeja.');
      }
    } catch (err) {
      console.error(err);
      alert('Error al reenviar el correo.');
    }
  };

  const handleBack = () => {
    navigate("/");
  };

  const goToRegister = () => {
    navigate("/register");
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5] flex justify-center">
      {/* Mobile container */}
      <div className="w-full max-w-[430px] min-h-screen bg-[#f5f5f5] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-center relative px-4 py-3">
          <button
            onClick={handleBack}
            className="absolute left-4 p-2 text-gray-600 hover:text-gray-800"
            aria-label="Volver"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <h1 className="text-lg font-semibold text-gray-900">Iniciar sesión</h1>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col items-center px-6 pt-8">
          {/* Scissors Icon */}
          <div className="w-20 h-20 bg-[#e8f4f8] rounded-2xl flex items-center justify-center mb-6">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="40"
              height="40"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#1a9bbd"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="6" cy="6" r="3" />
              <circle cx="6" cy="18" r="3" />
              <line x1="20" y1="4" x2="8.12" y2="15.88" />
              <line x1="14.47" y1="14.48" x2="20" y2="20" />
              <line x1="8.12" y1="8.12" x2="12" y2="12" />
            </svg>
          </div>

          {/* Title */}
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Bienvenido
          </h2>
          <p className="text-gray-500 text-center mb-8">
            Inicia sesión para ver
            <br />
            y reservar tus citas
          </p>

          {/* Form */}
          <form onSubmit={handleSubmit} className="w-full space-y-5">
            {/* Email Field */}
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Correo electrónico
              </label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@email.com"
                className="w-full px-4 py-4 bg-white rounded-2xl border-0 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1a9bbd] shadow-sm"
              />
            </div>

            {/* Password Field */}
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Contraseña
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ingresa tu contraseña"
                  className="w-full px-4 py-4 bg-white rounded-2xl border-0 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1a9bbd] shadow-sm pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                >
                  {showPassword ? (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-3 bg-red-100 border border-red-300 rounded-xl text-red-600 text-sm">
                {error}
                {/* Show resend button when error indicates unverified email */}
                {error.toLowerCase().includes('confirma') || error.toLowerCase().includes('verifica') || error.toLowerCase().includes('confirm') ? (
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={handleResendVerification}
                      className="text-sm text-[#1a9bbd] underline"
                    >
                      Reenviar correo de verificación
                    </button>
                  </div>
                ) : null}
              </div>
            )}

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-[#1a9bbd] hover:bg-[#168aa8] disabled:bg-gray-400 text-white font-semibold rounded-full transition-colors duration-200 mt-4"
            >
              {loading ? "Iniciando sesión..." : "Iniciar sesión"}
            </button>
          </form>

          {/* Register Link */}
          <div className="mt-5 text-gray-500">
            ¿No tienes cuenta?{" "}
            <button
              type="button"
              onClick={goToRegister}
              className="text-[#1a9bbd] hover:text-[#168aa8] font-medium"
            >
              Regístrate
            </button>
          </div>

          {/* Secure Access Footer */}
          <div className="flex items-center gap-2 mt-8 text-gray-400">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
            <span className="text-xs font-medium tracking-wider uppercase">
              Acceso seguro
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
