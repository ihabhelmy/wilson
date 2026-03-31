import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import type { MediaItem } from '../types/media';
import { FeaturedRow } from './FeaturedRow';
import { PosterTile } from './PosterTile';

const H_PAD = 16;
const COL_GAP = 8;

type Props = {
  featuredTitle?: string;
  featured: MediaItem[];
  items: MediaItem[];
  recentlyAired?: MediaItem[];
  loading?: boolean;
  loadingMore?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onEndReached?: () => void;
};

export function BrowseLibrary({
  featuredTitle = 'Trending Now',
  featured,
  items,
  recentlyAired = [],
  loading = false,
  loadingMore = false,
  error = null,
  onRetry,
  onEndReached,
}: Props) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const gridTileW = (width - H_PAD * 2 - COL_GAP * 2) / 3;
  const featuredTileW = width * 0.38;

  const open = useCallback(
    (item: MediaItem) => {
      navigation.navigate('Details', { item });
    },
    [navigation],
  );

  const ListHeaderComponent = () => (
    <View>
      {recentlyAired.length > 0 && (
        <View style={styles.sectionBlock}>
          <FeaturedRow
            title="Recently Aired (2026)"
            items={recentlyAired.slice(0, 10)}
            tileWidth={featuredTileW}
            onSelect={open}
          />
        </View>
      )}
      <View style={styles.headerBlock}>
        <FeaturedRow
          title={featuredTitle}
          items={featured}
          tileWidth={featuredTileW}
          onSelect={open}
        />
      </View>
    </View>
  );

  const ListFooterComponent = () => {
    if (!loadingMore) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={colors.accent} />
      </View>
    );
  };

  if (loading) {
    return (
      <View style={[styles.centerContainer, { paddingTop: insets.top + 100 }]}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={styles.loadingText}>Loading movies...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.centerContainer, { paddingTop: insets.top + 100 }]}>
        <Text style={styles.errorText}>⚠️ {error}</Text>
        {onRetry && (
          <Text style={styles.retryText} onPress={onRetry}>
            Tap to retry
          </Text>
        )}
      </View>
    );
  }

  return (
    <FlatList
      data={items}
      keyExtractor={(i) => i.id}
      numColumns={3}
      ListHeaderComponent={ListHeaderComponent}
      ListFooterComponent={ListFooterComponent}
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No movies found</Text>
        </View>
      }
      onEndReached={onEndReached}
      onEndReachedThreshold={0.5}
      columnWrapperStyle={styles.colWrap}
      contentContainerStyle={[
        styles.listContent,
        { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 },
      ]}
      showsVerticalScrollIndicator={false}
      renderItem={({ item }) => (
        <PosterTile item={item} width={gridTileW} onPress={open} />
      )}
    />
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: H_PAD,
    backgroundColor: colors.background,
  },
  sectionBlock: {
    marginBottom: 20,
  },
  headerBlock: {
    marginBottom: 4,
  },
  colWrap: {
    columnGap: COL_GAP,
    justifyContent: 'flex-start',
  },
  centerContainer: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  loadingText: {
    marginTop: 16,
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '500',
  },
  errorText: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  retryText: {
    marginTop: 12,
    color: colors.accent,
    fontSize: 14,
    fontWeight: '600',
  },
  emptyContainer: {
    paddingTop: 40,
    alignItems: 'center',
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '500',
  },
  footerLoader: {
    paddingVertical: 20,
    alignItems: 'center',
  },
});
