import { useState, useEffect } from "react";
import { useSettings, useAppointments } from "../store";

const DAYS_NAMES = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MONTHS_NAMES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

// Generar los próximos 30 días
const generateNext30Days = () => {
  const days = [];
  const today = new Date();
  
  for (let i = 0; i < 30; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    
    days.push({
      date: date.toISOString().split("T")[0], // YYYY-MM-DD
      dayOfWeek: DAYS_NAMES[date.getDay()],
      dayNumber: date.getDate(),
      month: MONTHS_NAMES[date.getMonth()],
      isToday: i === 0,
    });
  }
  
  return days;
};

interface Props {
  isActive?: boolean;
}

export default function ManageDaysScreen({ isActive = true }: Props) {
  const [days] = useState(generateNext30Days());
  const [blockedDates, setBlockedDates] = useState<string[]>([]);
  const [appointmentsByDate, setAppointmentsByDate] = useState<Record<string, number>>({});
  const [availabilityByDate, setAvailabilityByDate] = useState<Record<string, { available: number; total: number }>>({});
  const [isLoading, setIsLoading] = useState(true);
  
  const { blockDate, unblockDate, getBlockedDates, loading } = useSettings();
  const { getAllAppointments, getAvailableSlots } = useAppointments();

  // Recargar cuando la pantalla se active
  useEffect(() => {
    if (isActive) {
      loadData();
    }
  }, [isActive]);

  const loadData = async () => {
    setIsLoading(true);
    
    // Cargar datos en paralelo
    const [blocked, appointments] = await Promise.all([
      getBlockedDates(),
      getAllAppointments()
    ]);
    
    setBlockedDates(blocked);
    
    // Contar citas por fecha (solo confirmed y pending)
    const countByDate: Record<string, number> = {};
    appointments.forEach((apt) => {
      if (apt.status === 'confirmed' || apt.status === 'pending') {
        const date = apt.appointment_date;
        countByDate[date] = (countByDate[date] || 0) + 1;
      }
    });
    
    setAppointmentsByDate(countByDate);
    
    // Cargar disponibilidad en paralelo (en lotes de 10 para no saturar)
    const availability: Record<string, { available: number; total: number }> = {};
    
    // Dividir en lotes de 10
    const batchSize = 10;
    for (let i = 0; i < days.length; i += batchSize) {
      const batch = days.slice(i, i + batchSize);
      const results = await Promise.all(
        batch.map(async (day) => {
          const slots = await getAvailableSlots(day.date);
          return {
            date: day.date,
            available: slots.filter(s => s.is_available).length,
            total: slots.length
          };
        })
      );
      
      results.forEach(r => {
        availability[r.date] = { available: r.available, total: r.total };
      });
    }
    
    setAvailabilityByDate(availability);
    setIsLoading(false);
  };

  const handleToggleDay = async (date: string) => {
    const isBlocked = blockedDates.includes(date);
    const hasAppointments = (appointmentsByDate[date] || 0) > 0;
    
    // Si tiene citas, no permitir bloquear
    if (!isBlocked && hasAppointments) {
      alert(`No puedes bloquear este día porque tiene ${appointmentsByDate[date]} cita(s) programada(s).`);
      return;
    }
    
    if (isBlocked) {
      // Desbloquear
      const { error } = await unblockDate(date);
      if (!error) {
        setBlockedDates((prev) => prev.filter((d) => d !== date));
      }
    } else {
      // Bloquear
      const { error } = await blockDate(date);
      if (!error) {
        setBlockedDates((prev) => [...prev, date]);
      }
    }
  };

  // Agrupar días por mes
  const groupedByMonth = days.reduce((acc, day) => {
    if (!acc[day.month]) {
      acc[day.month] = [];
    }
    acc[day.month].push(day);
    return acc;
  }, {} as Record<string, typeof days>);

  return (
    <div className="min-h-screen bg-[#f5f5f5] flex justify-center">
      <div className="w-full max-w-[430px] min-h-screen bg-[#f5f5f5] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-center px-4 py-4 bg-white">
          <h1 className="text-xl font-semibold text-gray-900">Gestión de Días</h1>
        </div>

        {/* Info */}
        <div className="px-4 py-3 bg-blue-50 border-b border-blue-100">
          <p className="text-sm text-blue-800">
            <span className="font-semibold text-green-600">Verde</span>: Días con espacios disponibles. 
            <span className="font-semibold text-orange-600">Naranja</span>: Completamente lleno. 
            <span className="font-semibold text-red-600">Rojo</span>: Bloqueado (no trabajas).
          </p>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto pb-20 p-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <span className="text-gray-500">Cargando...</span>
            </div>
          ) : (
            Object.entries(groupedByMonth).map(([month, monthDays]) => (
              <div key={month} className="mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-3">{month}</h2>
                <div className="grid grid-cols-5 gap-2">
                  {monthDays.map((day) => {
                    const isBlocked = blockedDates.includes(day.date);
                    const appointmentCount = appointmentsByDate[day.date] || 0;
                    const availability = availabilityByDate[day.date] || { available: 0, total: 0 };
                    const hasAppointments = appointmentCount > 0;
                    const isFullyBooked = !isBlocked && availability.total > 0 && availability.available === 0;
                    const hasAvailability = !isBlocked && availability.available > 0;
                    
                    return (
                      <button
                        key={day.date}
                        onClick={() => handleToggleDay(day.date)}
                        disabled={loading}
                        className={`
                          p-3 rounded-xl text-center transition-all relative
                          ${isBlocked 
                            ? "bg-red-500 text-white shadow-md" 
                            : isFullyBooked
                              ? "bg-orange-500 text-white shadow-md"
                              : hasAppointments
                                ? "bg-green-100 text-gray-900 shadow-sm hover:shadow-md border-2 border-green-500"
                                : "bg-white text-gray-900 shadow-sm hover:shadow-md"
                          }
                          ${day.isToday ? "ring-2 ring-[#1a9bbd]" : ""}
                          ${loading ? "opacity-50" : ""}
                        `}
                      >
                        <div className={`text-xs mb-1 ${
                          isBlocked 
                            ? 'text-white text-opacity-90' 
                            : isFullyBooked 
                              ? 'text-white text-opacity-90'
                              : hasAppointments 
                                ? 'text-green-700' 
                                : 'text-gray-500'
                        }`}>
                          {day.dayOfWeek}
                        </div>
                        <div className="text-lg font-bold">
                          {day.dayNumber}
                        </div>
                        {isBlocked ? (
                          <div className="text-[10px] mt-0.5 text-white font-medium">
                            Cerrado
                          </div>
                        ) : isFullyBooked ? (
                          <div className="text-[10px] mt-0.5 text-white font-medium">
                            Lleno
                          </div>
                        ) : hasAppointments ? (
                          <div className="absolute top-1 right-1 bg-green-600 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                            {appointmentCount}
                          </div>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Legend */}
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 w-full max-w-[430px] bg-white border-t border-gray-200 px-4 py-2">
          <div className="flex justify-center gap-3 text-xs">
            <div className="flex items-center gap-1">
              <div className="w-4 h-4 bg-white border border-gray-300 rounded"></div>
              <span className="text-gray-600">Libre</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-4 h-4 bg-green-100 border-2 border-green-500 rounded"></div>
              <span className="text-gray-600">Con citas</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-4 h-4 bg-orange-500 rounded"></div>
              <span className="text-gray-600">Lleno</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-4 h-4 bg-red-500 rounded"></div>
              <span className="text-gray-600">Bloqueado</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
