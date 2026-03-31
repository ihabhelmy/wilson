import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@worth_it_ratings';

type RatingsMap = Record<string, number>;

export async function getRating(mediaId: string): Promise<number | null> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    if (!json) return null;
    const ratings: RatingsMap = JSON.parse(json);
    return ratings[mediaId] ?? null;
  } catch {
    return null;
  }
}

export async function setRating(mediaId: string, rating: number): Promise<void> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    const ratings: RatingsMap = json ? JSON.parse(json) : {};
    ratings[mediaId] = Math.max(0, Math.min(100, Math.round(rating)));
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(ratings));
  } catch {
    // Silently fail
  }
}

export async function getAllRatings(): Promise<RatingsMap> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    return json ? JSON.parse(json) : {};
  } catch {
    return {};
  }
}

export async function clearAllRatings(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // Silently fail
  }
}
