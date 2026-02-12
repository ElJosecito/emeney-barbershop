import { useState, useEffect } from "react";
import { useSettings, type BusinessHours } from "../store";

const DAYS_MAP = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

// Generar opciones de hora (6:00 AM - 10:00 PM)
const TIME_OPTIONS = Array.from({ length: 17 }, (_, i) => {
  const hour = i + 6;
  const value = `${hour.toString().padStart(2, "0")}:00`;
  const label = hour < 12 
    ? `${hour}:00 AM` 
    : hour === 12 
      ? `12:00 PM` 
      : `${hour - 12}:00 PM`;
  return { value, label };
});

// Helper para normalizar tiempo a formato HH:00
const normalizeTime = (time: string | undefined | null, defaultValue = "08:00"): string => {
  if (!time) return defaultValue;
  // Remover comillas si existen
  const cleaned = String(time).replace(/"/g, "");
  // Tomar solo HH:MM (sin segundos)
  return cleaned.slice(0, 5);
};

interface Props {
  isActive?: boolean;
}

export default function SettingsScreen({ isActive = true }: Props) {
  const [activeTab, setActiveTab] = useState<"hours" | "general">("hours");
  const [businessHours, setBusinessHours] = useState<BusinessHours[]>([]);
  const [interval, setInterval] = useState("60");
  const [breakStart, setBreakStart] = useState("12:00");
  const [breakEnd, setBreakEnd] = useState("14:00");
  const [isSaving, setIsSaving] = useState(false);

  const {
    getBusinessHours,
    updateBusinessHours,
    getSettings,
    updateSetting,
    loading,
  } = useSettings();

  // Recargar cuando la pantalla se active
  useEffect(() => {
    if (isActive) {
      loadData();
    }
  }, [isActive]);

  const loadData = async () => {
    const hours = await getBusinessHours();
    setBusinessHours(hours);

    const settings = await getSettings();
    setInterval(String(settings.appointment_interval || "60"));
    setBreakStart(normalizeTime(settings.break_start));
    setBreakEnd(normalizeTime(settings.break_end));
  };

  const handleUpdateHours = async (dayOfWeek: number, field: string, value: any) => {
    const { error } = await updateBusinessHours(dayOfWeek, { [field]: value });
    if (!error) {
      setBusinessHours((prev) =>
        prev.map((h) =>
          h.day_of_week === dayOfWeek ? { ...h, [field]: value } : h
        )
      );
    }
  };

  const handleSaveGeneral = async () => {
    setIsSaving(true);
    await updateSetting("appointment_interval", interval);
    await updateSetting("break_start", breakStart);
    await updateSetting("break_end", breakEnd);
    setIsSaving(false);
    alert("Configuración guardada");
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5] flex justify-center">
      <div className="w-full max-w-[430px] min-h-screen bg-[#f5f5f5] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-center px-4 py-4 bg-white">
          <h1 className="text-xl font-semibold text-gray-900">Configuración</h1>
        </div>

        {/* Tabs */}
        <div className="flex bg-white border-b border-gray-200">
          <button
            onClick={() => setActiveTab("hours")}
            className={`flex-1 py-3 text-sm font-medium transition-colors relative ${
              activeTab === "hours"
                ? "text-[#1a9bbd]"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Horarios
            {activeTab === "hours" && (
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-0.5 bg-[#1a9bbd]" />
            )}
          </button>
          <button
            onClick={() => setActiveTab("general")}
            className={`flex-1 py-3 text-sm font-medium transition-colors relative ${
              activeTab === "general"
                ? "text-[#1a9bbd]"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            General
            {activeTab === "general" && (
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-0.5 bg-[#1a9bbd]" />
            )}
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto pb-20 p-4">
          {activeTab === "hours" ? (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Horarios de Trabajo
              </h2>
              {businessHours.map((hour) => (
                <div key={hour.id} className="bg-white rounded-xl p-4 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-semibold text-gray-900">
                      {DAYS_MAP[hour.day_of_week]}
                    </span>
                    <label className="flex items-center gap-2">
                      <span className="text-sm text-gray-600">Cerrado</span>
                      <input
                        type="checkbox"
                        checked={hour.is_closed}
                        onChange={(e) =>
                          handleUpdateHours(
                            hour.day_of_week,
                            "is_closed",
                            e.target.checked
                          )
                        }
                        className="w-5 h-5 accent-[#1a9bbd]"
                      />
                    </label>
                  </div>

                  {!hour.is_closed && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm text-gray-600 mb-1">
                          Apertura
                        </label>
                        <select
                          value={normalizeTime(hour.opens_at)}
                          onChange={(e) =>
                            handleUpdateHours(
                              hour.day_of_week,
                              "opens_at",
                              e.target.value
                            )
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1a9bbd] bg-white text-gray-900 appearance-none"
                        >
                          {TIME_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm text-gray-600 mb-1">
                          Cierre
                        </label>
                        <select
                          value={normalizeTime(hour.closes_at, "20:00")}
                          onChange={(e) =>
                            handleUpdateHours(
                              hour.day_of_week,
                              "closes_at",
                              e.target.value
                            )
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1a9bbd] bg-white text-gray-900 appearance-none"
                        >
                          {TIME_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Configuración General
              </h2>

              <div className="bg-white rounded-xl p-4 shadow-sm">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Intervalo de Citas
                </label>
                <select
                  value={interval}
                  onChange={(e) => setInterval(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1a9bbd] bg-white text-gray-900"
                >
                  <option value="30">30 minutos</option>
                  <option value="45">45 minutos</option>
                  <option value="60">1 hora</option>
                  <option value="90">1 hora 30 min</option>
                  <option value="120">2 horas</option>
                </select>
              </div>

              <div className="bg-white rounded-xl p-4 shadow-sm">
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Horario de Descanso
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Inicio
                    </label>
                    <select
                      value={breakStart}
                      onChange={(e) => setBreakStart(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1a9bbd] bg-white text-gray-900"
                    >
                      {TIME_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Fin
                    </label>
                    <select
                      value={breakEnd}
                      onChange={(e) => setBreakEnd(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1a9bbd] bg-white text-gray-900"
                    >
                      {TIME_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <button
                onClick={handleSaveGeneral}
                disabled={isSaving || loading}
                className="w-full bg-[#1a9bbd] text-white py-3 rounded-lg font-semibold hover:bg-[#157a94] transition-colors disabled:opacity-50"
              >
                {isSaving ? "Guardando..." : "Guardar Configuración"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
