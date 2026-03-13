export interface Source {
  id: number
  name: string
  slug: string
  base_url: string
  logo_url: string | null
  is_active: boolean
  last_scraped_at: string | null
  last_scrape_status: string | null
  last_scrape_count: number
}

export interface Car {
  id: number
  source_id: number
  external_id: string
  source_url: string | null
  brand: string | null
  model: string | null
  version: string | null
  year: number | null
  price: number | null
  currency: string
  mileage: number | null
  fuel_type: string | null
  transmission: string | null
  doors: number | null
  color: string | null
  location: string | null
  image_url: string | null
  image_urls: string[]
  title: string | null
  description: string | null
  seller_name: string | null
  seller_type: string | null
  first_seen_at: string
  last_seen_at: string
  is_active: boolean
  fingerprint: string | null
  // Featured / sponsored
  is_featured?: boolean
  is_sponsored?: boolean
  featured_label?: string | null
  // Joined fields
  source_name?: string
  source_slug?: string
  source_logo_url?: string | null
}

export interface PriceHistory {
  id: number
  car_id: number
  price: number
  currency: string
  recorded_at: string
}

export interface SearchResult {
  data: Car[]
  total: number
  page: number
  per_page: number
  total_pages: number
}

export interface BrandCount {
  brand: string
  count: number
}

export interface ModelCount {
  model: string
  count: number
}

export interface PriceComparison {
  source_name: string
  source_slug: string
  count: number
  avg_price: number
  min_price: number
  max_price: number
  median_price: number
  currency: string
}

export interface SearchParams {
  query?: string
  brand?: string
  model?: string
  year_min?: number
  year_max?: number
  price_min?: number
  price_max?: number
  currency?: string
  fuel_type?: string
  transmission?: string
  source_id?: number
  sort_by?: string
  page?: number
}
