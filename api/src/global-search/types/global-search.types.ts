/* eslint-disable prettier/prettier */
export interface SearchableEntityConfig {
  model: any;
  searchableFields: string[];
  relationships: string[];
  titleField: string;
  descriptionField: string;
  resource: string;
  action: string | string[];
}

export interface GlobalSearchItem {
  id: string;
  type: string;
  title: string;
  description: string;
  url: string;
  created_at?: string;
  additional_data?: Record<string, any>;
}

export interface GlobalSearchResponse {
  total_results: number;
  results: Record<string, GlobalSearchItem[]>;
  total_per_category: Record<string, number>;
  query: string;
}

export interface EntitySearchResponse {
  data: GlobalSearchItem[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    next_page_url: string | null;
    prev_page_url: string | null;
  };
}

export type EntityType = 'user';
