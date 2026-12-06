// Core types shared across apps

export type TitleType = 'movie' | 'tv';
export type UserTitleStatus = 'watched' | 'watching' | 'interested';
export type ReviewVisibility = 'public' | 'followers' | 'private';
export type TheoryType = 'canvas' | 'markdown';
export type NotificationType = 'like' | 'comment' | 'follow' | 'mention' | 'reply';

export interface TMDBGenre {
  id: number;
  name: string;
}

export interface TMDBImage {
  file_path: string;
  aspect_ratio: number;
  height: number;
  width: number;
  vote_average: number;
}

export interface TMDBProductionCompany {
  id: number;
  name: string;
  logo_path: string | null;
  origin_country: string;
}

export interface TMDBProductionCountry {
  iso_3166_1: string;
  name: string;
}

export interface TMDBSpokenLanguage {
  english_name: string;
  iso_639_1: string;
  name: string;
}

export interface TMDBNetwork {
  id: number;
  name: string;
  logo_path: string | null;
  origin_country: string;
}

export interface TMDBSeason {
  air_date: string | null;
  episode_count: number;
  id: number;
  name: string;
  overview: string;
  poster_path: string | null;
  season_number: number;
  vote_average: number;
}

export interface TMDBEpisode {
  id: number;
  name: string;
  overview: string;
  vote_average: number;
  vote_count: number;
  air_date: string | null;
  episode_number: number;
  episode_type: string;
  production_code: string | null;
  runtime: number | null;
  season_number: number;
  show_id: number;
  still_path: string | null;
}

export interface Title {
  id: number;
  type: TitleType;
  title: string;
  original_title: string;
  overview: string | null;
  poster_path: string | null;
  backdrop_path: string | null;
  genres: TMDBGenre[];
  release_date: string | null;
  first_air_date: string | null;
  last_air_date: string | null;
  vote_average: number;
  vote_count: number;
  popularity: number;
  status: string;
  number_of_seasons: number | null;
  number_of_episodes: number | null;
  episode_run_time: number[];
  networks: TMDBNetwork[];
  production_countries: TMDBProductionCountry[];
  spoken_languages: TMDBSpokenLanguage[];
  origin_country: string[];
  external_ids: Record<string, string | null>;
  seasons: TMDBSeason[];
  updated_at: string;
}

export interface UserProgress {
  season?: number;
  episode?: number;
  watched_episodes?: number[];
  last_watched_at?: string;
}

export interface RatingCriterion {
  name: string;
  value: number; // 0-10
  weight?: number; // default 1.0
  id?: string;
}

export interface UserTitle {
  id: string;
  user_id: string;
  title_id: number;
  status: UserTitleStatus;
  progress: UserProgress;
  rating_overall: number | null;
  rating_criteria: RatingCriterion[];
  started_at: string | null;
  finished_at: string | null;
  is_private: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
  title?: Title;
}

export interface Review {
  id: string;
  user_id: string;
  title_id: number;
  season_number: number | null;
  episode_number: number | null;
  content: string;
  content_html: string | null;
  rating_overall: number;
  rating_criteria: RatingCriterion[];
  spoilers: boolean;
  visibility: ReviewVisibility;
  likes_count: number;
  comments_count: number;
  created_at: string;
  updated_at: string;
  user?: Profile;
  title?: Title;
  user_like?: boolean;
}

export interface Theory {
  id: string;
  user_id: string;
  title_id: number;
  type: TheoryType;
  name: string;
  canvas_json: unknown | null;
  markdown_content: string | null;
  is_private: boolean;
  created_at: string;
  updated_at: string;
  user?: Profile;
  title?: Title;
  user_like?: boolean;
}

export interface Profile {
  id: string;
  username: string;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  cover_url: string | null;
  website: string | null;
  location: string | null;
  birth_date: string | null;
  is_private: boolean;
  show_stats: boolean;
  created_at: string;
  updated_at: string;
  stats?: UserStats;
  is_following?: boolean;
  followers_count?: number;
  following_count?: number;
}

export interface UserStats {
  titles_count: {
    watched: number;
    watching: number;
    interested: number;
  };
  reviews_count: number;
  theories_count: number;
  followers_count: number;
  following_count: number;
}

export interface Follow {
  follower_id: string;
  following_id: string;
  created_at: string;
  follower?: Profile;
  following?: Profile;
}

export interface Like {
  id: string;
  user_id: string;
  review_id: string | null;
  theory_id: string | null;
  comment_id: string | null;
  created_at: string;
}

export interface Comment {
  id: string;
  user_id: string;
  review_id: string | null;
  theory_id: string | null;
  parent_id: string | null;
  content: string;
  content_html: string | null;
  likes_count: number;
  created_at: string;
  updated_at: string;
  user?: Profile;
  replies?: Comment[];
  user_like?: boolean;
}

export interface Notification {
  id: string;
  user_id: string;
  actor_id: string;
  type: NotificationType;
  review_id: string | null;
  theory_id: string | null;
  comment_id: string | null;
  follow_id: string | null;
  read_at: string | null;
  created_at: string;
  actor?: Profile;
  review?: Review;
  theory?: Theory;
  comment?: Comment;
}

export interface RatingCriterionDef {
  id: string;
  user_id: string | null;
  name: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  weight: number;
  is_default: boolean;
  sort_order: number;
  created_at: string;
}

// API Response types
export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    per_page: number;
    total: number;
    total_pages: number;
  };
}

export interface CursorPaginatedResponse<T> {
  data: T[];
  next_cursor: string | null;
  has_more: boolean;
}

// Form types
export interface LoginForm {
  email: string;
  password: string;
}

export interface RegisterForm {
  username: string;
  email: string;
  password: string;
  confirm_password: string;
}

export interface ReviewForm {
  title_id: number;
  season_number?: number | null;
  episode_number?: number | null;
  content: string;
  rating_overall: number;
  rating_criteria: RatingCriterion[];
  spoilers: boolean;
  visibility: ReviewVisibility;
}

export interface TheoryForm {
  title_id: number;
  type: TheoryType;
  name: string;
  canvas_json?: unknown;
  markdown_content?: string;
  is_private: boolean;
}

export interface UserTitleForm {
  title_id: number;
  status: UserTitleStatus;
  progress?: UserProgress;
  rating_overall?: number | null;
  rating_criteria?: RatingCriterion[];
  started_at?: string | null;
  finished_at?: string | null;
  is_private?: boolean;
  notes?: string;
}