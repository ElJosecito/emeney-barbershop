import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { useAuth, useAppointments } from "../store";

type SlotStatus = "available" | "pending" | "booked";

interface TimeSlot {
  id: string;
  time: string;
  status: SlotStatus;
}

interface DaySchedule {
  id: string;
  date: string;
  fullDate: string; // YYYY-MM-DD format
  dayName: string;
  label?: string;
  totalSlots: number;
  availableSlots: number;
  slots: TimeSlot[];
  isFullyBooked?: boolean;
}

// Helper para formatear hora
const formatTime = (time: string): string => {
  const [hours] = time.split(":");
  const hour = parseInt(hours, 10);
  const ampm = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return `${hour12}:00 ${ampm}`;
};

// Helper para obtener nombre del día
const getDayName = (date: Date): string => {
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return days[date.getDay()];
};

// Helper para formatear fecha
const formatDate = (date: Date): string => {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[date.getMonth()]} ${date.getDate()}`;
};

// Helper para obtener etiqueta
const getLabel = (date: Date): string | undefined => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  const dateOnly = new Date(date);
  dateOnly.setHours(0, 0, 0, 0);
  
  if (dateOnly.getTime() === today.getTime()) return "Hoy";
  if (dateOnly.getTime() === tomorrow.getTime()) return "Mañana";
  return undefined;
};

export default function ScheduleScreen() {
  const [expandedDay, setExpandedDay] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<{
    dayId: string;
    slotId: string;
    time: string;
    fullDate: string;
  } | null>(null);
  const [schedule, setSchedule] = useState<DaySchedule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [bookingError, setBookingError] = useState<string | null>(null);
  
  const { user, isAdmin, signOut } = useAuth();
  const { getAvailableSlots, bookAppointment, loading } = useAppointments();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  // Cargar slots para los próximos 7 días (empezando desde mañana)
  useEffect(() => {
    const loadSchedule = async () => {
      setIsLoading(true);
      const days: DaySchedule[] = [];
      
      for (let i = 1; i <= 7; i++) { // Mostrar próximos 7 días desde mañana
        const date = new Date();
        date.setDate(date.getDate() + i);
        const dateStr = date.toISOString().split("T")[0];
        
        const slots = await getAvailableSlots(dateStr);
        
        const timeSlots: TimeSlot[] = slots.map((slot) => ({
          id: slot.slot_id,
          time: formatTime(slot.slot_time),
          status: slot.is_available ? "available" : "booked",
        }));
        
        days.push({
          id: `day-${i}`,
          date: formatDate(date),
          fullDate: dateStr,
          dayName: getDayName(date),
          label: getLabel(date),
          totalSlots: timeSlots.length,
          availableSlots: timeSlots.filter((s) => s.status === "available").length,
          slots: timeSlots,
          isFullyBooked: timeSlots.length === 0 || timeSlots.every((s) => s.status !== "available"),
        });
      }
      
      setSchedule(days);
      setIsLoading(false);
      
      // Expandir primer día con slots disponibles
      const firstAvailable = days.find((d) => !d.isFullyBooked);
      if (firstAvailable) {
        setExpandedDay(firstAvailable.id);
      }
    };

    loadSchedule();
  }, [getAvailableSlots]);

  const toggleDay = (dayId: string) => {
    if (expandedDay === dayId) {
      setExpandedDay(null);
    } else {
      setExpandedDay(dayId);
    }
  };

  const handleSlotSelect = (dayId: string, slotId: string, time: string, fullDate: string) => {
    setSelectedSlot({ dayId, slotId, time, fullDate });
    setBookingError(null);
  };

  const handleConfirm = async () => {
    if (!selectedSlot) return;
    
    if (!user) {
      navigate("/login");
      return;
    }
    
    setBookingError(null);
    const { appointmentId, error } = await bookAppointment(selectedSlot.slotId);
    
    if (error) {
      setBookingError(error.message || "Error al reservar");
    } else if (appointmentId) {
      // Redirigir a mis citas o mostrar confirmación
      navigate("/schedule?booked=true");
      // Recargar schedule
      window.location.reload();
    }
  };

  const handleLogin = () => {
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5] flex justify-center">
      {/* Mobile container */}
      <div className="w-full max-w-[430px] min-h-screen bg-[#f5f5f5] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-5 bg-white">
          <h1 className="text-2xl font-bold text-gray-900">Agenda</h1>
          {user ? (
            <div className="flex items-center gap-3">
              <span className="text-[#1a9bbd] font-semibold text-sm">
                {user.email?.split("@")[0]}
              </span>
              <button 
                onClick={handleLogout}
                className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                aria-label="Cerrar sesión"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
              </button>
            </div>
          ) : (
            <button 
              onClick={handleLogin}
              className="text-[#1a9bbd] hover:text-[#168aa8] font-semibold text-lg"
            >
              Iniciar sesión
            </button>
          )}
        </div>

        {/* Month Header */}
        <div className="py-8 text-center">
          <h2 className="text-sm font-semibold text-gray-400 tracking-widest">
            {new Date().toLocaleDateString("es-ES", { month: "long", year: "numeric" }).toUpperCase()}
          </h2>
        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-gray-500">Cargando horarios...</div>
          </div>
        ) : (
          /* Schedule List */
          <div className="flex-1 px-5 pb-24 space-y-4">
            {schedule.map((day) => (
              <DayCard
                key={day.id}
                day={day}
                isExpanded={expandedDay === day.id}
                onToggle={() => toggleDay(day.id)}
                selectedSlotId={
                  selectedSlot?.dayId === day.id ? selectedSlot.slotId : null
                }
                onSlotSelect={(slotId, time) =>
                  handleSlotSelect(day.id, slotId, time, day.fullDate)
                }
              />
            ))}
          </div>
        )}

        {/* Error Message */}
        {bookingError && (
          <div className="fixed bottom-20 left-1/2 -translate-x-1/2 w-full max-w-[400px] px-5">
            <div className="p-3 bg-red-100 border border-red-300 rounded-xl text-red-600 text-sm text-center">
              {bookingError}
            </div>
          </div>
        )}

        {/* Confirm Button */}
        {selectedSlot && (
          <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] px-5 pb-6">
            <button
              onClick={handleConfirm}
              disabled={loading}
              className="w-full py-4 bg-[#1a9bbd] hover:bg-[#168aa8] disabled:bg-gray-400 text-white font-semibold rounded-full transition-colors shadow-lg"
            >
              {loading ? "Reservando..." : `Confirmar (${selectedSlot.time})`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

interface DayCardProps {
  day: DaySchedule;
  isExpanded: boolean;
  onToggle: () => void;
  selectedSlotId: string | null;
  onSlotSelect: (slotId: string, time: string) => void;
}

function DayCard({
  day,
  isExpanded,
  onToggle,
  selectedSlotId,
  onSlotSelect,
}: DayCardProps) {
  const isLimited = day.availableSlots <= 2 && day.availableSlots > 0;

  return (
    <div className="bg-white rounded-3xl overflow-hidden shadow-sm">
      {/* Header */}
      <button
        onClick={onToggle}
        className="w-full px-6 py-5 flex items-center justify-between hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="text-left">
            <h3 className="text-lg font-semibold text-gray-900">
              {day.dayName}, {day.date}
            </h3>
            {day.label && (
              <p className="text-sm text-gray-500">{day.label}</p>
            )}
            {!day.isFullyBooked && !isExpanded && (
              <p
                className={`text-sm font-semibold mt-1 ${
                  isLimited ? "text-gray-400" : "text-[#1a9bbd]"
                }`}
              >
                {isLimited
                  ? `LIMITADO - ${day.availableSlots} CUPOS`
                  : `${day.availableSlots} CUPOS DISPONIBLES`}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          {day.isFullyBooked && (
            <span className="text-gray-400 font-medium">
              {day.totalSlots === 0 ? "Cerrado" : "Ful"}
            </span>
          )}
          {!day.isFullyBooked && (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`text-gray-400 transition-transform ${
                isExpanded ? "rotate-180" : ""
              }`}
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          )}
        </div>
      </button>

      {/* Expanded Content */}
      {isExpanded && !day.isFullyBooked && (
        <div className="px-6 pb-6">
          <p className="text-sm font-semibold text-[#1a9bbd] mb-2">
            {isLimited
              ? `LIMITADO - ${day.availableSlots} CUPOS`
              : `${day.availableSlots} CUPOS DISPONIBLES`}
          </p>
          <p className="text-sm text-gray-500 mb-5">
            Selecciona un horario disponible para iniciar la reserva.
          </p>

          {/* Time Slots Grid */}
          <div className="grid grid-cols-2 gap-3">
            {day.slots.map((slot) => (
              <TimeSlotButton
                key={slot.id}
                slot={slot}
                isSelected={selectedSlotId === slot.id}
                onSelect={() => onSlotSelect(slot.id, slot.time)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface TimeSlotButtonProps {
  slot: TimeSlot;
  isSelected: boolean;
  onSelect: () => void;
}

function TimeSlotButton({ slot, isSelected, onSelect }: TimeSlotButtonProps) {
  if (slot.status === "booked") {
    return (
      <button
        disabled
        className="px-4 py-3 rounded-full border-2 border-red-200 bg-red-50 text-red-400 font-medium flex items-center justify-center gap-2 cursor-not-allowed relative"
      >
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
          <circle cx="12" cy="12" r="10" />
          <line x1="15" y1="9" x2="9" y2="15" />
          <line x1="9" y1="9" x2="15" y2="15" />
        </svg>
        <span>{slot.time}</span>
      </button>
    );
  }

  if (slot.status === "pending") {
    return (
      <button
        disabled
        className="px-4 py-3 rounded-full border-2 border-dashed border-gray-300 bg-white text-gray-400 font-medium flex items-center justify-center cursor-not-allowed"
      >
        Pendiente
      </button>
    );
  }

  return (
    <button
      onClick={onSelect}
      className={`px-4 py-3 rounded-full border-2 font-medium flex items-center justify-center gap-2 transition-all ${
        isSelected
          ? "border-[#1a9bbd] bg-[#e8f4f8] text-[#1a9bbd]"
          : "border-gray-900 bg-white text-gray-900 hover:border-[#1a9bbd] hover:text-[#1a9bbd]"
      }`}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <circle cx="12" cy="12" r="10" />
      </svg>
      <span>{slot.time}</span>
    </button>
  );
}
