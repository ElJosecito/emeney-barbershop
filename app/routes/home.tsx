import type { Route } from "./+types/home";
import { Link, useNavigate } from "react-router";
import { Scissors, Sparkles, User, Calendar, MapPin, Clock, Phone, ChevronRight, Menu, X } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../store";

export function meta({ }: Route.MetaArgs) {
  return [{ title: "Emeney Barbershop | Estilo y Elegancia" }];
}

export default function Home() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();

  const handleBookAppointment = () => {
    if (user) {
      if (isAdmin) {
        navigate("/reservations");
      } else {
        navigate("/schedule");
      }
    } else {
      navigate("/login");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* Navigation */}
      <header className="fixed top-0 left-0 right-0 bg-white/90 backdrop-blur-md border-b border-slate-100 z-50 transition-all duration-300">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-slate-900 p-1.5 rounded-lg">
              <Scissors className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">Emeney</span>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-8">
            <a href="#services" className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">Servicios</a>
            <a href="#about" className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">Nosotros</a>
            <a href="#contact" className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">Contacto</a>
            <Link to="/register" className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">
              Registrarse
            </Link>
            <Link to="/login" className="px-5 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-full transition-all shadow-sm hover:shadow-md">
              Iniciar sesión
            </Link>
          </nav>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden p-2 text-slate-600 hover:text-slate-900"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Nav Dropdown */}
        {isMenuOpen && (
          <div className="md:hidden absolute top-full left-0 right-0 bg-white border-b border-slate-100 p-4 shadow-lg animate-in slide-in-from-top-2">
            <div className="flex flex-col space-y-4">
              <a href="#services" onClick={() => setIsMenuOpen(false)} className="text-base font-medium text-slate-600 hover:text-slate-900">Servicios</a>
              <a href="#about" onClick={() => setIsMenuOpen(false)} className="text-base font-medium text-slate-600 hover:text-slate-900">Nosotros</a>
              <a href="#contact" onClick={() => setIsMenuOpen(false)} className="text-base font-medium text-slate-600 hover:text-slate-900">Contacto</a>
              <Link to="/register" onClick={() => setIsMenuOpen(false)} className="w-full py-3 text-center text-sm font-semibold text-slate-900 bg-slate-100 rounded-lg">
                Registrarse
              </Link>
              <Link to="/login" onClick={() => setIsMenuOpen(false)} className="w-full py-3 text-center text-sm font-semibold text-white bg-slate-900 rounded-lg">
                Iniciar sesión
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="pt-20">
        {/* Hero Section */}
        <section className="relative px-4 py-16 md:py-32 overflow-hidden">
          <div className="absolute inset-0 z-0 opacity-[0.03] pointer-events-none">
            <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
              <pattern id="grid" width="8" height="8" patternUnits="userSpaceOnUse">
                <path d="M 8 0 L 0 0 0 8" fill="none" stroke="currentColor" strokeWidth="0.5" />
              </pattern>
              <rect width="100%" height="100%" fill="url(#grid)" />
            </svg>
          </div>

          <div className="container mx-auto max-w-4xl relative z-10 text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-slate-100 rounded-full text-xs font-medium text-slate-600 mb-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
              <Sparkles className="w-3 h-3 text-amber-500" />
              <span>Experiencia Premium en Barbería</span>
            </div>

            <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-slate-900 mb-6 leading-[1.1] animate-in fade-in slide-in-from-bottom-6 duration-700 delay-100">
              Tu Estilo, <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-slate-600">Nuestra Pasión</span>
            </h1>

            <p className="text-lg md:text-xl text-slate-600 mb-10 max-w-2xl mx-auto leading-relaxed animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200">
              Donde la tradición se encuentra con la modernidad. Ofrecemos cortes precisos y un servicio excepcional en un ambiente relajado.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-in fade-in slide-in-from-bottom-10 duration-700 delay-300">
              <button
                onClick={handleBookAppointment}
                className="w-full sm:w-auto px-8 py-4 bg-slate-900 text-white rounded-full font-semibold hover:bg-slate-800 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 flex items-center justify-center gap-2"
              >
                <Calendar className="w-4 h-4" />
                Reservar Cita
              </button>
              <button className="w-full sm:w-auto px-8 py-4 bg-white text-slate-900 border border-slate-200 rounded-full font-semibold hover:bg-slate-50 transition-colors flex items-center justify-center gap-2 group">
                Ver Servicios
                <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          </div>
        </section>

        {/* Services Section - Modern Grid */}
        <section id="services" className="py-20 bg-white">
          <div className="container mx-auto px-4">
            <div className="max-w-xl mx-auto text-center mb-16">
              <h2 className="text-3xl font-bold text-slate-900 mb-4">Nuestros Servicios</h2>
              <p className="text-slate-600">
                Calidad y precisión en cada detalle. Elige el servicio que mejor se adapte a ti.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {/* Service Card 1 */}
              <div className="group p-8 rounded-2xl bg-slate-50 hover:bg-white border border-slate-100 hover:border-slate-200 hover:shadow-xl transition-all duration-300 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity transform group-hover:scale-110 duration-500">
                  <Scissors className="w-24 h-24" />
                </div>
                <div className="relative z-10">
                  <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                    <Scissors className="w-6 h-6 text-indigo-600" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-3">Corte Clásico</h3>
                  <p className="text-slate-600 leading-relaxed mb-6">
                    Técnicas tradicionales con herramientas modernas para un acabado profesional y atemporal.
                  </p>
                  <span className="inline-flex items-center text-sm font-semibold text-indigo-600 group-hover:translate-x-1 transition-transform cursor-pointer">
                    Desde $15.00
                  </span>
                </div>
              </div>

              {/* Service Card 2 */}
              <div className="group p-8 rounded-2xl bg-slate-50 hover:bg-white border border-slate-100 hover:border-slate-200 hover:shadow-xl transition-all duration-300 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity transform group-hover:scale-110 duration-500">
                  <Sparkles className="w-24 h-24" />
                </div>
                <div className="relative z-10">
                  <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                    <Sparkles className="w-6 h-6 text-emerald-600" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-3">Fade Moderno</h3>
                  <p className="text-slate-600 leading-relaxed mb-6">
                    Degradados perfectos, líneas nítidas y un estilo urbano que destaca.
                  </p>
                  <span className="inline-flex items-center text-sm font-semibold text-emerald-600 group-hover:translate-x-1 transition-transform cursor-pointer">
                    Desde $20.00
                  </span>
                </div>
              </div>

              {/* Service Card 3 */}
              <div className="group p-8 rounded-2xl bg-slate-50 hover:bg-white border border-slate-100 hover:border-slate-200 hover:shadow-xl transition-all duration-300 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity transform group-hover:scale-110 duration-500">
                  <User className="w-24 h-24" />
                </div>
                <div className="relative z-10">
                  <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                    <User className="w-6 h-6 text-amber-600" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-3">Barba Premium</h3>
                  <p className="text-slate-600 leading-relaxed mb-6">
                    Perfilado experto, toallas calientes y productos de alta gama para el cuidado de tu barba.
                  </p>
                  <span className="inline-flex items-center text-sm font-semibold text-amber-600 group-hover:translate-x-1 transition-transform cursor-pointer">
                    Desde $12.00
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature/About Section */}
        <section id="about" className="py-20 bg-slate-50">
          <div className="container mx-auto px-4">
            <div className="max-w-5xl mx-auto bg-slate-900 rounded-3xl overflow-hidden shadow-2xl relative">
              <div className="absolute top-0 right-0 p-12 opacity-10">
                <Scissors className="w-64 h-64 text-white" />
              </div>
              <div className="grid md:grid-cols-2 gap-12 p-8 md:p-16 relative z-10">
                <div className="space-y-6">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-slate-800 rounded-full text-xs font-medium text-slate-300">
                    <span>Sobre Nosotros</span>
                  </div>
                  <h2 className="text-3xl md:text-4xl font-bold text-white">Más que un corte,<br />una experiencia.</h2>
                  <p className="text-slate-400 leading-relaxed">
                    En Emeney, combinamos la artesanía tradicional con un ambiente moderno y acogedor. Nuestro objetivo es que salgas no solo luciendo bien, sino sintiéndote genial.
                  </p>

                  <div className="grid grid-cols-2 gap-6 pt-6">
                    <div>
                      <h4 className="text-3xl font-bold text-white mb-1">5+</h4>
                      <p className="text-sm text-slate-400">Años de experiencia</p>
                    </div>
                    <div>
                      <h4 className="text-3xl font-bold text-white mb-1">2k+</h4>
                      <p className="text-sm text-slate-400">Clientes felices</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-center space-y-6 md:pl-12 border-t md:border-t-0 md:border-l border-slate-800 pt-8 md:pt-0">
                  <div className="flex items-start gap-4">
                    <div className="bg-slate-800 p-3 rounded-lg">
                      <MapPin className="w-6 h-6 text-indigo-400" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-white">Ubicación Céntrica</h4>
                      <p className="text-sm text-slate-400 mt-1">Av. Principal 123, Ciudad</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="bg-slate-800 p-3 rounded-lg">
                      <Clock className="w-6 h-6 text-emerald-400" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-white">Horarios Flexibles</h4>
                      <p className="text-sm text-slate-400 mt-1">Lun - Sab: 9:00 AM - 8:00 PM</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-slate-100 py-12">
        <div className="container mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-6">
            <div className="bg-slate-900 p-1.5 rounded-lg">
              <Scissors className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">Emeney</span>
          </div>

          <div className="flex justify-center gap-8 mb-8 text-sm font-medium text-slate-600">
            <a href="#" className="hover:text-slate-900 transition-colors">Instagram</a>
            <a href="#" className="hover:text-slate-900 transition-colors">Facebook</a>
            <a href="#" className="hover:text-slate-900 transition-colors">Twitter</a>
          </div>

          <p className="text-sm text-slate-400">
            © {new Date().getFullYear()} Emeney Barbershop. Todos los derechos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
