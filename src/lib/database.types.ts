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
          given: Json | null;
          given_on: string | null;
          id: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          bouquet: NonNullable<Json>;
          created_at?: string;
          given?: Json | null;
          given_on?: string | null;
          id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          bouquet?: NonNullable<Json>;
          created_at?: string;
          given?: Json | null;
          given_on?: string | null;
          id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      her_profiles: {
        Row: {
          profile: NonNullable<Json>;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          profile?: NonNullable<Json>;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          profile?: NonNullable<Json>;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      shared_bouquets: {
        Row: {
          bouquet: NonNullable<Json>;
          created_at: string;
          id: string;
          owner: string;
        };
        Insert: {
          bouquet: NonNullable<Json>;
          created_at?: string;
          id?: string;
          owner?: string;
        };
        Update: {
          bouquet?: NonNullable<Json>;
          created_at?: string;
          id?: string;
          owner?: string;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      get_shared_bouquet: {
        Args: { share_id: string };
        Returns: Json;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
