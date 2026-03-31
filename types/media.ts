export type MediaItem = {
  id: string;
  title: string;
  year: string;
  posterUrl: string;
  worthItScore: number;
  /** YTS rating (0-10 scale) */
  rating?: number;
  /** Runtime in minutes */
  runtime?: number;
  /** Genres array */
  genres?: string[];
  /** Full synopsis from YTS */
  overview?: string;
};

export type RootStackParamList = {
  MainTabs: undefined;
  Details: { item: MediaItem };
};
