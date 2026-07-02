/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface DomainPricing {
  transaction_type: 'buy_it_now' | 'make_an_offer' | 'auction' | 'standard_registration';
  current_price_usd: number;
  minimum_offer_usd: number | null;
  current_highest_bid_usd: number | null;
  auction_ends_at: string | null;
  anti_sniping_enabled: boolean;
}

export interface DomainResult {
  domain_name: string;
  type: 'marketplace' | 'registrar';
  status: 'premium_sale' | 'available';
  pricing: DomainPricing;
  badge_label: string;
  is_shortlisted?: boolean;
}

export interface SearchStats {
  total_available: number;
  total_premium: number;
  popularity_score: number;
  trend_direction: 'up' | 'down' | 'neutral';
  daily_change: number;
  weekly_change: number;
}

export interface SearchResponse {
  search_query: string;
  results: DomainResult[];
  stats: SearchStats;
}

export interface ShortlistItem {
  id: string;
  domain_name: string;
  type: 'marketplace' | 'registrar';
  votes: number;
  added_at: string;
}

export type SortOption = 'relevance' | 'price-asc' | 'price-desc' | 'length-asc' | 'length-desc';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: string;
  balance_usd: number;
  avatar: string;
  created_at: string;
  registered_domains: Array<{ domain_name: string; registered_at: string; years: number; total_paid_usd: number }>;
  active_bids: Array<{ domain_name: string; bid_usd: number; placed_at: string }>;
  pending_offers: Array<{ domain_name: string; offer_usd: number; created_at: string }>;
}


