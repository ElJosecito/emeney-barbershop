import { create } from "zustand";
import { supabase } from "../lib/supabase";
import type { BusinessHours, Settings } from "../lib/database.types";

interface SettingsState {
  businessHours: BusinessHours[];
  settings: Record<string, any>;
  loading: boolean;
  
  // Business Hours
  getBusinessHours: () => Promise<BusinessHours[]>;
  updateBusinessHours: (dayOfWeek: number, data: Partial<BusinessHours>) => Promise<{ error: any }>;
  
  // Settings
  getSettings: () => Promise<Record<string, any>>;
  getSetting: (key: string) => Promise<any>;
  updateSetting: (key: string, value: any) => Promise<{ error: any }>;
  
  // Time Slots
  blockDate: (date: string) => Promise<{ error: any }>;
  unblockDate: (date: string) => Promise<{ error: any }>;
  getBlockedDates: () => Promise<string[]>;
}

export const useSettings = create<SettingsState>((set, get) => ({
  businessHours: [],
  settings: {},
  loading: false,

  // Get all business hours
  getBusinessHours: async () => {
    set({ loading: true });
    const { data, error } = await supabase
      .from("business_hours")
      .select("*")
      .order("day_of_week");

    set({ loading: false });
    
    if (error) {
      console.error("Error fetching business hours:", error);
      return [];
    }

    set({ businessHours: data || [] });
    return data || [];
  },

  // Update business hours for a specific day
  updateBusinessHours: async (dayOfWeek: number, data: Partial<BusinessHours>) => {
    set({ loading: true });
    
    const { error } = await supabase
      .from("business_hours")
      .update(data)
      .eq("day_of_week", dayOfWeek);

    set({ loading: false });

    if (!error) {
      // Refresh business hours
      get().getBusinessHours();
    }

    return { error };
  },

  // Get all settings
  getSettings: async () => {
    set({ loading: true });
    const { data, error } = await supabase
      .from("settings")
      .select("*");

    set({ loading: false });

    if (error) {
      console.error("Error fetching settings:", error);
      return {};
    }

    // Convert array to object
    const settingsObj: Record<string, any> = {};
    data?.forEach((setting) => {
      try {
        // Parse JSON value if it's a string
        settingsObj[setting.key] = typeof setting.value === 'string' 
          ? JSON.parse(setting.value) 
          : setting.value;
      } catch {
        settingsObj[setting.key] = setting.value;
      }
    });

    set({ settings: settingsObj });
    return settingsObj;
  },

  // Get a single setting
  getSetting: async (key: string) => {
    const { data, error } = await supabase
      .from("settings")
      .select("value")
      .eq("key", key)
      .single();

    if (error) {
      console.error(`Error fetching setting ${key}:`, error);
      return null;
    }

    try {
      return typeof data.value === 'string' ? JSON.parse(data.value) : data.value;
    } catch {
      return data.value;
    }
  },

  // Update a setting
  updateSetting: async (key: string, value: any) => {
    set({ loading: true });
    
    // Convert value to JSON string if needed
    const jsonValue = typeof value === 'object' ? JSON.stringify(value) : value;

    const { error } = await supabase
      .from("settings")
      .upsert({ key, value: jsonValue });

    set({ loading: false });

    if (!error) {
      // Update local state
      set((state) => ({
        settings: { ...state.settings, [key]: value }
      }));
    }

    return { error };
  },

  // Block a specific date (add to blocked_dates table)
  blockDate: async (date: string) => {
    set({ loading: true });
    
    const { error } = await supabase
      .from("blocked_dates")
      .insert({ blocked_date: date });

    set({ loading: false });
    return { error };
  },

  // Unblock a specific date (remove from blocked_dates table)
  unblockDate: async (date: string) => {
    set({ loading: true });
    
    const { error } = await supabase
      .from("blocked_dates")
      .delete()
      .eq("blocked_date", date);

    set({ loading: false });
    return { error };
  },

  // Get all blocked dates
  getBlockedDates: async () => {
    const { data, error } = await supabase
      .from("blocked_dates")
      .select("blocked_date");

    if (error) {
      console.error("Error fetching blocked dates:", error);
      return [];
    }

    return data?.map(d => d.blocked_date) || [];
  },
}));
