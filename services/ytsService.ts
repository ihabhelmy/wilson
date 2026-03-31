import type { MediaItem } from '../types/media';

// YTS Mirror URLs - fallback chain for ISP resilience
const YTS_MIRRORS = [
  'https://yts.mx',
  'https://yts.rs',
  'https://yts.do',
  'https://yts.ag',
  'https://yts.lt',
  'https://yts.pm',
  'https://yts.torrentbay.to',
];

const DEBUG = process.env.NODE_ENV === 'development';

// Browser-like headers to bypass Cloudflare/bot protection
const BROWSER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  'Accept': 'application/json, text/plain, */*',
  'Accept-Language': 'en-US,en;q=0.9',
  'Accept-Encoding': 'gzip, deflate, br',
  'Connection': 'keep-alive',
  'Sec-Fetch-Dest': 'empty',
  'Sec-Fetch-Mode': 'cors',
  'Sec-Fetch-Site': 'cross-site',
  'Referer': 'https://yts.mx/',
};

// YTS API Response Types
export interface YtsTorrent {
  url: string;
  hash: string;
  quality: string;
  type: string;
  seeds: number;
  peers: number;
  size: string;
  size_bytes: number;
  date_uploaded: string;
  date_uploaded_unix: number;
}

export interface YtsMovie {
  id: number;
  url: string;
  imdb_code: string;
  title: string;
  title_english: string;
  title_long: string;
  slug: string;
  year: number;
  rating: number;
  runtime: number;
  genres: string[];
  summary: string;
  description_full: string;
  synopsis: string;
  yt_trailer_code: string;
  language: string;
  mpa_rating: string;
  background_image: string;
  background_image_original: string;
  small_cover_image: string;
  medium_cover_image: string;
  large_cover_image: string;
  state: string;
  torrents: YtsTorrent[];
  date_uploaded: string;
  date_uploaded_unix: number;
}

export interface YtsResponse {
  status: string;
  status_message: string;
  data: {
    movie_count: number;
    limit: number;
    page_number: number;
    movies: YtsMovie[];
  };
}

export type YtsSortOption = 'date_added' | 'download_count' | 'rating' | 'title' | 'year' | 'peers' | 'seeds';

// Advanced filter options
export type YtsQualityOption = 'all' | '720p' | '1080p' | '2160p' | '3D' | '480p';
export type YtsGenreOption =
  | 'all'
  | 'Action'
  | 'Adventure'
  | 'Animation'
  | 'Biography'
  | 'Comedy'
  | 'Crime'
  | 'Documentary'
  | 'Drama'
  | 'Family'
  | 'Fantasy'
  | 'Film Noir'
  | 'History'
  | 'Horror'
  | 'Music'
  | 'Musical'
  | 'Mystery'
  | 'Romance'
  | 'Sci-Fi'
  | 'Short Film'
  | 'Sport'
  | 'Superhero'
  | 'Thriller'
  | 'War'
  | 'Western';
export type YtsRatingOption = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9';

/**
 * Calculate worth-it score from YTS rating (0-10 scale -> 0-100)
 */
function calculateWorthItScore(rating: number): number {
  return Math.round((rating / 10) * 100);
}

/**
 * Map YTS movie to MediaItem format
 */
function mapYtsMovieToMediaItem(movie: YtsMovie): MediaItem {
  return {
    id: `movie-${movie.id}`,
    title: movie.title,
    year: movie.year.toString(),
    posterUrl: movie.medium_cover_image || movie.small_cover_image || '',
    worthItScore: calculateWorthItScore(movie.rating),
    rating: movie.rating,
    runtime: movie.runtime,
    genres: movie.genres,
    overview: movie.description_full || movie.summary || movie.synopsis || '',
  };
}

/**
 * Safely parse JSON response - returns null if invalid
 */
function safeJsonParse(text: string): any | null {
  // Check if response is HTML (Cloudflare challenge, error page)
  const trimmed = text.trim();
  if (trimmed.startsWith('<') || trimmed.startsWith('<!DOCTYPE')) {
    return null;
  }
  
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * Fetch with mirror fallback - completely bulletproof
 */
async function fetchWithMirrorFallback(
  endpoint: string,
  params: URLSearchParams
): Promise<{ data: any; mirrorUsed: string }> {
  let lastError: Error | null = null;

  for (let i = 0; i < YTS_MIRRORS.length; i++) {
    const baseUrl = YTS_MIRRORS[i];
    const url = `${baseUrl}/api/v2/${endpoint}?${params.toString()}`;

    if (DEBUG) console.log(`[YTS] Trying mirror ${i + 1}/${YTS_MIRRORS.length}: ${baseUrl}`);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      const response = await fetch(url, {
        headers: BROWSER_HEADERS,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // Check for HTTP error status codes (523, 403, 502, etc.)
      if (!response.ok) {
        const status = response.status;
        if (status === 523 || status === 403 || status === 502 || status === 503 || status === 520 || status === 429) {
          if (DEBUG) console.log(`[YTS] Mirror ${baseUrl} returned HTTP ${status}, trying next...`);
          lastError = new Error(`HTTP ${status}`);
          continue; // Try next mirror
        }
        // For other non-ok responses, log and continue to next mirror
        if (DEBUG) console.log(`[YTS] Mirror ${baseUrl} returned HTTP ${status}, trying next...`);
        lastError = new Error(`HTTP ${status}`);
        continue;
      }

      // Read response as text first (don't trust .json())
      const text = await response.text();
      
      // Try to parse as JSON
      const data = safeJsonParse(text);
      
      if (data === null) {
        // Response was HTML or invalid JSON (Cloudflare challenge)
        if (DEBUG) {
          const preview = text.substring(0, 100).replace(/\n/g, ' ');
          console.log(`[YTS] Mirror ${baseUrl} returned HTML/invalid JSON: "${preview}..."`);
        }
        lastError = new Error('Invalid JSON response (likely Cloudflare challenge)');
        continue; // Try next mirror
      }

      // Success! Return the parsed data
      if (DEBUG) console.log(`[YTS] Mirror ${baseUrl} succeeded!`);
      return { data, mirrorUsed: baseUrl };

    } catch (error) {
      // Any error inside the try block (network, timeout, abort, etc.) = try next mirror
      lastError = error instanceof Error ? error : new Error(String(error));
      
      if (DEBUG) {
        const errorMsg = lastError.message || 'Unknown error';
        console.log(`[YTS] Mirror ${baseUrl} failed: ${errorMsg}`);
        console.log(`[YTS] Trying next mirror...`);
      }
      
      // Continue to next mirror regardless of error type
      continue;
    }
  }

  // All mirrors failed
  throw lastError || new Error('All YTS mirrors failed');
}

/**
 * Fetch movies from YTS API with mirror fallback and advanced filters
 */
export async function fetchYtsMovies(
  page: number = 1,
  sortBy: YtsSortOption = 'download_count',
  queryTerm?: string,
  quality?: YtsQualityOption,
  genre?: YtsGenreOption,
  minimumRating?: YtsRatingOption
): Promise<{ results: MediaItem[]; totalPages: number }> {
  try {
    const params = new URLSearchParams();
    params.append('page', page.toString());
    params.append('sort_by', sortBy);
    params.append('order_by', 'desc');
    params.append('limit', '20');
    
    if (queryTerm && queryTerm.trim()) {
      params.append('query_term', queryTerm.trim());
    }
    
    // Advanced filters
    if (quality && quality !== 'all') {
      params.append('quality', quality);
    }
    
    if (genre && genre !== 'all') {
      params.append('genre', genre);
    }
    
    if (minimumRating && minimumRating !== '0') {
      params.append('minimum_rating', minimumRating);
    }
    
    if (DEBUG) {
      const filterLog = [];
      if (quality && quality !== 'all') filterLog.push(`quality:${quality}`);
      if (genre && genre !== 'all') filterLog.push(`genre:${genre}`);
      if (minimumRating && minimumRating !== '0') filterLog.push(`minRating:${minimumRating}`);
      console.log('[YTS] Fetching with filters:', filterLog.length > 0 ? filterLog.join(', ') : 'none');
    }
    
    const { data } = await fetchWithMirrorFallback('list_movies.json', params);
    
    if (!data || data.status !== 'ok') {
      const msg = data?.status_message || 'Unknown API error';
      throw new Error(`YTS API error: ${msg}`);
    }
    
    const movies = data.data?.movies || [];
    const movieCount = data.data?.movie_count || 0;
    const limit = data.data?.limit || 20;
    
    // Calculate total pages
    const totalPages = Math.ceil(movieCount / limit);
    
    const results = movies.map(mapYtsMovieToMediaItem);
    
    if (DEBUG) console.log(`[YTS] Found ${results.length} movies, total: ${movieCount}`);
    
    return { results, totalPages };
  } catch (error) {
    console.error('[YTS] Fetch error (all mirrors exhausted):', error);
    return { results: [], totalPages: 0 };
  }
}

/**
 * Search movies on YTS with advanced filters
 */
export async function searchYtsMovies(
  query: string,
  page: number = 1,
  sortBy: YtsSortOption = 'download_count',
  quality?: YtsQualityOption,
  genre?: YtsGenreOption,
  minimumRating?: YtsRatingOption
): Promise<{ results: MediaItem[]; totalPages: number }> {
  return fetchYtsMovies(page, sortBy, query, quality, genre, minimumRating);
}

/**
 * Fetch movie details with mirror fallback
 */
async function fetchDetailsWithMirrorFallback(movieId: string): Promise<{ data: any; mirrorUsed: string }> {
  let lastError: Error | null = null;
  const id = movieId.replace('movie-', '');

  for (let i = 0; i < YTS_MIRRORS.length; i++) {
    const baseUrl = YTS_MIRRORS[i];
    const url = `${baseUrl}/api/v2/movie_details.json?movie_id=${id}&with_images=true&with_cast=true`;

    if (DEBUG) console.log(`[YTS] Trying mirror ${i + 1}/${YTS_MIRRORS.length} for details: ${baseUrl}`);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      const response = await fetch(url, {
        headers: BROWSER_HEADERS,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // Check for HTTP error status codes
      if (!response.ok) {
        const status = response.status;
        if (status === 523 || status === 403 || status === 502 || status === 503 || status === 520 || status === 429) {
          if (DEBUG) console.log(`[YTS] Mirror ${baseUrl} returned HTTP ${status}, trying next...`);
          lastError = new Error(`HTTP ${status}`);
          continue;
        }
        if (DEBUG) console.log(`[YTS] Mirror ${baseUrl} returned HTTP ${status}, trying next...`);
        lastError = new Error(`HTTP ${status}`);
        continue;
      }

      // Read response as text first
      const text = await response.text();
      
      // Try to parse as JSON
      const data = safeJsonParse(text);
      
      if (data === null) {
        if (DEBUG) {
          const preview = text.substring(0, 100).replace(/\n/g, ' ');
          console.log(`[YTS] Mirror ${baseUrl} returned HTML/invalid JSON: "${preview}..."`);
        }
        lastError = new Error('Invalid JSON response (likely Cloudflare challenge)');
        continue;
      }

      if (DEBUG) console.log(`[YTS] Mirror ${baseUrl} succeeded for details!`);
      return { data, mirrorUsed: baseUrl };

    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      
      if (DEBUG) {
        const errorMsg = lastError.message || 'Unknown error';
        console.log(`[YTS] Mirror ${baseUrl} failed: ${errorMsg}`);
        console.log(`[YTS] Trying next mirror...`);
      }
      
      continue;
    }
  }

  throw lastError || new Error('All YTS mirrors failed');
}

/**
 * Get movie details with torrents (with mirror fallback)
 */
export async function getYtsMovieDetails(movieId: string): Promise<YtsMovie | null> {
  try {
    if (DEBUG) console.log('[YTS] Fetching details with fallback mirrors');
    
    const { data } = await fetchDetailsWithMirrorFallback(movieId);
    
    if (!data || data.status !== 'ok' || !data.data?.movie) {
      return null;
    }
    
    return data.data.movie;
  } catch (error) {
    console.error('[YTS] Details fetch error (all mirrors exhausted):', error);
    return null;
  }
}

/**
 * Construct magnet link from torrent hash and movie title
 */
export function buildMagnetLink(hash: string, title: string): string {
  const encodedTitle = encodeURIComponent(title);
  const trackers = [
    'udp://open.demonii.com:1337/announce',
    'udp://tracker.openbittorrent.com:80',
    'udp://tracker.coppersurfer.tk:6969',
    'udp://glotorrents.pw:6969/announce',
    'udp://tracker.opentrackr.org:1337/announce',
    'udp://tracker.leechers-paradise.org:6969',
    'udp://p4p.arenabg.com:1337',
    'udp://tracker.internetwarriors.net:1337',
  ];
  
  const trackerParams = trackers.map(tr => `&tr=${encodeURIComponent(tr)}`).join('');
  
  return `magnet:?xt=urn:btih:${hash}&dn=${encodedTitle}${trackerParams}`;
}

/**
 * Sort torrents by quality preference (1080p > 720p > others)
 */
export function sortTorrentsByQuality(torrents: YtsTorrent[]): YtsTorrent[] {
  const qualityOrder = ['1080p', '720p', '2160p', '3D', '480p'];
  
  return [...torrents].sort((a, b) => {
    const aIndex = qualityOrder.indexOf(a.quality);
    const bIndex = qualityOrder.indexOf(b.quality);
    
    // If both are in the preferred list, sort by that order
    if (aIndex !== -1 && bIndex !== -1) {
      return aIndex - bIndex;
    }
    
    // If only one is in the list, prefer that one
    if (aIndex !== -1) return -1;
    if (bIndex !== -1) return 1;
    
    // Otherwise sort by seeds
    return b.seeds - a.seeds;
  });
}
