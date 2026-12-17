export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      admin_emails: {
        Row: {
          email: string
        }
        ComputedFields: never
        Insert: {
          email: string
        }
        Update: {
          email?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          commission_percent: number
          id: boolean
          rates: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          commission_percent?: number
          id?: boolean
          rates?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          commission_percent?: number
          id?: boolean
          rates?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      driver_documents: {
        Row: {
          created_at: string
          doc_type: Database["public"]["Enums"]["doc_type"]
          driver_id: string
          file_path: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          doc_type: Database["public"]["Enums"]["doc_type"]
          driver_id: string
          file_path: string
          id?: string
        }
        Update: {
          created_at?: string
          doc_type?: Database["public"]["Enums"]["doc_type"]
          driver_id?: string
          file_path?: string
          id?: string
        }
        Relationships: []
      }
      drivers: {
        Row: {
          area_kind: string
          base_address: string
          base_lat: number
          base_lng: number
          created_at: string
          full_name: string
          is_online: boolean
          phone: string
          reviewed_at: string | null
          status: Database["public"]["Enums"]["driver_status"]
          user_id: string
          vehicle_model: string
          vehicle_plate: string
          vehicle_type: Database["public"]["Enums"]["vehicle_type"]
          wallet_balance: number
        }
        ComputedFields: never
        Insert: {
          area_kind: string
          base_address: string
          base_lat: number
          base_lng: number
          created_at?: string
          full_name: string
          is_online?: boolean
          phone: string
          reviewed_at?: string | null
          status?: Database["public"]["Enums"]["driver_status"]
          user_id: string
          vehicle_model?: string
          vehicle_plate: string
          vehicle_type: Database["public"]["Enums"]["vehicle_type"]
          wallet_balance?: number
        }
        Update: {
          area_kind?: string
          base_address?: string
          base_lat?: number
          base_lng?: number
          created_at?: string
          full_name?: string
          is_online?: boolean
          phone?: string
          reviewed_at?: string | null
          status?: Database["public"]["Enums"]["driver_status"]
          user_id?: string
          vehicle_model?: string
          vehicle_plate?: string
          vehicle_type?: Database["public"]["Enums"]["vehicle_type"]
          wallet_balance?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          currency: string
          full_name: string
          id: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          full_name?: string
          id: string
          phone?: string
        }
        Update: {
          created_at?: string
          currency?: string
          full_name?: string
          id?: string
          phone?: string
        }
        Relationships: []
      }
      ride_otps: {
        Row: {
          attempts: number
          customer_id: string
          otp: string
          ride_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          customer_id: string
          otp: string
          ride_id: string
        }
        Update: {
          attempts?: number
          customer_id?: string
          otp?: string
          ride_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ride_otps_ride_id_fkey"
            columns: ["ride_id"]
            isOneToOne: true
            referencedRelation: "rides"
            referencedColumns: ["id"]
          },
        ]
      }
      rides: {
        Row: {
          accepted_at: string | null
          commission_amount: number | null
          commission_percent: number | null
          completed_at: string | null
          created_at: string
          currency: string
          customer_id: string
          customer_name: string
          distance_km: number
          driver_earnings: number | null
          driver_id: string | null
          driver_lat: number | null
          driver_lng: number | null
          driver_loc_at: string | null
          drop_address: string
          drop_lat: number
          drop_lng: number
          fare_base: number
          fare_display: number
          id: string
          pickup_address: string
          pickup_lat: number
          pickup_lng: number
          service_mode: Database["public"]["Enums"]["service_mode"]
          share_token: string
          started_at: string | null
          status: Database["public"]["Enums"]["ride_status"]
          vehicle_type: Database["public"]["Enums"]["vehicle_type"]
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          commission_amount?: number | null
          commission_percent?: number | null
          completed_at?: string | null
          created_at?: string
          currency?: string
          customer_id: string
          customer_name?: string
          distance_km: number
          driver_earnings?: number | null
          driver_id?: string | null
          driver_lat?: number | null
          driver_lng?: number | null
          driver_loc_at?: string | null
          drop_address: string
          drop_lat: number
          drop_lng: number
          fare_base: number
          fare_display: number
          id?: string
          pickup_address: string
          pickup_lat: number
          pickup_lng: number
          service_mode: Database["public"]["Enums"]["service_mode"]
          share_token?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["ride_status"]
          vehicle_type: Database["public"]["Enums"]["vehicle_type"]
        }
        Update: {
          accepted_at?: string | null
          commission_amount?: number | null
          commission_percent?: number | null
          completed_at?: string | null
          created_at?: string
          currency?: string
          customer_id?: string
          customer_name?: string
          distance_km?: number
          driver_earnings?: number | null
          driver_id?: string | null
          driver_lat?: number | null
          driver_lng?: number | null
          driver_loc_at?: string | null
          drop_address?: string
          drop_lat?: number
          drop_lng?: number
          fare_base?: number
          fare_display?: number
          id?: string
          pickup_address?: string
          pickup_lat?: number
          pickup_lng?: number
          service_mode?: Database["public"]["Enums"]["service_mode"]
          share_token?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["ride_status"]
          vehicle_type?: Database["public"]["Enums"]["vehicle_type"]
        }
        Relationships: []
      }
      sos_alerts: {
        Row: {
          created_at: string
          id: string
          lat: number | null
          lng: number | null
          raised_by: string
          resolved: boolean
          ride_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          lat?: number | null
          lng?: number | null
          raised_by: string
          resolved?: boolean
          ride_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          lat?: number | null
          lng?: number | null
          raised_by?: string
          resolved?: boolean
          ride_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sos_alerts_ride_id_fkey"
            columns: ["ride_id"]
            isOneToOne: false
            referencedRelation: "rides"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vehicle_pricing: {
        Row: {
          base_fare: number
          min_fare: number
          per_km: number
          updated_at: string
          vehicle_type: Database["public"]["Enums"]["vehicle_type"]
        }
        ComputedFields: never
        Insert: {
          base_fare: number
          min_fare: number
          per_km: number
          updated_at?: string
          vehicle_type: Database["public"]["Enums"]["vehicle_type"]
        }
        Update: {
          base_fare?: number
          min_fare?: number
          per_km?: number
          updated_at?: string
          vehicle_type?: Database["public"]["Enums"]["vehicle_type"]
        }
        Relationships: []
      }
      wallet_transactions: {
        Row: {
          amount: number
          balance_after: number
          created_at: string
          created_by: string | null
          driver_id: string
          id: string
          kind: string
          note: string
          ride_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance_after: number
          created_at?: string
          created_by?: string | null
          driver_id: string
          id?: string
          kind: string
          note?: string
          ride_id?: string | null
        }
        Update: {
          amount?: number
          balance_after?: number
          created_at?: string
          created_by?: string | null
          driver_id?: string
          id?: string
          kind?: string
          note?: string
          ride_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wallet_transactions_ride_id_fkey"
            columns: ["ride_id"]
            isOneToOne: false
            referencedRelation: "rides"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_ride: { Args: { _ride: string }; Returns: undefined }
      admin_recharge_wallet: {
        Args: { _amount: number; _driver: string; _note: string }
        Returns: number
      }
      admin_set_driver_status: {
        Args: {
          _driver: string
          _status: Database["public"]["Enums"]["driver_status"]
        }
        Returns: undefined
      }
      admin_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      cancel_ride: { Args: { _ride: string }; Returns: undefined }
      complete_ride: { Args: { _ride: string }; Returns: undefined }
      get_ride_driver: {
        Args: { _ride: string }
        Returns: {
          full_name: string
          phone: string
          selfie_path: string
          vehicle_model: string
          vehicle_plate: string
          vehicle_type: Database["public"]["Enums"]["vehicle_type"]
        }[]
      }
      get_shared_trip: {
        Args: { _token: string }
        Returns: {
          completed_at: string
          driver_lat: number
          driver_lng: number
          driver_loc_at: string
          driver_name: string
          drop_address: string
          drop_lat: number
          drop_lng: number
          pickup_address: string
          pickup_lat: number
          pickup_lng: number
          service_mode: Database["public"]["Enums"]["service_mode"]
          started_at: string
          status: Database["public"]["Enums"]["ride_status"]
          vehicle_model: string
          vehicle_plate: string
          vehicle_type: Database["public"]["Enums"]["vehicle_type"]
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      haversine_km: {
        Args: { lat1: number; lat2: number; lng1: number; lng2: number }
        Returns: number
      }
      list_open_requests: {
        Args: Record<PropertyKey, never>
        Returns: {
          commission_estimate: number
          created_at: string
          distance_km: number
          drop_address: string
          fare_base: number
          id: string
          pickup_address: string
          pickup_distance_km: number
          service_mode: Database["public"]["Enums"]["service_mode"]
        }[]
      }
      raise_sos: {
        Args: { _lat?: number; _lng?: number; _ride?: string }
        Returns: undefined
      }
      register_driver: {
        Args: {
          _area_kind: string
          _base_address: string
          _base_lat: number
          _base_lng: number
          _full_name: string
          _phone: string
          _vehicle_model: string
          _vehicle_plate: string
          _vehicle_type: Database["public"]["Enums"]["vehicle_type"]
        }
        Returns: undefined
      }
      request_ride: {
        Args: {
          _currency: string
          _distance_km: number
          _drop_address: string
          _drop_lat: number
          _drop_lng: number
          _mode: Database["public"]["Enums"]["service_mode"]
          _pickup_address: string
          _pickup_lat: number
          _pickup_lng: number
          _vehicle: Database["public"]["Enums"]["vehicle_type"]
        }
        Returns: string
      }
      set_driver_online: { Args: { _online: boolean }; Returns: undefined }
      start_ride: { Args: { _otp: string; _ride: string }; Returns: boolean }
      update_ride_location: {
        Args: { _lat: number; _lng: number; _ride: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user"
      doc_type:
        | "government_id"
        | "driving_license"
        | "vehicle_rc"
        | "insurance"
        | "selfie"
        | "aadhaar_front"
        | "aadhaar_back"
        | "pan_card"
        | "ration_card"
        | "passport"
        | "driving_license_front"
        | "driving_license_back"
        | "vehicle_photo"
      driver_status: "pending" | "approved" | "rejected"
      ride_status:
        | "requested"
        | "accepted"
        | "in_progress"
        | "completed"
        | "cancelled"
      service_mode: "village_local" | "village_to_city" | "city_metro"
      vehicle_type: "bike" | "mini" | "sedan" | "suv"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
      doc_type: [
        "government_id",
        "driving_license",
        "vehicle_rc",
        "insurance",
        "selfie",
        "aadhaar_front",
        "aadhaar_back",
        "pan_card",
        "ration_card",
        "passport",
        "driving_license_front",
        "driving_license_back",
        "vehicle_photo",
      ],
      driver_status: ["pending", "approved", "rejected"],
      ride_status: [
        "requested",
        "accepted",
        "in_progress",
        "completed",
        "cancelled",
      ],
      service_mode: ["village_local", "village_to_city", "city_metro"],
      vehicle_type: ["bike", "mini", "sedan", "suv"],
    },
  },
} as const
