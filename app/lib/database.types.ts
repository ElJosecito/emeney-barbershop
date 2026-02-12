// Tipos generados para la base de datos de Supabase
// Basado en schema.sql

export type AppointmentStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'no_show';
export type UserRole = 'client' | 'admin';

export interface Profile {
  id: string;
  full_name: string;
  phone: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface BusinessHours {
  id: string;
  day_of_week: number; // 0=Domingo ... 6=Sábado
  opens_at: string;
  closes_at: string;
  is_closed: boolean;
  created_at: string;
  updated_at: string;
}

export interface TimeSlot {
  id: string;
  slot_date: string;
  slot_time: string;
  is_available: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Appointment {
  id: string;
  client_id: string | null;
  walk_in_client_id: string | null;
  slot_id: string | null;
  appointment_date: string;
  appointment_time: string;
  status: AppointmentStatus;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface WalkInClient {
  id: string;
  full_name: string;
  phone: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface MessageTemplate {
  id: string;
  name: string;
  template: string;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Settings {
  id: string;
  key: string;
  value: string | number | boolean | object;
  created_at: string;
  updated_at: string;
}

// Tipos para joins comunes
export interface AppointmentWithClient extends Appointment {
  profiles: Profile;
}

export interface AppointmentWithSlot extends Appointment {
  time_slots: TimeSlot;
}

export interface AppointmentFull extends Appointment {
  profiles: Profile;
  time_slots: TimeSlot | null;
}

// Database schema type para Supabase
export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Profile, 'id' | 'created_at' | 'updated_at'>>;
      };
      business_hours: {
        Row: BusinessHours;
        Insert: Omit<BusinessHours, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<BusinessHours, 'id' | 'created_at' | 'updated_at'>>;
      };
      time_slots: {
        Row: TimeSlot;
        Insert: Omit<TimeSlot, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<TimeSlot, 'id' | 'created_at' | 'updated_at'>>;
      };
      appointments: {
        Row: Appointment;
        Insert: Omit<Appointment, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Appointment, 'id' | 'created_at' | 'updated_at'>>;
      };
      message_templates: {
        Row: MessageTemplate;
        Insert: Omit<MessageTemplate, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<MessageTemplate, 'id' | 'created_at' | 'updated_at'>>;
      };
      settings: {
        Row: Settings;
        Insert: Omit<Settings, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Settings, 'id' | 'created_at' | 'updated_at'>>;
      };
    };
    Functions: {
      confirm_appointment: {
        Args: { appointment_id: string };
        Returns: void;
      };
      cancel_appointment: {
        Args: { appointment_id: string };
        Returns: void;
      };
      complete_appointment: {
        Args: { appointment_id: string };
        Returns: void;
      };
      mark_no_show: {
        Args: { appointment_id: string };
        Returns: void;
      };
      delete_appointment: {
        Args: { appointment_id: string };
        Returns: void;
      };
      admin_create_appointment: {
        Args: {
          p_client_id: string;
          p_appointment_date: string;
          p_appointment_time: string;
          p_notes?: string;
        };
        Returns: string;
      };
      book_appointment: {
        Args: {
          p_slot_id: string;
          p_notes?: string;
        };
        Returns: string;
      };
      get_available_slots: {
        Args: { p_date: string };
        Returns: { slot_id: string; slot_time: string; is_available: boolean }[];
      };
      generate_whatsapp_message: {
        Args: { appointment_id: string };
        Returns: string;
      };
      generate_weekly_slots: {
        Args: Record<string, never>;
        Returns: void;
      };
      weekly_cleanup: {
        Args: Record<string, never>;
        Returns: void;
      };
      cleanup_and_regenerate: {
        Args: Record<string, never>;
        Returns: void;
      };
    };
  };
}
