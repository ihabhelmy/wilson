import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PosterTile } from '../components/PosterTile';
import type { RootStackParamList } from '../navigation/types';
import { fetchYtsMovies } from '../services/ytsService';
import { colors } from '../theme/colors';
import type { MediaItem } from '../types/media';

const BG = '#14181c';
const H_PAD = 16;
const COL_GAP = 8;

// Trending: current year's most downloaded movies
const CURRENT_YEAR = new Date().getFullYear().toString();
const TRENDING_SORT = 'download_count' as const;

export function MovieScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const gridTileW = (width - H_PAD * 2 - COL_GAP * 2) / 3;

  const [items, setItems] = useState<MediaItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchIdRef = useRef(0);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    fetchIdRef.current++;
    setPage(1);
    try {
      const { results, totalPages: pages } = await fetchYtsMovies(
        1,
        TRENDING_SORT,
        CURRENT_YEAR
      );
      setItems(results);
      setTotalPages(pages);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to refresh');
    } finally {
      setRefreshing(false);
    }
  }, []);

  const loadPage = useCallback(
    async (targetPage: number, isRefresh: boolean = false) => {
      const id = ++fetchIdRef.current;

      if (isRefresh) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }
      setError(null);

      try {
        const { results, totalPages: pages } = await fetchYtsMovies(
          targetPage,
          TRENDING_SORT,
          CURRENT_YEAR
        );
        if (fetchIdRef.current !== id) return;

        if (isRefresh) {
          setItems(results);
        } else {
          setItems((prev) => {
            const seen = new Set(prev.map((p) => p.id));
            const merged = [...prev];
            for (const item of results) {
              if (!seen.has(item.id)) {
                seen.add(item.id);
                merged.push(item);
              }
            }
            return merged;
          });
        }
        setPage(targetPage);
        setTotalPages(pages);
      } catch (e) {
        if (fetchIdRef.current !== id) return;
        setError(e instanceof Error ? e.message : 'Failed to load movies');
      } finally {
        if (fetchIdRef.current === id) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    []
  );

  // Initial load
  useEffect(() => {
    loadPage(1, true);
  }, [loadPage]);

  const hasMore = page < totalPages && totalPages > 0;

  const onEndReached = useCallback(() => {
    if (loadingMore || loading || !hasMore) return;
    loadPage(page + 1, false);
  }, [loadPage, loadingMore, loading, hasMore, page]);

  const openDetail = useCallback(
    (item: MediaItem) => {
      navigation.navigate('Details', { item });
    },
    [navigation]
  );

  const ListHeaderComponent = (
    <View style={styles.headerRow}>
      <View style={styles.logoBlock} accessibilityRole="header">
        <Text style={styles.logoText}>wilson</Text>
      </View>
      <Text style={styles.sectionTitle}>Trending Now</Text>
    </View>
  );

  const ListFooterComponent = useCallback(() => {
    if (!loadingMore) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={colors.accent} />
      </View>
    );
  }, [loadingMore]);

  if (loading && items.length === 0) {
    return (
      <View style={[styles.root, { backgroundColor: BG }]}>
        <View style={[styles.headerRow, { paddingTop: insets.top + 10 }]}>
          <View style={styles.logoBlock} accessibilityRole="header">
            <Text style={styles.logoText}>wilson</Text>
          </View>
          <Text style={styles.sectionTitle}>Trending Now</Text>
        </View>
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.loadingText}>Loading trending movies...</Text>
        </View>
      </View>
    );
  }

  if (error && items.length === 0) {
    return (
      <View style={[styles.root, { backgroundColor: BG }]}>
        <View style={[styles.headerRow, { paddingTop: insets.top + 10 }]}>
          <View style={styles.logoBlock} accessibilityRole="header">
            <Text style={styles.logoText}>wilson</Text>
          </View>
          <Text style={styles.sectionTitle}>Trending Now</Text>
        </View>
        <View style={styles.centerBox}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable style={styles.retryButton} onPress={() => loadPage(1, true)}>
            <Text style={styles.retryText}>Tap to retry</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: BG }]}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        numColumns={3}
        ListHeaderComponent={ListHeaderComponent}
        ListFooterComponent={ListFooterComponent}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.centerBox}>
              <Text style={styles.emptyText}>No trending movies found</Text>
            </View>
          ) : null
        }
        columnWrapperStyle={styles.colWrap}
        contentContainerStyle={[
          styles.listContent,
          { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 24 },
        ]}
        showsVerticalScrollIndicator={false}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.accent}
            colors={[colors.accent]}
            progressBackgroundColor={BG}
          />
        }
        renderItem={({ item }) => (
          <PosterTile item={item} width={gridTileW} onPress={openDetail} />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: H_PAD,
    paddingBottom: 12,
  },
  logoBlock: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  logoText: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  sectionTitle: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  listContent: {
    paddingHorizontal: H_PAD,
  },
  colWrap: {
    columnGap: COL_GAP,
    justifyContent: 'flex-start',
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingTop: 100,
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
  },
  retryButton: {
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: colors.surfaceMuted,
    borderRadius: 8,
  },
  retryText: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '600',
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
