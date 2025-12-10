// Database types for the GMB Rankings Tool

export interface GlobalKeyword {
  id: string;
  keyword: string;
  category: string | null;
  search_volume: number;
  competition: string;
  cpc: number;
  created_at: string;
  updated_at: string;
}

export interface Client {
  id: string;
  business_name: string;
  area: string;
  location: string;
  category: string;
  phone_number: string | null;
  address?: string | null;
  gbp_score: number;
  damage_score: number;
  avg_rank?: number | null;
  created_at: string;
  updated_at: string;
}

export interface ClientKeyword {
  id: string;
  client_id: string;
  keyword_id: string;
  current_rank: number;
  target_rank: number;
  search_volume: number;
  created_at: string;
  global_keywords?: GlobalKeyword;
}

export interface Competitor {
  id: string;
  competitor_name: string;
  area: string;
  category: string | null;
  client_id: string | null;
  created_at: string;
  updated_at: string;
  competitor_keywords?: CompetitorKeyword[];
}

export interface CompetitorKeyword {
  id: string;
  competitor_id: string;
  keyword_id: string;
  rank: number;
  created_at: string;
  global_keywords?: GlobalKeyword;
}

export interface SocialMediaStats {
  id: string;
  client_id: string;
  platform: 'facebook' | 'instagram' | 'tiktok';
  followers: number;
  engagement_rate: number;
  likes: number;
  reach: number;
  impressions: number;
  date: string;
  created_at: string;
}

export interface ClientDetails {
  client: Client;
  keywords: ClientKeyword[];
  competitors: Competitor[];
}
