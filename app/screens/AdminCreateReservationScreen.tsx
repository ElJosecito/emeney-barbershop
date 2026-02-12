import { useState, useEffect } from "react";
import { useAppointments, type Profile } from "../store";

const DAYS_NAMES = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

// Generar los próximos 14 días
const generateNext14Days = () => {
  const days = [];
  const today = new Date();
  
  for (let i = 0; i < 14; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    
    days.push({
      date: date.toISOString().split("T")[0],
      dayOfWeek: DAYS_NAMES[date.getDay()],
      dayNumber: date.getDate(),
      isToday: i === 0,
    });
  }
  
  return days;
};

// Tipo unificado para clientes (registrados y walk-in)
interface ClientItem {
  id: string;
  full_name: string;
  phone: string | null;
  isWalkIn: boolean;
}

interface Props {
  isActive?: boolean;
}

export default function AdminCreateReservationScreen({ isActive = true }: Props) {
  const [step, setStep] = useState<"client" | "newClient" | "datetime" | "confirm">("client");
  const [allClients, setAllClients] = useState<ClientItem[]>([]);
  const [selectedClient, setSelectedClient] = useState<ClientItem | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [availableSlots, setAvailableSlots] = useState<{ slot_id: string; slot_time: string; is_available: boolean }[]>([]);
  const [notes, setNotes] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [days] = useState(generateNext14Days());
  
  // New client form
  const [newClientName, setNewClientName] = useState("");
  const [newClientPhone, setNewClientPhone] = useState("");

  const { getClients, getWalkInClients, getAvailableSlots, adminCreateAppointment, createClient, loading } = useAppointments();

  // Recargar cuando la pantalla se active
  useEffect(() => {
    if (isActive) {
      loadClients();
    }
  }, [isActive]);

  useEffect(() => {
    if (selectedDate) {
      loadSlots(selectedDate);
    }
  }, [selectedDate]);

  const loadClients = async () => {
    const [registeredClients, walkInClients] = await Promise.all([
      getClients(),
      getWalkInClients(),
    ]);
    
    const registered: ClientItem[] = registeredClients.map(c => ({
      id: c.id,
      full_name: c.full_name,
      phone: c.phone,
      isWalkIn: false,
    }));
    
    const walkIn: ClientItem[] = walkInClients.map(c => ({
      id: c.id,
      full_name: c.full_name,
      phone: c.phone,
      isWalkIn: true,
    }));
    
    setAllClients([...registered, ...walkIn].sort((a, b) => a.full_name.localeCompare(b.full_name)));
  };

  const loadSlots = async (date: string) => {
    const slots = await getAvailableSlots(date);
    setAvailableSlots(slots.filter(s => s.is_available));
  };

  const filteredClients = allClients.filter((client) =>
    client.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (client.phone && client.phone.includes(searchQuery))
  );

  const formatTime = (time: string): string => {
    const [hours] = time.split(":");
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? "PM" : "AM";
    const hour12 = hour % 12 || 12;
    return `${hour12}:00 ${ampm}`;
  };

  const handleSelectClient = (client: ClientItem) => {
    setSelectedClient(client);
    setStep("datetime");
  };

  const handleSelectTime = (time: string) => {
    setSelectedTime(time);
    setStep("confirm");
  };

  const handleCreateAppointment = async () => {
    if (!selectedClient || !selectedDate || !selectedTime) return;

    setIsLoading(true);
    const { appointmentId, error } = await adminCreateAppointment(
      selectedClient.id,
      selectedDate,
      selectedTime,
      notes || undefined,
      selectedClient.isWalkIn
    );
    setIsLoading(false);

    if (error) {
      alert("Error al crear la cita: " + error.message);
    } else {
      alert("¡Cita creada exitosamente!");
      // Reset form
      setStep("client");
      setSelectedClient(null);
      setSelectedDate("");
      setSelectedTime("");
      setNotes("");
      setSearchQuery("");
    }
  };

  const handleBack = () => {
    if (step === "newClient") {
      setStep("client");
      setNewClientName("");
      setNewClientPhone("");
    } else if (step === "datetime") {
      setStep("client");
      setSelectedDate("");
      setSelectedTime("");
    } else if (step === "confirm") {
      setStep("datetime");
      setSelectedTime("");
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5] flex justify-center">
      <div className="w-full max-w-[430px] min-h-screen bg-[#f5f5f5] flex flex-col">
        {/* Header */}
        <div className="flex items-center px-4 py-4 bg-white">
          {step !== "client" && (
            <button onClick={handleBack} className="p-2 mr-2 text-gray-600">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 12H5M12 19l-7-7 7-7"/>
              </svg>
            </button>
          )}
          <h1 className="text-xl font-semibold text-gray-900 flex-1 text-center">
            {step === "client" && "Seleccionar Cliente"}
            {step === "newClient" && "Nuevo Cliente"}
            {step === "datetime" && "Fecha y Hora"}
            {step === "confirm" && "Confirmar Cita"}
          </h1>
          <div className="w-10"></div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto pb-20">
          {/* Step 1: Select Client */}
          {step === "client" && (
            <div className="p-4">
              {/* Add New Client Button */}
              <button
                onClick={() => setStep("newClient")}
                className="w-full bg-[#1a9bbd] text-white p-4 rounded-xl shadow-sm flex items-center justify-center gap-2 mb-4 hover:bg-[#157a94] transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                  <circle cx="8.5" cy="7" r="4"/>
                  <line x1="20" y1="8" x2="20" y2="14"/>
                  <line x1="23" y1="11" x2="17" y2="11"/>
                </svg>
                <span className="font-semibold">Agregar Nuevo Cliente</span>
              </button>

              <input
                type="text"
                placeholder="Buscar por nombre o teléfono..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1a9bbd] mb-4 text-gray-900"
              />

              <div className="space-y-2">
                {filteredClients.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">
                    {searchQuery ? "No se encontraron clientes" : "No hay clientes registrados"}
                  </p>
                ) : (
                  filteredClients.map((client) => (
                    <button
                      key={client.id}
                      onClick={() => handleSelectClient(client)}
                      className="w-full bg-white p-4 rounded-xl shadow-sm flex items-center gap-3 hover:shadow-md transition-shadow text-left"
                    >
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg ${client.isWalkIn ? 'bg-orange-500' : 'bg-[#1a9bbd]'}`}>
                        {client.full_name.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-gray-900">{client.full_name}</p>
                          {client.isWalkIn && (
                            <span className="text-xs bg-orange-100 text-orange-600 px-2 py-0.5 rounded-full">Sin cita</span>
                          )}
                        </div>
                        <p className="text-sm text-gray-500">{client.phone || "Sin teléfono"}</p>
                      </div>
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400">
                        <path d="M9 18l6-6-6-6"/>
                      </svg>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Step: New Client Form */}
          {step === "newClient" && (
            <div className="p-4">
              <div className="bg-white rounded-xl shadow-sm p-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nombre Completo *
                  </label>
                  <input
                    type="text"
                    value={newClientName}
                    onChange={(e) => setNewClientName(e.target.value)}
                    placeholder="Ej: Juan Pérez"
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1a9bbd] text-gray-900"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Teléfono (opcional)
                  </label>
                  <input
                    type="tel"
                    value={newClientPhone}
                    onChange={(e) => setNewClientPhone(e.target.value)}
                    placeholder="Ej: +1 809 555 1234"
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1a9bbd] text-gray-900"
                  />
                </div>

                <button
                  onClick={async () => {
                    if (!newClientName.trim()) {
                      alert("El nombre es requerido");
                      return;
                    }
                    setIsLoading(true);
                    const { clientId, error } = await createClient(newClientName.trim(), newClientPhone.trim() || undefined);
                    setIsLoading(false);

                    if (error) {
                      alert("Error al crear cliente: " + error.message);
                    } else if (clientId) {
                      const newClient: ClientItem = {
                        id: clientId,
                        full_name: newClientName.trim(),
                        phone: newClientPhone.trim() || null,
                        isWalkIn: true,
                      };
                      setAllClients((prev) => [...prev, newClient].sort((a, b) => a.full_name.localeCompare(b.full_name)));
                      setSelectedClient(newClient);
                      setNewClientName("");
                      setNewClientPhone("");
                      setStep("datetime");
                    }
                  }}
                  disabled={isLoading || !newClientName.trim()}
                  className="w-full bg-[#1a9bbd] text-white py-4 rounded-xl font-semibold hover:bg-[#157a94] transition-colors disabled:opacity-50"
                >
                  {isLoading ? "Creando..." : "Crear Cliente y Continuar"}
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Select Date & Time */}
          {step === "datetime" && (
            <div className="p-4">
              {/* Selected Client Info */}
              <div className="bg-white p-3 rounded-xl shadow-sm mb-4 flex items-center gap-3">
                <div className="w-10 h-10 bg-[#1a9bbd] rounded-full flex items-center justify-center text-white font-bold">
                  {selectedClient?.full_name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{selectedClient?.full_name}</p>
                  <p className="text-xs text-gray-500">{selectedClient?.phone || "Sin teléfono"}</p>
                </div>
              </div>

              {/* Date Selection */}
              <h3 className="font-semibold text-gray-900 mb-3">Selecciona una fecha</h3>
              <div className="flex gap-2 overflow-x-auto pb-3 mb-4">
                {days.map((day) => (
                  <button
                    key={day.date}
                    onClick={() => setSelectedDate(day.date)}
                    className={`flex-shrink-0 w-16 py-3 rounded-xl text-center transition-all ${
                      selectedDate === day.date
                        ? "bg-[#1a9bbd] text-white shadow-md"
                        : "bg-white text-gray-900 shadow-sm"
                    }`}
                  >
                    <div className="text-xs opacity-70">{day.dayOfWeek}</div>
                    <div className="text-lg font-bold">{day.dayNumber}</div>
                  </button>
                ))}
              </div>

              {/* Time Selection */}
              {selectedDate && (
                <>
                  <h3 className="font-semibold text-gray-900 mb-3">Selecciona una hora</h3>
                  {loading ? (
                    <p className="text-center text-gray-500 py-4">Cargando horarios...</p>
                  ) : availableSlots.length === 0 ? (
                    <p className="text-center text-gray-500 py-4">No hay horarios disponibles</p>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {availableSlots.map((slot) => (
                        <button
                          key={slot.slot_id}
                          onClick={() => handleSelectTime(slot.slot_time)}
                          className={`py-3 rounded-xl text-center font-medium transition-all ${
                            selectedTime === slot.slot_time
                              ? "bg-[#1a9bbd] text-white shadow-md"
                              : "bg-white text-gray-900 shadow-sm"
                          }`}
                        >
                          {formatTime(slot.slot_time)}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Step 3: Confirm */}
          {step === "confirm" && (
            <div className="p-4">
              <div className="bg-white rounded-xl shadow-sm p-4 mb-4">
                <h3 className="font-semibold text-gray-900 mb-4">Resumen de la Cita</h3>
                
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Cliente</span>
                    <span className="font-medium text-gray-900">{selectedClient?.full_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Teléfono</span>
                    <span className="font-medium text-gray-900">{selectedClient?.phone || "—"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Fecha</span>
                    <span className="font-medium text-gray-900">
                      {new Date(selectedDate + "T00:00:00").toLocaleDateString("es-ES", {
                        weekday: "long",
                        day: "numeric",
                        month: "long"
                      })}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Hora</span>
                    <span className="font-medium text-gray-900">{formatTime(selectedTime)}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-4 mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Notas (opcional)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Agregar notas sobre la cita..."
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1a9bbd] text-gray-900 resize-none"
                />
              </div>

              <button
                onClick={handleCreateAppointment}
                disabled={isLoading || loading}
                className="w-full bg-[#1a9bbd] text-white py-4 rounded-xl font-semibold hover:bg-[#157a94] transition-colors disabled:opacity-50"
              >
                {isLoading ? "Creando..." : "Crear Cita"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
