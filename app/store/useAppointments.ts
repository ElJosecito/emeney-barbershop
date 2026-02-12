import { create } from "zustand";
import { supabase } from "../lib/supabase";
import type {
  TimeSlot,
  Appointment,
  AppointmentFull,
  AppointmentStatus,
  Profile,
} from "../lib/database.types";

interface AvailableSlot {
  slot_id: string;
  slot_time: string;
  is_available: boolean;
}

interface AppointmentsState {
  appointments: AppointmentFull[];
  myAppointments: Appointment[];
  availableSlots: AvailableSlot[];
  loading: boolean;

  // Client actions
  getAvailableSlots: (date: string) => Promise<AvailableSlot[]>;
  bookAppointment: (slotId: string, notes?: string) => Promise<{ appointmentId: string | null; error: Error | null }>;
  getMyAppointments: (userId: string) => Promise<Appointment[]>;

  // Admin actions
  getAllAppointments: (status?: AppointmentStatus) => Promise<AppointmentFull[]>;
  confirmAppointment: (appointmentId: string) => Promise<{ error: Error | null }>;
  cancelAppointment: (appointmentId: string) => Promise<{ error: Error | null }>;
  completeAppointment: (appointmentId: string) => Promise<{ error: Error | null }>;
  markNoShow: (appointmentId: string) => Promise<{ error: Error | null }>;
  deleteAppointment: (appointmentId: string) => Promise<{ error: Error | null }>;
  adminCreateAppointment: (clientId: string, date: string, time: string, notes?: string, isWalkIn?: boolean) => Promise<{ appointmentId: string | null; error: Error | null }>;

  // WhatsApp
  generateWhatsAppMessage: (appointmentId: string) => Promise<{ message: string | null; error: Error | null }>;
  getWhatsAppLink: (phone: string, message: string) => string;

  // Clients list (for admin)
  getClients: () => Promise<Profile[]>;
  getWalkInClients: () => Promise<{ id: string; full_name: string; phone: string | null }[]>;
  createClient: (fullName: string, phone?: string) => Promise<{ clientId: string | null; error: Error | null }>;
}

// Helper para llamar RPC sin tipado estricto
const rpc = async (fnName: string, params?: Record<string, unknown>) => {
  return (supabase.rpc as any)(fnName, params);
};

export const useAppointments = create<AppointmentsState>((set, get) => ({
  appointments: [],
  myAppointments: [],
  availableSlots: [],
  loading: false,

  // ============
  // Client Actions
  // ============

  getAvailableSlots: async (date: string) => {
    set({ loading: true });

    try {
      const { data, error } = await rpc("get_available_slots", { p_date: date });

      if (error) {
        console.error("Error fetching slots:", error);
        set({ loading: false });
        return [];
      }

      const slots = (data || []) as AvailableSlot[];
      set({ availableSlots: slots, loading: false });
      return slots;
    } catch (err) {
      console.error("Error fetching slots:", err);
      set({ loading: false });
      return [];
    }
  },

  bookAppointment: async (slotId: string, notes?: string) => {
    set({ loading: true });

    try {
      const { data, error } = await rpc("book_appointment", {
        p_slot_id: slotId,
        p_notes: notes || null,
      });

      set({ loading: false });

      if (error) {
        return { appointmentId: null, error };
      }

      return { appointmentId: data as string, error: null };
    } catch (err) {
      set({ loading: false });
      return { appointmentId: null, error: err as Error };
    }
  },

  getMyAppointments: async (userId: string) => {
    set({ loading: true });

    try {
      const { data, error } = await supabase
        .from("appointments")
        .select("*")
        .eq("client_id", userId)
        .order("appointment_date", { ascending: true })
        .order("appointment_time", { ascending: true });

      if (error) {
        console.error("Error fetching my appointments:", error);
        set({ loading: false });
        return [];
      }

      const appointments = (data || []) as Appointment[];
      set({ myAppointments: appointments, loading: false });
      return appointments;
    } catch (err) {
      console.error("Error fetching my appointments:", err);
      set({ loading: false });
      return [];
    }
  },

  // ============
  // Admin Actions
  // ============

  getAllAppointments: async (status?: AppointmentStatus) => {
    set({ loading: true });

    try {
      let query = supabase
        .from("appointments")
        .select(`
          *,
          profiles:client_id(*),
          time_slots(*)
        `)
        .order("appointment_date", { ascending: true })
        .order("appointment_time", { ascending: true });

      if (status) {
        query = query.eq("status", status);
      }

      const { data, error } = await query;

      if (error) {
        console.error("Error fetching all appointments:", error);
        set({ loading: false });
        return [];
      }

      const appointments = (data || []) as AppointmentFull[];
      set({ appointments, loading: false });
      return appointments;
    } catch (err) {
      console.error("Error fetching all appointments:", err);
      set({ loading: false });
      return [];
    }
  },

  confirmAppointment: async (appointmentId: string) => {
    try {
      const { error } = await rpc("confirm_appointment", {
        appointment_id: appointmentId,
      });

      return { error: error || null };
    } catch (err) {
      return { error: err as Error };
    }
  },

  cancelAppointment: async (appointmentId: string) => {
    try {
      const { error } = await rpc("cancel_appointment", {
        appointment_id: appointmentId,
      });

      return { error: error || null };
    } catch (err) {
      return { error: err as Error };
    }
  },

  completeAppointment: async (appointmentId: string) => {
    try {
      const { error } = await rpc("complete_appointment", {
        appointment_id: appointmentId,
      });

      return { error: error || null };
    } catch (err) {
      return { error: err as Error };
    }
  },

  markNoShow: async (appointmentId: string) => {
    try {
      const { error } = await rpc("mark_no_show", {
        appointment_id: appointmentId,
      });

      return { error: error || null };
    } catch (err) {
      return { error: err as Error };
    }
  },

  deleteAppointment: async (appointmentId: string) => {
    try {
      const { error } = await rpc("delete_appointment", {
        appointment_id: appointmentId,
      });

      return { error: error || null };
    } catch (err) {
      return { error: err as Error };
    }
  },

  adminCreateAppointment: async (clientId: string, date: string, time: string, notes?: string, isWalkIn?: boolean) => {
    try {
      const { data, error } = await rpc("admin_create_appointment", {
        p_client_id: clientId,
        p_appointment_date: date,
        p_appointment_time: time,
        p_notes: notes || null,
        p_is_walk_in: isWalkIn || false,
      });

      if (error) {
        return { appointmentId: null, error };
      }

      return { appointmentId: data as string, error: null };
    } catch (err) {
      return { appointmentId: null, error: err as Error };
    }
  },

  // ============
  // WhatsApp
  // ============

  generateWhatsAppMessage: async (appointmentId: string) => {
    try {
      const { data, error } = await rpc("generate_whatsapp_message", {
        appointment_id: appointmentId,
      });

      if (error) {
        return { message: null, error };
      }

      return { message: data as string, error: null };
    } catch (err) {
      return { message: null, error: err as Error };
    }
  },

  getWhatsAppLink: (phone: string, message: string) => {
    const cleanPhone = phone.replace(/\D/g, "");
    const encodedMessage = encodeURIComponent(message);
    return `https://wa.me/${cleanPhone}?text=${encodedMessage}`;
  },

  // ============
  // Clients
  // ============

  getClients: async () => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("role", "client")
        .order("full_name", { ascending: true });

      if (error) {
        console.error("Error fetching clients:", error);
        return [];
      }

      return (data || []) as Profile[];
    } catch (err) {
      console.error("Error fetching clients:", err);
      return [];
    }
  },

  getWalkInClients: async () => {
    try {
      const { data, error } = await supabase
        .from("walk_in_clients")
        .select("id, full_name, phone")
        .order("full_name", { ascending: true });

      if (error) {
        console.error("Error fetching walk-in clients:", error);
        return [];
      }

      return data || [];
    } catch (err) {
      console.error("Error fetching walk-in clients:", err);
      return [];
    }
  },

  createClient: async (fullName: string, phone?: string) => {
    try {
      const { data, error } = await rpc("admin_create_client", {
        p_full_name: fullName,
        p_phone: phone || null,
      });

      if (error) {
        return { clientId: null, error };
      }

      return { clientId: data as string, error: null };
    } catch (err) {
      return { clientId: null, error: err as Error };
    }
  },
}));

export default useAppointments;