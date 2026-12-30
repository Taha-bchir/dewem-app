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
      user_fitness_goals: {
        Row: {
          user_id: string;
          goal: Database['public']['Enums']['fitness_goal'];
          created_at: string;
        };
        Insert: {
          user_id: string;
          goal: Database['public']['Enums']['fitness_goal'];
          created_at?: string;
        };
        Update: {
          user_id?: string;
          goal?: Database['public']['Enums']['fitness_goal'];
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'user_fitness_goals_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      coach_applications: {
        Row: {
          id: string;
          user_id: string;
          status: Database['public']['Enums']['coach_application_status'];
          headline: string;
          bio: string;
          qualifications: string;
          experience_years: number;
          specialties: Database['public']['Enums']['fitness_goal'][];
          age_groups: Database['public']['Enums']['age_group'][];
          reviewed_by: string | null;
          reviewed_at: string | null;
          decision_reason: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          status?: Database['public']['Enums']['coach_application_status'];
          headline: string;
          bio: string;
          qualifications: string;
          experience_years: number;
          specialties: Database['public']['Enums']['fitness_goal'][];
          age_groups: Database['public']['Enums']['age_group'][];
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          decision_reason?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          status?: Database['public']['Enums']['coach_application_status'];
          headline?: string;
          bio?: string;
          qualifications?: string;
          experience_years?: number;
          specialties?: Database['public']['Enums']['fitness_goal'][];
          age_groups?: Database['public']['Enums']['age_group'][];
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          decision_reason?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'coach_applications_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'coach_applications_reviewed_by_fkey';
            columns: ['reviewed_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      routines: {
        Row: {
          id: string;
          title: string;
          description: string;
          level: Database['public']['Enums']['training_level'];
          goal: Database['public']['Enums']['fitness_goal'];
          duration_minutes: number;
          exercises: Json;
          equipment: Database['public']['Enums']['routine_equipment'][];
          status: Database['public']['Enums']['routine_status'];
          published_at: string | null;
          created_by: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description: string;
          level: Database['public']['Enums']['training_level'];
          goal: Database['public']['Enums']['fitness_goal'];
          duration_minutes: number;
          exercises: Json;
          equipment?: Database['public']['Enums']['routine_equipment'][];
          status?: Database['public']['Enums']['routine_status'];
          published_at?: string | null;
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string;
          level?: Database['public']['Enums']['training_level'];
          goal?: Database['public']['Enums']['fitness_goal'];
          duration_minutes?: number;
          exercises?: Json;
          equipment?: Database['public']['Enums']['routine_equipment'][];
          status?: Database['public']['Enums']['routine_status'];
          published_at?: string | null;
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'routines_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'routines_updated_by_fkey';
            columns: ['updated_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      routine_favorites: {
        Row: {
          user_id: string;
          routine_id: string;
          created_at: string;
        };
        Insert: {
          user_id: string;
          routine_id: string;
          created_at?: string;
        };
        Update: {
          user_id?: string;
          routine_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'routine_favorites_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'routine_favorites_routine_id_fkey';
            columns: ['routine_id'];
            isOneToOne: false;
            referencedRelation: 'routines';
            referencedColumns: ['id'];
          },
        ];
      };
      workout_sessions: {
        Row: {
          id: string;
          user_id: string;
          routine_id: string;
          routine_title: string;
          exercises: Json;
          status: Database['public']['Enums']['workout_session_status'];
          started_at: string;
          completed_at: string | null;
          abandoned_at: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          routine_id: string;
          routine_title: string;
          exercises: Json;
          status?: Database['public']['Enums']['workout_session_status'];
          started_at?: string;
          completed_at?: string | null;
          abandoned_at?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          routine_id?: string;
          routine_title?: string;
          exercises?: Json;
          status?: Database['public']['Enums']['workout_session_status'];
          started_at?: string;
          completed_at?: string | null;
          abandoned_at?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'workout_sessions_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'workout_sessions_routine_id_fkey';
            columns: ['routine_id'];
            isOneToOne: false;
            referencedRelation: 'routines';
            referencedColumns: ['id'];
          },
        ];
      };
      workout_session_exercises: {
        Row: {
          session_id: string;
          position: number;
          target_sets: number;
          completed_sets: number;
          completed_at: string | null;
        };
        Insert: {
          session_id: string;
          position: number;
          target_sets: number;
          completed_sets?: number;
          completed_at?: string | null;
        };
        Update: {
          session_id?: string;
          position?: number;
          target_sets?: number;
          completed_sets?: number;
          completed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'workout_session_exercises_session_id_fkey';
            columns: ['session_id'];
            isOneToOne: false;
            referencedRelation: 'workout_sessions';
            referencedColumns: ['id'];
          },
        ];
      };
      foods: {
        Row: {
          id: string;
          name: string;
          serving_size: number;
          serving_unit: Database['public']['Enums']['food_unit'];
          calories_kcal: number;
          protein_g: number | null;
          carbs_g: number | null;
          fat_g: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          serving_size: number;
          serving_unit: Database['public']['Enums']['food_unit'];
          calories_kcal: number;
          protein_g?: number | null;
          carbs_g?: number | null;
          fat_g?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          serving_size?: number;
          serving_unit?: Database['public']['Enums']['food_unit'];
          calories_kcal?: number;
          protein_g?: number | null;
          carbs_g?: number | null;
          fat_g?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      meal_entries: {
        Row: {
          id: string;
          user_id: string;
          food_id: string;
          quantity: number;
          quantity_unit: Database['public']['Enums']['food_unit'];
          meal_type: Database['public']['Enums']['meal_type'];
          eaten_on: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          food_id: string;
          quantity: number;
          quantity_unit: Database['public']['Enums']['food_unit'];
          meal_type: Database['public']['Enums']['meal_type'];
          eaten_on: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          food_id?: string;
          quantity?: number;
          quantity_unit?: Database['public']['Enums']['food_unit'];
          meal_type?: Database['public']['Enums']['meal_type'];
          eaten_on?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'meal_entries_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'meal_entries_food_unit_fkey';
            columns: ['food_id', 'quantity_unit'];
            isOneToOne: false;
            referencedRelation: 'foods';
            referencedColumns: ['id', 'serving_unit'];
          },
        ];
      };
      user_settings: {
        Row: {
          user_id: string;
          time_zone: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          time_zone?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          time_zone?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'user_settings_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      calorie_inputs: {
        Row: {
          user_id: string;
          birth_date: string | null;
          sex: Database['public']['Enums']['calculation_sex'] | null;
          height_cm: number | null;
          weight_kg: number | null;
          activity_level: Database['public']['Enums']['activity_level'] | null;
          needs_medical_guidance: boolean | null;
          body_fat_percent: number | null;
          pace: Database['public']['Enums']['goal_pace'] | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          birth_date?: string | null;
          sex?: Database['public']['Enums']['calculation_sex'] | null;
          height_cm?: number | null;
          weight_kg?: number | null;
          activity_level?: Database['public']['Enums']['activity_level'] | null;
          needs_medical_guidance?: boolean | null;
          body_fat_percent?: number | null;
          pace?: Database['public']['Enums']['goal_pace'] | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          birth_date?: string | null;
          sex?: Database['public']['Enums']['calculation_sex'] | null;
          height_cm?: number | null;
          weight_kg?: number | null;
          activity_level?: Database['public']['Enums']['activity_level'] | null;
          needs_medical_guidance?: boolean | null;
          body_fat_percent?: number | null;
          pace?: Database['public']['Enums']['goal_pace'] | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'calorie_inputs_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      calorie_targets: {
        Row: {
          user_id: string;
          calories_kcal: number;
          formula: Database['public']['Enums']['calorie_formula'];
          bmr_kcal: number;
          maintenance_kcal: number;
          goal_adjustment_percent: number;
          limited_by: Database['public']['Enums']['calorie_limit'] | null;
          raised_to_minimum: boolean;
          calculated_at: string;
        };
        Insert: {
          user_id: string;
          calories_kcal: number;
          formula: Database['public']['Enums']['calorie_formula'];
          bmr_kcal: number;
          maintenance_kcal: number;
          goal_adjustment_percent: number;
          limited_by?: Database['public']['Enums']['calorie_limit'] | null;
          raised_to_minimum: boolean;
          calculated_at?: string;
        };
        Update: {
          user_id?: string;
          calories_kcal?: number;
          formula?: Database['public']['Enums']['calorie_formula'];
          bmr_kcal?: number;
          maintenance_kcal?: number;
          goal_adjustment_percent?: number;
          limited_by?: Database['public']['Enums']['calorie_limit'] | null;
          raised_to_minimum?: boolean;
          calculated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'calorie_targets_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      routine_events: {
        Row: {
          id: number;
          routine_id: string;
          action: 'created' | 'updated' | 'published' | 'unpublished';
          actor_id: string | null;
          occurred_at: string;
        };
        Insert: {
          id?: never;
          routine_id: string;
          action: 'created' | 'updated' | 'published' | 'unpublished';
          actor_id?: string | null;
          occurred_at?: string;
        };
        Update: {
          id?: never;
          routine_id?: string;
          action?: 'created' | 'updated' | 'published' | 'unpublished';
          actor_id?: string | null;
          occurred_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      has_role: {
        Args: { required_role: Database['public']['Enums']['app_role'] };
        Returns: boolean;
      };
      set_fitness_goals: {
        Args: { goals: Database['public']['Enums']['fitness_goal'][] };
        Returns: Database['public']['Tables']['user_fitness_goals']['Row'][];
      };
      review_coach_application: {
        Args: {
          application_id: string;
          decision: Database['public']['Enums']['coach_application_status'];
          reason?: string | null;
        };
        Returns: Database['public']['Tables']['coach_applications']['Row'];
      };
      list_active_coaches: {
        Args: Record<PropertyKey, never>;
        Returns: {
          user_id: string;
          display_name: string | null;
          headline: string;
          bio: string;
          qualifications: string;
          experience_years: number;
          specialties: Database['public']['Enums']['fitness_goal'][];
          age_groups: Database['public']['Enums']['age_group'][];
          approved_at: string;
        }[];
      };
      start_workout_session: {
        Args: { target_routine_id: string };
        Returns: Database['public']['Tables']['workout_sessions']['Row'];
      };
      record_workout_progress: {
        Args: {
          target_session_id: string;
          exercise_position: number;
          sets_done: number;
        };
        Returns: Database['public']['Tables']['workout_session_exercises']['Row'];
      };
      complete_workout_session: {
        Args: { target_session_id: string };
        Returns: Database['public']['Tables']['workout_sessions']['Row'];
      };
      abandon_workout_session: {
        Args: { target_session_id: string };
        Returns: Database['public']['Tables']['workout_sessions']['Row'];
      };
      get_calorie_target: {
        Args: Record<PropertyKey, never>;
        Returns: Database['public']['Tables']['calorie_targets']['Row'][];
      };
    };
    Enums: {
      app_role: 'member' | 'coach' | 'admin';
      account_status: 'active' | 'suspended';
      fitness_goal:
        | 'weight_loss'
        | 'muscle_building'
        | 'strength'
        | 'endurance'
        | 'general_fitness'
        | 'mobility';
      coach_application_status: 'pending' | 'approved' | 'rejected';
      age_group: 'children' | 'teens' | 'adults' | 'seniors';
      routine_status: 'draft' | 'published';
      training_level: 'beginner' | 'intermediate' | 'advanced';
      workout_session_status: 'in_progress' | 'completed' | 'abandoned';
      food_unit: 'g' | 'ml' | 'piece';
      meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snacks';
      calculation_sex: 'female' | 'male';
      goal_pace: 'gentle' | 'standard' | 'fast';
      calorie_formula: 'mifflin_st_jeor' | 'katch_mcardle';
      calorie_limit:
        'underweight' | 'healthy_weight' | 'older_adult' | 'high_weight';
      activity_level:
        'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
      routine_equipment:
        | 'none'
        | 'dumbbells'
        | 'kettlebell'
        | 'resistance_band'
        | 'barbell'
        | 'pull_up_bar'
        | 'bench'
        | 'mat';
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
