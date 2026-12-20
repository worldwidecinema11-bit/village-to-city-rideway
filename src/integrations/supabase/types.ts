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
      driver_verifications: {
        Row: {
          checked_at: string
          checks: NonNullable<Json>
          driver_id: string
          reasons: NonNullable<Json>
          result: string
          summary: string
        }
        ComputedFields: never
        Insert: {
          checked_at?: string
          checks?: NonNullable<Json>
          driver_id: string
          reasons?: NonNullable<Json>
          result: string
          summary?: string
        }
        Update: {
          checked_at?: string
          checks?: NonNullable<Json>
          driver_id?: string
          reasons?: NonNullable<Json>
          result?: string
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "driver_verifications_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: true
            referencedRelation: "drivers"
            referencedColumns: ["user_id"]
          },
        ]
      }
      drivers: {
        Row: {
          agreement_signature_path: string | null
          agreement_signed_at: string | null
          agreement_version: string | null
          area_kind: string
          bank_account: string
          bank_ifsc: string
          base_address: string
          base_lat: number
          base_lng: number
          created_at: string
          date_of_birth: string | null
          district: string
          emergency_contact: string
          father_name: string
          full_name: string
          gender: string | null
          is_online: boolean
          last_lat: number | null
          last_lng: number | null
          last_loc_at: string | null
          phone: string
          pincode: string
          reviewed_at: string | null
          service_range_km: number | null
          state: string
          status: Database["public"]["Enums"]["driver_status"]
          submitted_at: string | null
          upi_id: string
          user_id: string
          vehicle_model: string
          vehicle_plate: string
          vehicle_type: Database["public"]["Enums"]["vehicle_type"]
          village_city: string
          wallet_balance: number
          women_passengers_only: boolean
        }
        ComputedFields: never
        Insert: {
          agreement_signature_path?: string | null
          agreement_signed_at?: string | null
          agreement_version?: string | null
          area_kind: string
          bank_account?: string
          bank_ifsc?: string
          base_address: string
          base_lat: number
          base_lng: number
          created_at?: string
          date_of_birth?: string | null
          district?: string
          emergency_contact?: string
          father_name?: string
          full_name: string
          gender?: string | null
          is_online?: boolean
          last_lat?: number | null
          last_lng?: number | null
          last_loc_at?: string | null
          phone: string
          pincode?: string
          reviewed_at?: string | null
          service_range_km?: number | null
          state?: string
          status?: Database["public"]["Enums"]["driver_status"]
          submitted_at?: string | null
          upi_id?: string
          user_id: string
          vehicle_model?: string
          vehicle_plate: string
          vehicle_type: Database["public"]["Enums"]["vehicle_type"]
          village_city?: string
          wallet_balance?: number
          women_passengers_only?: boolean
        }
        Update: {
          agreement_signature_path?: string | null
          agreement_signed_at?: string | null
          agreement_version?: string | null
          area_kind?: string
          bank_account?: string
          bank_ifsc?: string
          base_address?: string
          base_lat?: number
          base_lng?: number
          created_at?: string
          date_of_birth?: string | null
          district?: string
          emergency_contact?: string
          father_name?: string
          full_name?: string
          gender?: string | null
          is_online?: boolean
          last_lat?: number | null
          last_lng?: number | null
          last_loc_at?: string | null
          phone?: string
          pincode?: string
          reviewed_at?: string | null
          service_range_km?: number | null
          state?: string
          status?: Database["public"]["Enums"]["driver_status"]
          submitted_at?: string | null
          upi_id?: string
          user_id?: string
          vehicle_model?: string
          vehicle_plate?: string
          vehicle_type?: Database["public"]["Enums"]["vehicle_type"]
          village_city?: string
          wallet_balance?: number
          women_passengers_only?: boolean
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          currency: string
          full_name: string
          gender: string | null
          id: string
          phone: string
          terms_accepted_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          full_name?: string
          gender?: string | null
          id: string
          phone?: string
          terms_accepted_at?: string | null
        }
        Update: {
          created_at?: string
          currency?: string
          full_name?: string
          gender?: string | null
          id?: string
          phone?: string
          terms_accepted_at?: string | null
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
      ride_reviews: {
        Row: {
          company_comment: string
          company_rating: number
          created_at: string
          customer_id: string
          customer_name: string
          driver_comment: string
          driver_id: string
          driver_rating: number
          hidden: boolean
          ride_id: string
        }
        ComputedFields: never
        Insert: {
          company_comment?: string
          company_rating: number
          created_at?: string
          customer_id: string
          customer_name?: string
          driver_comment?: string
          driver_id: string
          driver_rating: number
          hidden?: boolean
          ride_id: string
        }
        Update: {
          company_comment?: string
          company_rating?: number
          created_at?: string
          customer_id?: string
          customer_name?: string
          driver_comment?: string
          driver_id?: string
          driver_rating?: number
          hidden?: boolean
          ride_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ride_reviews_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "ride_reviews_ride_id_fkey"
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
          declined_driver_ids: string[]
          distance_km: number
          driver_earnings: number | null
          driver_id: string | null
          driver_lat: number | null
          driver_lng: number | null
          driver_loc_at: string | null
          driver_speed_kmh: number | null
          drop_address: string
          drop_lat: number
          drop_lng: number
          fare_base: number
          fare_display: number
          id: string
          matched_auto: boolean
          paid_at: string | null
          payment_method: string | null
          payment_status: string
          pickup_address: string
          pickup_lat: number
          pickup_lng: number
          safety_confirmed_at: string | null
          service_mode: Database["public"]["Enums"]["service_mode"]
          share_token: string
          started_at: string | null
          status: Database["public"]["Enums"]["ride_status"]
          vehicle_type: Database["public"]["Enums"]["vehicle_type"]
          women_only: boolean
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
          declined_driver_ids?: string[]
          distance_km: number
          driver_earnings?: number | null
          driver_id?: string | null
          driver_lat?: number | null
          driver_lng?: number | null
          driver_loc_at?: string | null
          driver_speed_kmh?: number | null
          drop_address: string
          drop_lat: number
          drop_lng: number
          fare_base: number
          fare_display: number
          id?: string
          matched_auto?: boolean
          paid_at?: string | null
          payment_method?: string | null
          payment_status?: string
          pickup_address: string
          pickup_lat: number
          pickup_lng: number
          safety_confirmed_at?: string | null
          service_mode: Database["public"]["Enums"]["service_mode"]
          share_token?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["ride_status"]
          vehicle_type: Database["public"]["Enums"]["vehicle_type"]
          women_only?: boolean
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
          declined_driver_ids?: string[]
          distance_km?: number
          driver_earnings?: number | null
          driver_id?: string | null
          driver_lat?: number | null
          driver_lng?: number | null
          driver_loc_at?: string | null
          driver_speed_kmh?: number | null
          drop_address?: string
          drop_lat?: number
          drop_lng?: number
          fare_base?: number
          fare_display?: number
          id?: string
          matched_auto?: boolean
          paid_at?: string | null
          payment_method?: string | null
          payment_status?: string
          pickup_address?: string
          pickup_lat?: number
          pickup_lng?: number
          safety_confirmed_at?: string | null
          service_mode?: Database["public"]["Enums"]["service_mode"]
          share_token?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["ride_status"]
          vehicle_type?: Database["public"]["Enums"]["vehicle_type"]
          women_only?: boolean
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
      accept_customer_terms: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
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
      confirm_cash_payment: { Args: { _ride: string }; Returns: undefined }
      confirm_ride_safety: {
        Args: { _driver_ok: boolean; _passenger_ok: boolean; _ride: string }
        Returns: undefined
      }
      driver_today: { Args: { _since: string }; Returns: Json }
      get_ride_driver: {
        Args: { _ride: string }
        Returns: {
          full_name: string
          phone: string
          selfie_path: string
          vehicle_model: string
          vehicle_plate: string
          vehicle_type: Database["public"]["Enums"]["vehicle_type"]
          verified_female: boolean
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
          women_only: boolean
        }[]
      }
      match_ride: { Args: { _ride: string }; Returns: string }
      public_reviews: { Args: Record<PropertyKey, never>; Returns: Json }
      raise_sos: {
        Args: { _lat?: number; _lng?: number; _ride?: string }
        Returns: undefined
      }
      register_driver: {
        Args: {
          _area_kind: string
          _bank_account: string
          _bank_ifsc: string
          _base_address: string
          _base_lat: number
          _base_lng: number
          _date_of_birth: string
          _district: string
          _emergency_contact: string
          _father_name: string
          _full_name: string
          _gender?: string
          _phone: string
          _pincode: string
          _state: string
          _upi_id: string
          _vehicle_model: string
          _vehicle_plate: string
          _vehicle_type: Database["public"]["Enums"]["vehicle_type"]
          _village_city: string
        }
        Returns: undefined
      }
      reopen_driver_application: {
        Args: Record<PropertyKey, never>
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
          _women_only?: boolean
        }
        Returns: string
      }
      set_driver_online: { Args: { _online: boolean }; Returns: undefined }
      set_driver_range: { Args: { _km: number }; Returns: undefined }
      set_driver_women_only: { Args: { _on: boolean }; Returns: undefined }
      start_ride: { Args: { _otp: string; _ride: string }; Returns: boolean }
      submit_driver_application: {
        Args: { _agreement_version: string; _signature_path: string }
        Returns: undefined
      }
      submit_ride_review: {
        Args: {
          _company_comment: string
          _company_rating: number
          _driver_comment: string
          _driver_rating: number
          _ride: string
        }
        Returns: undefined
      }
      update_driver_location: {
        Args: { _lat: number; _lng: number; _speed_kmh?: number }
        Returns: undefined
      }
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
      vehicle_type: "bike" | "auto" | "mini" | "sedan" | "suv"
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
      vehicle_type: ["bike", "auto", "mini", "sedan", "suv"],
    },
  },
} as const
