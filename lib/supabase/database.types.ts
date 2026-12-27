export type Json = string | number | boolean | null | {
    [key: string]: Json | undefined;
} | Json[];
export type Database = {
    "public": {
        Tables: {
            "assignments": {
                Row: {
                    "course_id": string;
                    "created_at": string;
                    "deadline": string | null;
                    "description": string | null;
                    "id": string;
                    "owner_id": string;
                    "priority": string;
                    "status": string;
                    "title": string;
                    "updated_at": string;
                };
                ComputedFields: never;
                Insert: {
                    "course_id": string;
                    "created_at"?: string;
                    "deadline"?: string | null;
                    "description"?: string | null;
                    "id"?: string;
                    "owner_id": string;
                    "priority"?: string;
                    "status"?: string;
                    "title": string;
                    "updated_at"?: string;
                };
                Update: {
                    "course_id"?: string;
                    "created_at"?: string;
                    "deadline"?: string | null;
                    "description"?: string | null;
                    "id"?: string;
                    "owner_id"?: string;
                    "priority"?: string;
                    "status"?: string;
                    "title"?: string;
                    "updated_at"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "assignments_owner_id_course_id_fkey";
                        columns: [
                            "owner_id",
                            "course_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "courses";
                        referencedColumns: [
                            "owner_id",
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "assignments_owner_id_fkey";
                        columns: [
                            "owner_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "profiles";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            "class_schedules": {
                Row: {
                    "course_id": string;
                    "created_at": string;
                    "day_of_week": number;
                    "end_time": string;
                    "id": string;
                    "location": string | null;
                    "owner_id": string;
                    "start_time": string;
                    "updated_at": string;
                };
                ComputedFields: never;
                Insert: {
                    "course_id": string;
                    "created_at"?: string;
                    "day_of_week": number;
                    "end_time": string;
                    "id"?: string;
                    "location"?: string | null;
                    "owner_id": string;
                    "start_time": string;
                    "updated_at"?: string;
                };
                Update: {
                    "course_id"?: string;
                    "created_at"?: string;
                    "day_of_week"?: number;
                    "end_time"?: string;
                    "id"?: string;
                    "location"?: string | null;
                    "owner_id"?: string;
                    "start_time"?: string;
                    "updated_at"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "class_schedules_owner_id_course_id_fkey";
                        columns: [
                            "owner_id",
                            "course_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "courses";
                        referencedColumns: [
                            "owner_id",
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "class_schedules_owner_id_fkey";
                        columns: [
                            "owner_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "profiles";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            "courses": {
                Row: {
                    "course_code": string | null;
                    "created_at": string;
                    "credits": number | null;
                    "description": string | null;
                    "id": string;
                    "instructor": string | null;
                    "name": string;
                    "owner_id": string;
                    "semester_id": string;
                    "updated_at": string;
                };
                ComputedFields: never;
                Insert: {
                    "course_code"?: string | null;
                    "created_at"?: string;
                    "credits"?: number | null;
                    "description"?: string | null;
                    "id"?: string;
                    "instructor"?: string | null;
                    "name": string;
                    "owner_id": string;
                    "semester_id": string;
                    "updated_at"?: string;
                };
                Update: {
                    "course_code"?: string | null;
                    "created_at"?: string;
                    "credits"?: number | null;
                    "description"?: string | null;
                    "id"?: string;
                    "instructor"?: string | null;
                    "name"?: string;
                    "owner_id"?: string;
                    "semester_id"?: string;
                    "updated_at"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "courses_owner_id_fkey";
                        columns: [
                            "owner_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "profiles";
                        referencedColumns: [
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "courses_owner_id_semester_id_fkey";
                        columns: [
                            "owner_id",
                            "semester_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "semesters";
                        referencedColumns: [
                            "owner_id",
                            "id"
                        ];
                    }
                ];
            };
            "profiles": {
                Row: {
                    "created_at": string;
                    "full_name": string;
                    "id": string;
                    "updated_at": string;
                };
                ComputedFields: never;
                Insert: {
                    "created_at"?: string;
                    "full_name": string;
                    "id": string;
                    "updated_at"?: string;
                };
                Update: {
                    "created_at"?: string;
                    "full_name"?: string;
                    "id"?: string;
                    "updated_at"?: string;
                };
                Relationships: [
                ];
            };
            "semesters": {
                Row: {
                    "created_at": string;
                    "end_date": string;
                    "id": string;
                    "is_active": boolean;
                    "name": string;
                    "owner_id": string;
                    "start_date": string;
                    "updated_at": string;
                };
                ComputedFields: never;
                Insert: {
                    "created_at"?: string;
                    "end_date": string;
                    "id"?: string;
                    "is_active"?: boolean;
                    "name": string;
                    "owner_id": string;
                    "start_date": string;
                    "updated_at"?: string;
                };
                Update: {
                    "created_at"?: string;
                    "end_date"?: string;
                    "id"?: string;
                    "is_active"?: boolean;
                    "name"?: string;
                    "owner_id"?: string;
                    "start_date"?: string;
                    "updated_at"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "semesters_owner_id_fkey";
                        columns: [
                            "owner_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "profiles";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
        };
        Views: {
            [_ in never]: never;
        };
        Functions: {
            "activate_semester": {
                Args: {
                    "p_semester_id": string;
                };
                Returns: string;
            };
            "create_semester": {
                Args: {
                    "p_end_date": string;
                    "p_name": string;
                    "p_start_date": string;
                };
                Returns: string;
            };
        };
        Enums: {
            [_ in never]: never;
        };
        CompositeTypes: {
            [_ in never]: never;
        };
    };
};
type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;
type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];
export type Tables<DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]) | {
    schema: keyof DatabaseWithoutInternals;
}, TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] & DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"]) : never = never> = DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] & DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
    Row: infer R;
} ? R : never : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]) ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
    Row: infer R;
} ? R : never : never;
export type TablesInsert<DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | {
    schema: keyof DatabaseWithoutInternals;
}, TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] : never = never> = DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
    Insert: infer I;
} ? I : never : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
    Insert: infer I;
} ? I : never : never;
export type TablesUpdate<DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | {
    schema: keyof DatabaseWithoutInternals;
}, TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] : never = never> = DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
    Update: infer U;
} ? U : never : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
    Update: infer U;
} ? U : never : never;
export type Enums<DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"] | {
    schema: keyof DatabaseWithoutInternals;
}, EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"] : never = never> = DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName] : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"] ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions] : never;
export type CompositeTypes<PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"] | {
    schema: keyof DatabaseWithoutInternals;
}, CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"] : never = never> = PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName] : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"] ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions] : never;
export const Constants = {
    "public": {
        Enums: {}
    }
} as const;
