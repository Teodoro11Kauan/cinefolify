
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '17.1'
  }
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "comments": {
                  Row: {
                    "content": string,"content_html": string | null,"created_at": string | null,"id": string,"likes_count": number | null,"parent_id": string | null,"review_id": string | null,"theory_id": string | null,"updated_at": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "content": string,"content_html"?: string | null,"created_at"?: string | null,"id"?: string,"likes_count"?: number | null,"parent_id"?: string | null,"review_id"?: string | null,"theory_id"?: string | null,"updated_at"?: string | null,"user_id": string
                  }
                  Update: {
                    "content"?: string,"content_html"?: string | null,"created_at"?: string | null,"id"?: string,"likes_count"?: number | null,"parent_id"?: string | null,"review_id"?: string | null,"theory_id"?: string | null,"updated_at"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "comments_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "comments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_review_id_fkey"
      columns: ["review_id"]
isOneToOne: false
      referencedRelation: "reviews"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_theory_id_fkey"
      columns: ["theory_id"]
isOneToOne: false
      referencedRelation: "theories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_user_id_profiles_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"follows": {
                  Row: {
                    "created_at": string | null,"follower_id": string,"following_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string | null,"follower_id": string,"following_id": string
                  }
                  Update: {
                    "created_at"?: string | null,"follower_id"?: string,"following_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "follows_follower_id_profiles_fkey"
      columns: ["follower_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "follows_following_id_profiles_fkey"
      columns: ["following_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"likes": {
                  Row: {
                    "comment_id": string | null,"created_at": string | null,"id": string,"review_id": string | null,"theory_id": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "comment_id"?: string | null,"created_at"?: string | null,"id"?: string,"review_id"?: string | null,"theory_id"?: string | null,"user_id": string
                  }
                  Update: {
                    "comment_id"?: string | null,"created_at"?: string | null,"id"?: string,"review_id"?: string | null,"theory_id"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "likes_comment_id_fkey"
      columns: ["comment_id"]
isOneToOne: false
      referencedRelation: "comments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "likes_review_id_fkey"
      columns: ["review_id"]
isOneToOne: false
      referencedRelation: "reviews"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "likes_theory_id_fkey"
      columns: ["theory_id"]
isOneToOne: false
      referencedRelation: "theories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "likes_user_id_profiles_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "actor_id": string,"comment_id": string | null,"created_at": string | null,"follow_id": string | null,"id": string,"read_at": string | null,"review_id": string | null,"theory_id": string | null,"type": Database["public"]['Enums']["notification_type"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id": string,"comment_id"?: string | null,"created_at"?: string | null,"follow_id"?: string | null,"id"?: string,"read_at"?: string | null,"review_id"?: string | null,"theory_id"?: string | null,"type": Database["public"]['Enums']["notification_type"],"user_id": string
                  }
                  Update: {
                    "actor_id"?: string,"comment_id"?: string | null,"created_at"?: string | null,"follow_id"?: string | null,"id"?: string,"read_at"?: string | null,"review_id"?: string | null,"theory_id"?: string | null,"type"?: Database["public"]['Enums']["notification_type"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_actor_id_profiles_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_comment_id_fkey"
      columns: ["comment_id"]
isOneToOne: false
      referencedRelation: "comments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_review_id_fkey"
      columns: ["review_id"]
isOneToOne: false
      referencedRelation: "reviews"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_theory_id_fkey"
      columns: ["theory_id"]
isOneToOne: false
      referencedRelation: "theories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_user_id_profiles_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"bio": string | null,"birth_date": string | null,"cover_url": string | null,"created_at": string | null,"display_name": string | null,"favorite_genres": (number)[],"id": string,"is_private": boolean | null,"location": string | null,"onboarded_at": string | null,"show_stats": boolean | null,"updated_at": string | null,"username": string,"website": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"bio"?: string | null,"birth_date"?: string | null,"cover_url"?: string | null,"created_at"?: string | null,"display_name"?: string | null,"favorite_genres"?: (number)[],"id": string,"is_private"?: boolean | null,"location"?: string | null,"onboarded_at"?: string | null,"show_stats"?: boolean | null,"updated_at"?: string | null,"username": string,"website"?: string | null
                  }
                  Update: {
                    "avatar_url"?: string | null,"bio"?: string | null,"birth_date"?: string | null,"cover_url"?: string | null,"created_at"?: string | null,"display_name"?: string | null,"favorite_genres"?: (number)[],"id"?: string,"is_private"?: boolean | null,"location"?: string | null,"onboarded_at"?: string | null,"show_stats"?: boolean | null,"updated_at"?: string | null,"username"?: string,"website"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"rating_criteria": {
                  Row: {
                    "color": string | null,"created_at": string | null,"description": string | null,"icon": string | null,"id": string,"is_default": boolean | null,"name": string,"sort_order": number | null,"user_id": string | null,"weight": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "color"?: string | null,"created_at"?: string | null,"description"?: string | null,"icon"?: string | null,"id"?: string,"is_default"?: boolean | null,"name": string,"sort_order"?: number | null,"user_id"?: string | null,"weight"?: number | null
                  }
                  Update: {
                    "color"?: string | null,"created_at"?: string | null,"description"?: string | null,"icon"?: string | null,"id"?: string,"is_default"?: boolean | null,"name"?: string,"sort_order"?: number | null,"user_id"?: string | null,"weight"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "rating_criteria_user_id_profiles_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"reviews": {
                  Row: {
                    "comments_count": number | null,"content": string,"content_html": string | null,"created_at": string | null,"edited_at": string | null,"episode_number": number | null,"id": string,"likes_count": number | null,"rating_criteria": Json | null,"rating_overall": number,"season_number": number | null,"spoilers": boolean | null,"title_id": number,"updated_at": string | null,"user_id": string,"visibility": Database["public"]['Enums']["review_visibility"] | null
                  }
                  ComputedFields: never
                  Insert: {
                    "comments_count"?: number | null,"content": string,"content_html"?: string | null,"created_at"?: string | null,"edited_at"?: string | null,"episode_number"?: number | null,"id"?: string,"likes_count"?: number | null,"rating_criteria"?: Json | null,"rating_overall": number,"season_number"?: number | null,"spoilers"?: boolean | null,"title_id": number,"updated_at"?: string | null,"user_id": string,"visibility"?: Database["public"]['Enums']["review_visibility"] | null
                  }
                  Update: {
                    "comments_count"?: number | null,"content"?: string,"content_html"?: string | null,"created_at"?: string | null,"edited_at"?: string | null,"episode_number"?: number | null,"id"?: string,"likes_count"?: number | null,"rating_criteria"?: Json | null,"rating_overall"?: number,"season_number"?: number | null,"spoilers"?: boolean | null,"title_id"?: number,"updated_at"?: string | null,"user_id"?: string,"visibility"?: Database["public"]['Enums']["review_visibility"] | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "reviews_title_id_fkey"
      columns: ["title_id"]
isOneToOne: false
      referencedRelation: "titles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_user_id_profiles_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"theories": {
                  Row: {
                    "canvas_json": Json | null,"comments_count": number,"created_at": string | null,"edited_at": string | null,"episode_number": number | null,"id": string,"likes_count": number,"markdown_content": string | null,"name": string,"season_number": number | null,"title_id": number,"type": Database["public"]['Enums']["theory_type"],"updated_at": string | null,"user_id": string,"visibility": Database["public"]['Enums']["review_visibility"]
                  }
                  ComputedFields: never
                  Insert: {
                    "canvas_json"?: Json | null,"comments_count"?: number,"created_at"?: string | null,"edited_at"?: string | null,"episode_number"?: number | null,"id"?: string,"likes_count"?: number,"markdown_content"?: string | null,"name": string,"season_number"?: number | null,"title_id": number,"type"?: Database["public"]['Enums']["theory_type"],"updated_at"?: string | null,"user_id": string,"visibility"?: Database["public"]['Enums']["review_visibility"]
                  }
                  Update: {
                    "canvas_json"?: Json | null,"comments_count"?: number,"created_at"?: string | null,"edited_at"?: string | null,"episode_number"?: number | null,"id"?: string,"likes_count"?: number,"markdown_content"?: string | null,"name"?: string,"season_number"?: number | null,"title_id"?: number,"type"?: Database["public"]['Enums']["theory_type"],"updated_at"?: string | null,"user_id"?: string,"visibility"?: Database["public"]['Enums']["review_visibility"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "theories_title_id_fkey"
      columns: ["title_id"]
isOneToOne: false
      referencedRelation: "titles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "theories_user_id_profiles_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"titles": {
                  Row: {
                    "backdrop_path": string | null,"episode_run_time": (number)[] | null,"external_ids": Json | null,"first_air_date": string | null,"genres": Json | null,"id": number,"last_air_date": string | null,"networks": Json | null,"number_of_episodes": number | null,"number_of_seasons": number | null,"origin_country": (string)[] | null,"original_title": string | null,"overview": string | null,"popularity": number | null,"poster_path": string | null,"production_countries": Json | null,"release_date": string | null,"runtime": number | null,"seasons": Json | null,"spoken_languages": Json | null,"status": string | null,"title": string,"tmdb_id": number,"type": Database["public"]['Enums']["title_type"],"updated_at": string | null,"vote_average": number | null,"vote_count": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "backdrop_path"?: string | null,"episode_run_time"?: (number)[] | null,"external_ids"?: Json | null,"first_air_date"?: string | null,"genres"?: Json | null,"id"?: number,"last_air_date"?: string | null,"networks"?: Json | null,"number_of_episodes"?: number | null,"number_of_seasons"?: number | null,"origin_country"?: (string)[] | null,"original_title"?: string | null,"overview"?: string | null,"popularity"?: number | null,"poster_path"?: string | null,"production_countries"?: Json | null,"release_date"?: string | null,"runtime"?: number | null,"seasons"?: Json | null,"spoken_languages"?: Json | null,"status"?: string | null,"title": string,"tmdb_id": number,"type": Database["public"]['Enums']["title_type"],"updated_at"?: string | null,"vote_average"?: number | null,"vote_count"?: number | null
                  }
                  Update: {
                    "backdrop_path"?: string | null,"episode_run_time"?: (number)[] | null,"external_ids"?: Json | null,"first_air_date"?: string | null,"genres"?: Json | null,"id"?: number,"last_air_date"?: string | null,"networks"?: Json | null,"number_of_episodes"?: number | null,"number_of_seasons"?: number | null,"origin_country"?: (string)[] | null,"original_title"?: string | null,"overview"?: string | null,"popularity"?: number | null,"poster_path"?: string | null,"production_countries"?: Json | null,"release_date"?: string | null,"runtime"?: number | null,"seasons"?: Json | null,"spoken_languages"?: Json | null,"status"?: string | null,"title"?: string,"tmdb_id"?: number,"type"?: Database["public"]['Enums']["title_type"],"updated_at"?: string | null,"vote_average"?: number | null,"vote_count"?: number | null
                  }
                  Relationships: [
                    
                  ]
                },"tmdb_cache": {
                  Row: {
                    "body": NonNullable<Json>,"created_at": string,"expires_at": string,"key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": NonNullable<Json>,"created_at"?: string,"expires_at": string,"key": string
                  }
                  Update: {
                    "body"?: NonNullable<Json>,"created_at"?: string,"expires_at"?: string,"key"?: string
                  }
                  Relationships: [
                    
                  ]
                },"user_titles": {
                  Row: {
                    "created_at": string | null,"finished_at": string | null,"id": string,"is_private": boolean | null,"notes": string | null,"progress": Json | null,"rating_criteria": Json | null,"rating_overall": number | null,"started_at": string | null,"status": Database["public"]['Enums']["user_title_status"],"title_id": number,"updated_at": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string | null,"finished_at"?: string | null,"id"?: string,"is_private"?: boolean | null,"notes"?: string | null,"progress"?: Json | null,"rating_criteria"?: Json | null,"rating_overall"?: number | null,"started_at"?: string | null,"status"?: Database["public"]['Enums']["user_title_status"],"title_id": number,"updated_at"?: string | null,"user_id": string
                  }
                  Update: {
                    "created_at"?: string | null,"finished_at"?: string | null,"id"?: string,"is_private"?: boolean | null,"notes"?: string | null,"progress"?: Json | null,"rating_criteria"?: Json | null,"rating_overall"?: number | null,"started_at"?: string | null,"status"?: Database["public"]['Enums']["user_title_status"],"title_id"?: number,"updated_at"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_titles_title_id_fkey"
      columns: ["title_id"]
isOneToOne: false
      referencedRelation: "titles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_titles_user_id_profiles_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "delete_my_account":
{ Args: never; Returns: undefined
                           },
            "calculate_weighted_average":
{ Args: { "criteria": Json }; Returns: number
                           },
"get_feed":
{ Args: { "p_before"?: string,"p_limit"?: number,"p_scope"?: string,"p_user_id": string }; Returns: Json[]
                           },
"get_follow_counts":
{ Args: { "user_uuid": string }; Returns: {
              "followers_count": number,"following_count": number
            }[]
                           },
"show_limit":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"show_trgm":
{ Args: { "": string }; Returns: (string)[]
                           },
"upsert_title":
{ Args: { "p_title": Json }; Returns: {
              "backdrop_path": string | null,
"episode_run_time": (number)[] | null,
"external_ids": Json | null,
"first_air_date": string | null,
"genres": Json | null,
"id": number,
"last_air_date": string | null,
"networks": Json | null,
"number_of_episodes": number | null,
"number_of_seasons": number | null,
"origin_country": (string)[] | null,
"original_title": string | null,
"overview": string | null,
"popularity": number | null,
"poster_path": string | null,
"production_countries": Json | null,
"release_date": string | null,
"runtime": number | null,
"seasons": Json | null,
"spoken_languages": Json | null,
"status": string | null,
"title": string,
"tmdb_id": number,
"type": Database["public"]['Enums']["title_type"],
"updated_at": string | null,
"vote_average": number | null,
"vote_count": number | null
            }
                          SetofOptions: {
        from: "*"
        to: "titles"
        isOneToOne: true
        isSetofReturn: false
      } }
          }
          Enums: {
            "notification_type": "like"|"comment"|"follow"|"mention"|"reply","review_visibility": "public"|"followers"|"private","theory_type": "canvas"|"markdown","title_type": "movie"|"tv","user_title_status": "watched"|"watching"|"interested"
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
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "notification_type": ["like", "comment", "follow", "mention", "reply"],"review_visibility": ["public", "followers", "private"],"theory_type": ["canvas", "markdown"],"title_type": ["movie", "tv"],"user_title_status": ["watched", "watching", "interested"]
          }
        }
} as const
