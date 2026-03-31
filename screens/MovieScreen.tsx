import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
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
import { fetchYtsMovies, type YtsSortOption } from '../services/ytsService';
import { colors } from '../theme/colors';
import type { MediaItem } from '../types/media';

const BG = '#14181c';
const H_PAD = 16;
const COL_GAP = 8;

const SORT_OPTIONS: { label: string; value: YtsSortOption }[] = [
  { label: 'Latest', value: 'date_added' },
  { label: 'Most Downloaded', value: 'download_count' },
  { label: 'Highest Rated', value: 'rating' },
];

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
  const [sortBy, setSortBy] = useState<YtsSortOption>('download_count');
  const [sortMenuVisible, setSortMenuVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fetchIdRef = useRef(0);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    fetchIdRef.current++;
    setPage(1);
    try {
      const { results, totalPages: pages } = await fetchYtsMovies(1, sortBy);
      setItems(results);
      setTotalPages(pages);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to refresh');
    } finally {
      setRefreshing(false);
    }
  }, [sortBy]);

  const currentSortLabel = useMemo(
    () => SORT_OPTIONS.find((o) => o.value === sortBy)?.label || 'Most Downloaded',
    [sortBy]
  );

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
        const { results, totalPages: pages } = await fetchYtsMovies(targetPage, sortBy);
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
    [sortBy]
  );

  // Initial load and sort change refresh
  useEffect(() => {
    loadPage(1, true);
  }, [loadPage]);

  const hasMore = useMemo(() => page < totalPages && totalPages > 0, [page, totalPages]);

  const onEndReached = useCallback(() => {
    if (loadingMore || loading || !hasMore) return;
    loadPage(page + 1, false);
  }, [loadPage, loadingMore, loading, hasMore, page]);

  const onSelectSort = useCallback((option: YtsSortOption) => {
    setSortBy(option);
    setSortMenuVisible(false);
  }, []);

  const openDetail = useCallback(
    (item: MediaItem) => {
      navigation.navigate('Details', { item });
    },
    [navigation]
  );

  const ListHeaderComponent = useMemo(
    () => (
      <View style={styles.headerRow}>
        <View style={styles.logoBlock} accessibilityRole="header">
          <Text style={styles.logoText}>wilson</Text>
        </View>
        <Pressable
          style={styles.sortButton}
          onPress={() => setSortMenuVisible(true)}
          accessibilityRole="button"
          accessibilityLabel="Sort options"
        >
          <Text style={styles.sortLabel}>{currentSortLabel}</Text>
          <Ionicons name="chevron-down" size={16} color={colors.accent} />
        </Pressable>
      </View>
    ),
    [currentSortLabel]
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
          <Pressable style={styles.sortButton}>
            <Text style={styles.sortLabel}>{currentSortLabel}</Text>
            <Ionicons name="chevron-down" size={16} color={colors.accent} />
          </Pressable>
        </View>
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.loadingText}>Loading movies...</Text>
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
          <Pressable style={styles.sortButton}>
            <Text style={styles.sortLabel}>{currentSortLabel}</Text>
            <Ionicons name="chevron-down" size={16} color={colors.accent} />
          </Pressable>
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
              <Text style={styles.emptyText}>No movies found</Text>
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

      {/* Sort Menu Modal */}
      <Modal
        visible={sortMenuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSortMenuVisible(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setSortMenuVisible(false)}>
          <View style={[styles.sortMenu, { top: insets.top + 60, right: H_PAD }]}>
            {SORT_OPTIONS.map((option) => (
              <Pressable
                key={option.value}
                style={({ pressed }) => [
                  styles.sortOption,
                  option.value === sortBy && styles.sortOptionActive,
                  pressed && styles.sortOptionPressed,
                ]}
                onPress={() => onSelectSort(option.value)}
              >
                <Text
                  style={[
                    styles.sortOptionText,
                    option.value === sortBy && styles.sortOptionTextActive,
                  ]}
                >
                  {option.label}
                </Text>
                {option.value === sortBy && (
                  <Ionicons name="checkmark" size={18} color={colors.accent} />
                )}
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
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
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: colors.surfaceMuted,
  },
  sortLabel: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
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
  // Sort Menu Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sortMenu: {
    position: 'absolute',
    backgroundColor: colors.surfaceMuted,
    borderRadius: 12,
    paddingVertical: 8,
    minWidth: 180,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  sortOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  sortOptionActive: {
    backgroundColor: 'rgba(0, 224, 84, 0.1)',
  },
  sortOptionPressed: {
    opacity: 0.7,
  },
  sortOptionText: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '500',
  },
  sortOptionTextActive: {
    color: colors.accent,
    fontWeight: '600',
  },
});
