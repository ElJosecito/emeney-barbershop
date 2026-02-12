import { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../store";

export default function RegisterForm() {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  
  const { signUp, loading } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError("Por favor ingresa tu nombre");
      return;
    }
    
    const { error: signUpError } = await signUp(email, password, fullName, phone);
    
    if (signUpError) {
      setError(signUpError.message || "Error al registrarse");
    } else {
      setSuccess(true);
    }
  };

  const handleBack = () => {
    navigate("/");
  };

  const goToLogin = () => {
    navigate("/login");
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
          <h1 className="text-lg font-semibold text-gray-900">Registro</h1>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col items-center px-6 pt-6">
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

          {success ? (
            <>
              {/* Success Message */}
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-6">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="32"
                  height="32"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#22c55e"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                ¡Revisa tu correo!
              </h2>
              <p className="text-gray-500 text-center mb-6">
                Te enviamos un enlace de confirmación a
                <br />
                <span className="font-semibold text-gray-700">{email}</span>
              </p>
              <p className="text-gray-400 text-sm text-center mb-8">
                Haz clic en el enlace del correo para activar tu cuenta y poder iniciar sesión.
              </p>
              <button
                type="button"
                onClick={goToLogin}
                className="w-full bg-[#1a9bbd] text-white py-4 rounded-2xl font-semibold text-lg shadow-lg hover:bg-[#158a9e] transition-colors"
              >
                Ir a iniciar sesión
              </button>
            </>
          ) : (
            <>
              {/* Title */}
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Crear cuenta
              </h2>
              <p className="text-gray-500 text-center mb-6">
                Regístrate para reservar
                <br />
                tu próxima cita
              </p>

              {/* Form */}
              <form onSubmit={handleSubmit} className="w-full space-y-4">
                {/* Name Field */}
                <div>
                  <label
                    htmlFor="fullName"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Nombre completo
                  </label>
                  <input
                    type="text"
                    id="fullName"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Tu nombre"
                    className="w-full px-4 py-4 bg-white rounded-2xl border-0 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1a9bbd] shadow-sm"
              />
            </div>

            {/* Phone Field */}
            <div>
              <label
                htmlFor="phone"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Teléfono (WhatsApp)
              </label>
              <input
                type="tel"
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 234 567 890"
                className="w-full px-4 py-4 bg-white rounded-2xl border-0 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1a9bbd] shadow-sm"
              />
            </div>

            {/* Email Field */}
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Email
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
                  placeholder="Mínimo 6 caracteres"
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
              </div>
            )}

            {/* Register Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-[#1a9bbd] hover:bg-[#168aa8] disabled:bg-gray-400 text-white font-semibold rounded-full transition-colors duration-200 mt-2"
            >
              {loading ? "Creando cuenta..." : "Registrarme"}
            </button>
              </form>

              {/* Login Link */}
              <div className="mt-5 text-gray-500">
                ¿Ya tienes cuenta?{" "}
                <button
                  type="button"
                  onClick={goToLogin}
                  className="text-[#1a9bbd] hover:text-[#168aa8] font-medium"
                >
                  Inicia sesión
                </button>
              </div>

              {/* Footer */}
              <div className="flex items-center gap-2 mt-6 mb-4 text-gray-400">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
                <span className="text-xs font-medium tracking-wider uppercase">
                  Registro seguro
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
