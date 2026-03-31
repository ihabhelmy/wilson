import type { MediaItem } from '../types/media';

export type RootStackParamList = {
  MainTabs: undefined;
  Details: { item: MediaItem };
};

export type MainTabParamList = {
  Home: undefined;
  Search: undefined;
  Downloads: undefined;
};
