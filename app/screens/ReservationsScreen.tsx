import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router";
import { useAuth, useAppointments, type AppointmentFull, type Profile } from "../store";
import { supabase } from "../lib/supabase";
import AdminCreateReservationScreen from "./AdminCreateReservationScreen";
import ManageDaysScreen from "./ManageDaysScreen";
import SettingsScreen from "./SettingsScreen";

type ReservationStatus = "pending" | "confirmed" | "cancelled" | "completed" | "no_show";

interface Reservation {
  id: string;
  clientName: string;
  phone: string;
  time: string;
  date: string;
  status: ReservationStatus;
}

// Helper para formatear hora
const formatTime = (time: string): string => {
  const [hours] = time.split(":");
  const hour = parseInt(hours, 10);
  const ampm = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return `${hour12}:00 ${ampm}`;
};

// Helper para formatear fecha
const formatDate = (dateStr: string): string => {
  const date = new Date(dateStr + "T00:00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const months = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  const dateLabel = `${months[date.getMonth()]} ${date.getDate()}`;

  if (date.getTime() === today.getTime()) return `Hoy, ${dateLabel}`;
  if (date.getTime() === tomorrow.getTime()) return `Mañana, ${dateLabel}`;
  return dateLabel;
};

const getStatusText = (status: ReservationStatus) => {
  switch (status) {
    case "pending":
      return "PENDIENTE";
    case "confirmed":
      return "CONFIRMADA";
    case "cancelled":
      return "CANCELADA";
    case "completed":
      return "COMPLETADA";
    case "no_show":
      return "NO PRESENTÓ";
    default:
      return String(status).toUpperCase();
  }
};

type TabType = "all" | "pending" | "confirmed";

export default function ReservationsScreen() {
  const [activeScreen, setActiveScreen] = useState<"reservations" | "create" | "manage" | "settings">("reservations");
  const [activeTab, setActiveTab] = useState<TabType>("pending");
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const { user, isAdmin, signOut, initialized, initialize } = useAuth();
  const {
    getAllAppointments,
    confirmAppointment,
    cancelAppointment,
    deleteAppointment,
    generateWhatsAppMessage,
    getWhatsAppLink,
    loading
  } = useAppointments();
  const navigate = useNavigate();

  // Función para recargar las citas
  const loadAppointments = useCallback(async () => {
    if (!initialized || !isAdmin) return;

    const appointments = await getAllAppointments();

    const mapped: Reservation[] = appointments.map((apt) => ({
      id: apt.id,
      clientName: apt.profiles?.full_name || "Cliente",
      phone: apt.profiles?.phone || "",
      time: formatTime(apt.appointment_time),
      date: formatDate(apt.appointment_date),
      status: apt.status as ReservationStatus,
    }));

    setReservations(mapped);
    setIsLoading(false);
  }, [initialized, isAdmin, getAllAppointments]);

  // Inicializar auth si no está inicializado
  useEffect(() => {
    if (!initialized) {
      initialize();
    }
  }, [initialized, initialize]);

  // Cargar citas iniciales
  useEffect(() => {
    if (!initialized) return;

    if (!isAdmin) {
      navigate("/admin");
      return;
    }

    setIsLoading(true);
    loadAppointments();
  }, [initialized, isAdmin, navigate, loadAppointments]);

  // 🔴 Listener de Supabase Realtime para actualizaciones en tiempo real
  useEffect(() => {
    if (!initialized || !isAdmin) return;

    const channel = supabase
      .channel('appointments-changes')
      .on(
        'postgres_changes',
        {
          event: '*', // Escuchar INSERT, UPDATE, DELETE
          schema: 'public',
          table: 'appointments'
        },
        (payload) => {
          console.log('📢 Cambio en appointments:', payload.eventType, payload);
          // Recargar las citas cuando hay cambios
          loadAppointments();
        }
      )
      .subscribe((status) => {
        console.log('📡 Realtime status:', status);
      });

    // Cleanup: desuscribirse cuando el componente se desmonte
    return () => {
      console.log('🔌 Desconectando listener de realtime');
      supabase.removeChannel(channel);
    };
  }, [initialized, isAdmin, loadAppointments]);

  const filteredReservations = reservations.filter((reservation) => {
    if (activeTab === "all") return true;
    return reservation.status === activeTab;
  });

  // Group reservations by date
  const groupedReservations = filteredReservations.reduce(
    (groups, reservation) => {
      const date = reservation.date;
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(reservation);
      return groups;
    },
    {} as Record<string, Reservation[]>
  );

  const handleAccept = async (id: string) => {
    const { error } = await confirmAppointment(id);
    if (!error) {
      setReservations((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: "confirmed" } : r))
      );
    }
  };

  const handleReject = async (id: string) => {
    const { error } = await cancelAppointment(id);
    if (!error) {
      setReservations((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: "cancelled" } : r))
      );
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await deleteAppointment(id);
    if (!error) {
      setReservations((prev) => prev.filter((r) => r.id !== id));
    }
  };

  const handleWhatsApp = async (reservation: Reservation) => {
    const { message } = await generateWhatsAppMessage(reservation.id);
    if (message && reservation.phone) {
      const link = getWhatsAppLink(reservation.phone, message);
      window.open(link, "_blank");
    }
  };

  const handleCopyMessage = async (id: string) => {
    const { message, error } = await generateWhatsAppMessage(id);
    if (error) {
      console.error("Error generating message:", error);
      alert("Error al generar el mensaje");
      return;
    }

    if (!message) {
      alert("No hay mensaje disponible para copiar");
      return;
    }

    // Try Clipboard API, fallback to execCommand textarea copy
    try {
      if (navigator?.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(message);
      } else {
        const ta = document.createElement('textarea');
        ta.value = message;
        // Prevent scrolling to bottom
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }

      alert("Mensaje copiado al portapapeles");
    } catch (err) {
      console.error('Error copiando al portapapeles', err);
      // Final fallback: show message and instruct manual copy
      alert("No fue posible copiar automáticamente. Copia manualmente:\n\n" + message);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate("/admin");
  };



  // Renderizar la pantalla activa
  if (activeScreen === "create") {
    return (
      <div className="min-h-screen bg-[#f5f5f5] flex justify-center">
        <div className="w-full max-w-[430px] min-h-screen bg-[#f5f5f5] flex flex-col">
          <AdminCreateReservationScreen isActive={activeScreen === "create"} />
          <BottomNavigation activeScreen={activeScreen} setActiveScreen={setActiveScreen} />
        </div>
      </div>
    );
  }

  if (activeScreen === "manage") {
    return (
      <div className="min-h-screen bg-[#f5f5f5] flex justify-center">
        <div className="w-full max-w-[430px] min-h-screen bg-[#f5f5f5] flex flex-col">
          <ManageDaysScreen isActive={activeScreen === "manage"} />
          <BottomNavigation activeScreen={activeScreen} setActiveScreen={setActiveScreen} />
        </div>
      </div>
    );
  }

  if (activeScreen === "settings") {
    return (
      <div className="min-h-screen bg-[#f5f5f5] flex justify-center">
        <div className="w-full max-w-[430px] min-h-screen bg-[#f5f5f5] flex flex-col">
          <SettingsScreen isActive={activeScreen === "settings"} />
          <BottomNavigation activeScreen={activeScreen} setActiveScreen={setActiveScreen} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f5f5] flex justify-center">
      {/* Mobile container */}
      <div className="w-full max-w-[430px] min-h-screen bg-[#f5f5f5] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-4 bg-white">
          <button className="p-2 text-gray-700" aria-label="Calendar">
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
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          </button>
          <h1 className="text-xl font-semibold text-gray-900">Reservaciones</h1>
          <button
            onClick={handleLogout}
            className="p-2 text-gray-700 hover:text-red-500"
            aria-label="Logout"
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
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16,17 21,12 16,7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex bg-white border-b border-gray-200">
          <button
            onClick={() => setActiveTab("all")}
            className={`flex-1 py-3 text-sm font-medium transition-colors relative ${activeTab === "all"
                ? "text-[#1a9bbd]"
                : "text-gray-500 hover:text-gray-700"
              }`}
          >
            Todas
            {activeTab === "all" && (
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-0.5 bg-[#1a9bbd]" />
            )}
          </button>
          <button
            onClick={() => setActiveTab("pending")}
            className={`flex-1 py-3 text-sm font-medium transition-colors relative ${activeTab === "pending"
                ? "text-[#1a9bbd]"
                : "text-gray-500 hover:text-gray-700"
              }`}
          >
            Pendientes
            {activeTab === "pending" && (
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-0.5 bg-[#1a9bbd]" />
            )}
          </button>
          <button
            onClick={() => setActiveTab("confirmed")}
            className={`flex-1 py-3 text-sm font-medium transition-colors relative ${activeTab === "confirmed"
                ? "text-[#1a9bbd]"
                : "text-gray-500 hover:text-gray-700"
              }`}
          >
            Confirmadas
            {activeTab === "confirmed" && (
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-0.5 bg-[#1a9bbd]" />
            )}
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto pb-20">
          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <span className="text-gray-500">Cargando reservaciones...</span>
            </div>
          ) : Object.keys(groupedReservations).length === 0 ? (
            <div className="flex items-center justify-center py-20">
              <span className="text-gray-500">No hay reservaciones</span>
            </div>
          ) : (
            Object.entries(groupedReservations).map(([date, reservations]) => (
              <div key={date}>
                {/* Date Header */}
                <div className="px-4 py-4">
                  <h2 className="text-lg font-semibold text-gray-900">{date}</h2>
                </div>

                {/* Reservation Cards */}
                <div className="px-4 space-y-4">
                  {reservations.map((reservation) => (
                    <ReservationCard
                      key={reservation.id}
                      reservation={reservation}
                      onAccept={() => handleAccept(reservation.id)}
                      onReject={() => handleReject(reservation.id)}
                      onDelete={() => handleDelete(reservation.id)}
                      onWhatsApp={() => handleWhatsApp(reservation)}
                      onCopyMessage={() => handleCopyMessage(reservation.id)}
                      loading={loading}
                    />
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Bottom Navigation */}
        <BottomNavigation activeScreen={activeScreen} setActiveScreen={setActiveScreen} />
      </div>
    </div>
  );
}

function ReservationCard({
  reservation,
  onAccept,
  onReject,
  onDelete,
  onWhatsApp,
  onCopyMessage,
  loading,
}: {
  reservation: Reservation;
  onAccept: () => void;
  onReject: () => void;
  onDelete: () => void;
  onWhatsApp: () => void;
  onCopyMessage: () => void;
  loading: boolean;
}) {
  const isPending = reservation.status === "pending";
  const isConfirmed = reservation.status === "confirmed";
  const isCancelled = reservation.status === "cancelled";

  const getStatusBadge = () => {
    switch (reservation.status) {
      case "pending":
        return "bg-orange-100 text-orange-500";
      case "confirmed":
        return "bg-green-100 text-green-600";
      case "cancelled":
        return "bg-red-100 text-red-500";
      case "completed":
        return "bg-blue-100 text-blue-600";
      case "no_show":
        return "bg-gray-100 text-gray-500";
      default:
        return "bg-gray-100 text-gray-500";
    }
  };

  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm">
      {/* Status Badge and Time */}
      <div className="flex items-center justify-between mb-3">
        <span
          className={`px-2 py-1 text-xs font-semibold rounded ${getStatusBadge()}`}
        >
          {getStatusText(reservation.status)}
        </span>
        <span className="text-lg font-semibold text-gray-900">
          {reservation.time}
        </span>
      </div>

      {/* Client Info */}
      <div className="flex items-center gap-3 mb-3">
        <div className="w-12 h-12 rounded-full bg-gray-200 overflow-hidden flex-shrink-0">
          <div className="w-full h-full bg-gradient-to-br from-gray-300 to-gray-400 flex items-center justify-center">
            <span className="text-white font-semibold text-lg">
              {reservation.clientName.charAt(0)}
            </span>
          </div>
        </div>
        <div>
          <h3 className="font-semibold text-gray-900">
            {reservation.clientName}
          </h3>
          <p className="text-sm text-gray-500">Cita de peluquería</p>
        </div>
      </div>

      {/* Phone */}
      {reservation.phone && (
        <div className="flex items-center gap-2 mb-4 text-gray-600">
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
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
          </svg>
          <span className="text-sm">{reservation.phone}</span>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex items-center gap-2">
        {isPending && (
          <>
            <button
              onClick={onAccept}
              disabled={loading}
              className="flex-1 py-3 bg-[#1a9bbd] hover:bg-[#168aa8] disabled:bg-gray-400 text-white font-semibold rounded-full transition-colors text-sm"
            >
              Aceptar
            </button>
            <button
              onClick={onReject}
              disabled={loading}
              className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 disabled:bg-gray-50 text-gray-700 font-semibold rounded-full transition-colors text-sm"
            >
              Rechazar
            </button>
          </>
        )}
        {isConfirmed && (
          <button
            onClick={onReject}
            disabled={loading}
            className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-full transition-colors text-sm"
          >
            Cancelar Cita
          </button>
        )}
        {isCancelled && (
          <button
            onClick={onDelete}
            disabled={loading}
            className="flex-1 py-3 bg-red-100 hover:bg-red-200 text-red-600 font-semibold rounded-full transition-colors text-sm"
          >
            Eliminar
          </button>
        )}

        {/* Copy Message Button */}
        <button
          onClick={onCopyMessage}
          className="w-12 h-12 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center transition-colors"
          title="Copiar mensaje"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#666"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
        </button>

        {/* WhatsApp Button */}
        {reservation.phone && (
          <button
            onClick={onWhatsApp}
            className="w-12 h-12 bg-green-100 hover:bg-green-200 rounded-full flex items-center justify-center transition-colors"
            title="Enviar WhatsApp"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="#22c55e"
            >
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}

function BottomNavigation({
  activeScreen,
  setActiveScreen
}: {
  activeScreen: "reservations" | "create" | "manage" | "settings";
  setActiveScreen: (screen: "reservations" | "create" | "manage" | "settings") => void;
}) {
  const navItems = [
    {
      id: "reservations" as const,
      label: "Reservaciones",
      icon: (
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
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      ),
    },
    {
      id: "create" as const,
      label: "Crear Reserva",
      icon: (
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
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="16" />
          <line x1="8" y1="12" x2="16" y2="12" />
        </svg>
      ),
    },
    {
      id: "manage" as const,
      label: "Gestionar Días",
      icon: (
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
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
          <line x1="8" y1="14" x2="16" y2="14" />
          <line x1="12" y1="11" x2="12" y2="17" />
        </svg>
      ),
    },
    {
      id: "settings" as const,
      label: "Configuración",
      icon: (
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
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      ),
    },
  ];

  return (
    <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] bg-white border-t border-gray-200 px-4 py-2">
      <div className="flex justify-around items-center">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveScreen(item.id)}
            className={`flex flex-col items-center py-2 px-3 transition-colors ${activeScreen === item.id ? "text-[#1a9bbd]" : "text-gray-400"
              }`}
          >
            {item.icon}
            <span className="text-xs mt-1 font-medium">{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
