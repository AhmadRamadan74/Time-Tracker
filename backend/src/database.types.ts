
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "break_rules": {
                  Row: {
                    "id": string,"min_work_minutes": number,"required_break_minutes": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"min_work_minutes": number,"required_break_minutes": number
                  }
                  Update: {
                    "id"?: string,"min_work_minutes"?: number,"required_break_minutes"?: number
                  }
                  Relationships: [
                    
                  ]
                },"breaks": {
                  Row: {
                    "end_at": string | null,"id": string,"start_at": string,"time_entry_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "end_at"?: string | null,"id"?: string,"start_at"?: string,"time_entry_id": string
                  }
                  Update: {
                    "end_at"?: string | null,"id"?: string,"start_at"?: string,"time_entry_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "breaks_time_entry_id_fkey"
      columns: ["time_entry_id"]
isOneToOne: false
      referencedRelation: "time_entries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "breaks_time_entry_id_fkey"
      columns: ["time_entry_id"]
isOneToOne: false
      referencedRelation: "time_entry_details"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"created_at": string,"id": string,"name": string,"role": Database["public"]['Enums']["user_role"],"weekly_target_hours": number
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"created_at"?: string,"id": string,"name": string,"role"?: Database["public"]['Enums']["user_role"],"weekly_target_hours"?: number
                  }
                  Update: {
                    "avatar_url"?: string | null,"created_at"?: string,"id"?: string,"name"?: string,"role"?: Database["public"]['Enums']["user_role"],"weekly_target_hours"?: number
                  }
                  Relationships: [
                    
                  ]
                },"shifts": {
                  Row: {
                    "created_at": string,"id": string,"location": string,"planned_end": string,"planned_start": string,"status": Database["public"]['Enums']["shift_status"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"location": string,"planned_end": string,"planned_start": string,"status"?: Database["public"]['Enums']["shift_status"],"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"location"?: string,"planned_end"?: string,"planned_start"?: string,"status"?: Database["public"]['Enums']["shift_status"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "shifts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"time_entries": {
                  Row: {
                    "clock_in": string,"clock_out": string | null,"corrected_by": string | null,"correction_note": string | null,"created_at": string,"id": string,"shift_id": string | null,"status": Database["public"]['Enums']["entry_status"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "clock_in"?: string,"clock_out"?: string | null,"corrected_by"?: string | null,"correction_note"?: string | null,"created_at"?: string,"id"?: string,"shift_id"?: string | null,"status"?: Database["public"]['Enums']["entry_status"],"user_id": string
                  }
                  Update: {
                    "clock_in"?: string,"clock_out"?: string | null,"corrected_by"?: string | null,"correction_note"?: string | null,"created_at"?: string,"id"?: string,"shift_id"?: string | null,"status"?: Database["public"]['Enums']["entry_status"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "time_entries_corrected_by_fkey"
      columns: ["corrected_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "time_entries_shift_id_fkey"
      columns: ["shift_id"]
isOneToOne: false
      referencedRelation: "shift_details"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "time_entries_shift_id_fkey"
      columns: ["shift_id"]
isOneToOne: false
      referencedRelation: "shifts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "time_entries_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "shift_details": {
                  Row: {
                    "created_at": string,"employee_name": string,"id": string,"location": string,"planned_end": string,"planned_start": string,"shift_date": string | null,"status": Database["public"]['Enums']["shift_status"],"user_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "shifts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"time_entry_details": {
                  Row: {
                    "break_minutes": number | null,"breaks": Json | null,"clock_in": string,"clock_out": string | null,"corrected_by": string | null,"correction_note": string | null,"created_at": string,"employee_name": string,"id": string,"late_minutes": number | null,"location": string | null,"missing_break_minutes": number | null,"overtime_minutes": number | null,"planned_end": string | null,"planned_start": string | null,"shift_id": string | null,"status": Database["public"]['Enums']["entry_status"],"user_id": string,"weekly_target_hours": number,"work_date": string | null,"worked_minutes": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "time_entries_corrected_by_fkey"
      columns: ["corrected_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "time_entries_shift_id_fkey"
      columns: ["shift_id"]
isOneToOne: false
      referencedRelation: "shift_details"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "time_entries_shift_id_fkey"
      columns: ["shift_id"]
isOneToOne: false
      referencedRelation: "shifts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "time_entries_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "app_timezone":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"report_summary":
{ Args: { "p_from": string,"p_group_by": string,"p_to": string,"p_user_id"?: string }; Returns: {
              "break_minutes": number,"employee_name": string,"entries": number,"late_arrivals": number,"overtime_minutes": number,"period": string,"user_id": string,"worked_minutes": number
            }[]
                           }
          }
          Enums: {
            "entry_status": "pending"|"approved"|"corrected","shift_status": "planned"|"cancelled","user_role": "employee"|"manager"|"admin"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "entry_status": ["pending", "approved", "corrected"],"shift_status": ["planned", "cancelled"],"user_role": ["employee", "manager", "admin"]
          }
        }
} as const
