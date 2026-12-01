// Generated from the Supabase project (public schema). Regenerate after changing the database.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      bouquets: {
        Row: {
          bouquet: NonNullable<Json>;
          created_at: string;
          given_on: string | null;
          id: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          bouquet: NonNullable<Json>;
          created_at?: string;
          given_on?: string | null;
          id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          bouquet?: NonNullable<Json>;
          created_at?: string;
          given_on?: string | null;
          id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
