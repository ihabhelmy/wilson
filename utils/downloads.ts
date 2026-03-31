import AsyncStorage from '@react-native-async-storage/async-storage';

const DOWNLOADS_KEY = '@movie_downloads';

export type MovieDownload = {
  movieId: string;
  title: string;
  downloadedAt: string;
  localPath?: string;
};

type DownloadsMap = Record<string, MovieDownload>;

function getMovieKey(movieId: string): string {
  return `movie-${movieId}`;
}

export async function isMovieDownloaded(movieId: string): Promise<boolean> {
  try {
    const json = await AsyncStorage.getItem(DOWNLOADS_KEY);
    if (!json) return false;
    const downloads: DownloadsMap = JSON.parse(json);
    const key = getMovieKey(movieId);
    return !!downloads[key];
  } catch {
    return false;
  }
}

export async function markMovieDownloaded(
  movieId: string,
  title: string,
  localPath?: string
): Promise<void> {
  try {
    const json = await AsyncStorage.getItem(DOWNLOADS_KEY);
    const downloads: DownloadsMap = json ? JSON.parse(json) : {};
    const key = getMovieKey(movieId);
    downloads[key] = {
      movieId,
      title,
      downloadedAt: new Date().toISOString(),
      localPath,
    };
    await AsyncStorage.setItem(DOWNLOADS_KEY, JSON.stringify(downloads));
  } catch {
    // Silently fail
  }
}

export async function removeMovieDownload(movieId: string): Promise<void> {
  try {
    const json = await AsyncStorage.getItem(DOWNLOADS_KEY);
    if (!json) return;
    const downloads: DownloadsMap = JSON.parse(json);
    const key = getMovieKey(movieId);
    delete downloads[key];
    await AsyncStorage.setItem(DOWNLOADS_KEY, JSON.stringify(downloads));
  } catch {
    // Silently fail
  }
}

export async function getAllDownloads(): Promise<MovieDownload[]> {
  try {
    const json = await AsyncStorage.getItem(DOWNLOADS_KEY);
    if (!json) return [];
    const downloads: DownloadsMap = JSON.parse(json);
    return Object.values(downloads).sort(
      (a, b) => new Date(b.downloadedAt).getTime() - new Date(a.downloadedAt).getTime()
    );
  } catch {
    return [];
  }
}
