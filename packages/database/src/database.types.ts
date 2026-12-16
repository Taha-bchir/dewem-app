// Maintained by hand to match supabase/migrations. Update it in the same change as a migration.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          status: Database['public']['Enums']['account_status'];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          status?: Database['public']['Enums']['account_status'];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string | null;
          status?: Database['public']['Enums']['account_status'];
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          user_id: string;
          role: Database['public']['Enums']['app_role'];
          granted_by: string | null;
          granted_at: string;
        };
        Insert: {
          user_id: string;
          role: Database['public']['Enums']['app_role'];
          granted_by?: string | null;
          granted_at?: string;
        };
        Update: {
          user_id?: string;
          role?: Database['public']['Enums']['app_role'];
          granted_by?: string | null;
          granted_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'user_roles_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'user_roles_granted_by_fkey';
            columns: ['granted_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      user_role_events: {
        Row: {
          id: number;
          user_id: string;
          role: Database['public']['Enums']['app_role'];
          action: 'granted' | 'revoked';
          actor_id: string | null;
          occurred_at: string;
        };
        Insert: {
          id?: never;
          user_id: string;
          role: Database['public']['Enums']['app_role'];
          action: 'granted' | 'revoked';
          actor_id?: string | null;
          occurred_at?: string;
        };
        Update: {
          id?: never;
          user_id?: string;
          role?: Database['public']['Enums']['app_role'];
          action?: 'granted' | 'revoked';
          actor_id?: string | null;
          occurred_at?: string;
        };
        Relationships: [];
      };
      exercises: {
        Row: {
          id: string;
          slug: string;
          name: string;
          summary: string | null;
          primary_muscle: string;
          secondary_muscles: string[];
          equipment: string;
          difficulty: string;
          instructions: string[];
          safety_notes: string | null;
          status: Database['public']['Enums']['content_status'];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          summary?: string | null;
          primary_muscle: string;
          secondary_muscles?: string[];
          equipment?: string;
          difficulty?: string;
          instructions?: string[];
          safety_notes?: string | null;
          status?: Database['public']['Enums']['content_status'];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          name?: string;
          summary?: string | null;
          primary_muscle?: string;
          secondary_muscles?: string[];
          equipment?: string;
          difficulty?: string;
          instructions?: string[];
          safety_notes?: string | null;
          status?: Database['public']['Enums']['content_status'];
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      routines: {
        Row: {
          id: string;
          slug: string;
          title: string;
          summary: string | null;
          goal: string | null;
          level: string;
          focus_area: string | null;
          estimated_minutes: number | null;
          equipment_required: string[];
          coach_note: string | null;
          status: Database['public']['Enums']['content_status'];
          published_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          summary?: string | null;
          goal?: string | null;
          level?: string;
          focus_area?: string | null;
          estimated_minutes?: number | null;
          equipment_required?: string[];
          coach_note?: string | null;
          status?: Database['public']['Enums']['content_status'];
          published_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          title?: string;
          summary?: string | null;
          goal?: string | null;
          level?: string;
          focus_area?: string | null;
          estimated_minutes?: number | null;
          equipment_required?: string[];
          coach_note?: string | null;
          status?: Database['public']['Enums']['content_status'];
          published_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      routine_exercises: {
        Row: {
          id: string;
          routine_id: string;
          exercise_id: string;
          sort_order: number;
          sets: number | null;
          reps: string | null;
          duration_seconds: number | null;
          rest_seconds: number | null;
          tempo: string | null;
          prescription_notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          routine_id: string;
          exercise_id: string;
          sort_order: number;
          sets?: number | null;
          reps?: string | null;
          duration_seconds?: number | null;
          rest_seconds?: number | null;
          tempo?: string | null;
          prescription_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          routine_id?: string;
          exercise_id?: string;
          sort_order?: number;
          sets?: number | null;
          reps?: string | null;
          duration_seconds?: number | null;
          rest_seconds?: number | null;
          tempo?: string | null;
          prescription_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'routine_exercises_routine_id_fkey';
            columns: ['routine_id'];
            isOneToOne: false;
            referencedRelation: 'routines';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'routine_exercises_exercise_id_fkey';
            columns: ['exercise_id'];
            isOneToOne: false;
            referencedRelation: 'exercises';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      has_role: {
        Args: { required_role: Database['public']['Enums']['app_role'] };
        Returns: boolean;
      };
    };
    Enums: {
      app_role: 'member' | 'coach' | 'admin';
      account_status: 'active' | 'suspended';
      content_status: 'draft' | 'published' | 'archived';
    };
    CompositeTypes: Record<string, never>;
  };
};

type PublicSchema = Database['public'];

export type Tables<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Row'];
export type TablesInsert<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Insert'];
export type TablesUpdate<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Update'];
export type Enums<T extends keyof PublicSchema['Enums']> =
  PublicSchema['Enums'][T];
