import type { MediaItem } from '../types/media';

// Single data source: yts.ag (bypasses ISP and Cloudflare blocks)
const YTS_API_BASE = 'https://yts.ag/api/v2';

// Request headers - exclude Brotli to prevent React Native decompression issues
const REQUEST_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  'Accept': 'application/json, text/plain, */*',
  'Accept-Language': 'en-US,en;q=0.9',
  'Accept-Encoding': 'gzip, deflate',
  'Connection': 'keep-alive',
  'Referer': 'https://yts.ag/',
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

export type YtsSortOption = 'date_uploaded' | 'date_added' | 'download_count' | 'rating' | 'title' | 'year' | 'peers' | 'seeds';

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

function calculateWorthItScore(rating: number): number {
  return Math.round((rating / 10) * 100);
}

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

function safeJsonParse(text: string): any | null {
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

async function fetchFromYts(endpoint: string, params: URLSearchParams): Promise<any> {
  const url = `${YTS_API_BASE}/${endpoint}?${params.toString()}`;
  
  console.log(`[YTS] Fetching: ${url}`);
  
  const response = await fetch(url, {
    headers: REQUEST_HEADERS,
  });
  
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText}`);
  }
  
  const text = await response.text();
  const data = safeJsonParse(text);
  
  if (data === null) {
    throw new Error('Invalid JSON response');
  }
  
  return data;
}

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
    
    if (quality && quality !== 'all') {
      params.append('quality', quality);
    }
    
    if (genre && genre !== 'all') {
      params.append('genre', genre);
    }
    
    if (minimumRating && minimumRating !== '0') {
      params.append('minimum_rating', minimumRating);
    }
    
    const data = await fetchFromYts('list_movies.json', params);
    
    if (!data || data.status !== 'ok') {
      const msg = data?.status_message || 'Unknown API error';
      throw new Error(`YTS API error: ${msg}`);
    }
    
    const movies = data.data?.movies || [];
    const movieCount = data.data?.movie_count || 0;
    const limit = data.data?.limit || 20;
    
    const totalPages = Math.ceil(movieCount / limit);
    const results = movies.map(mapYtsMovieToMediaItem);
    
    console.log(`[YTS] Found ${results.length} movies, total: ${movieCount}`);
    
    return { results, totalPages };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Unknown error';
    console.error('[YTS] Fetch failed:', errorMsg);
    throw error;
  }
}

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

export async function getYtsMovieDetails(movieId: string): Promise<YtsMovie | null> {
  try {
    const id = movieId.replace('movie-', '');
    const params = new URLSearchParams();
    params.append('movie_id', id);
    params.append('with_images', 'true');
    params.append('with_cast', 'true');
    
    const data = await fetchFromYts('movie_details.json', params);
    
    if (!data || data.status !== 'ok' || !data.data?.movie) {
      return null;
    }
    
    return data.data.movie;
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Unknown error';
    console.error('[YTS] Details fetch failed:', errorMsg);
    return null;
  }
}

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

export function sortTorrentsByQuality(torrents: YtsTorrent[]): YtsTorrent[] {
  const qualityOrder = ['1080p', '720p', '2160p', '3D', '480p'];
  
  return [...torrents].sort((a, b) => {
    const aIndex = qualityOrder.indexOf(a.quality);
    const bIndex = qualityOrder.indexOf(b.quality);
    
    if (aIndex !== -1 && bIndex !== -1) {
      return aIndex - bIndex;
    }
    
    if (aIndex !== -1) return -1;
    if (bIndex !== -1) return 1;
    
    return b.seeds - a.seeds;
  });
}
