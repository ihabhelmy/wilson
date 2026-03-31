import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  LayoutAnimation,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  UIManager,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PosterTile } from '../components/PosterTile';
import type { RootStackParamList } from '../navigation/types';
import {
  searchYtsMovies,
  type YtsGenreOption,
  type YtsRatingOption,
  type YtsSortOption,
} from '../services/ytsService';
import { colors } from '../theme/colors';
import type { MediaItem } from '../types/media';

const BG = '#14181c';
const SEARCH_BAR_BG = '#2c3440';

const H_PAD = 16;
const COL_GAP = 8;

const GENRE_OPTIONS: { label: string; value: YtsGenreOption }[] = [
  { label: 'All', value: 'all' },
  { label: 'Action', value: 'Action' },
  { label: 'Adventure', value: 'Adventure' },
  { label: 'Animation', value: 'Animation' },
  { label: 'Comedy', value: 'Comedy' },
  { label: 'Crime', value: 'Crime' },
  { label: 'Documentary', value: 'Documentary' },
  { label: 'Drama', value: 'Drama' },
  { label: 'Fantasy', value: 'Fantasy' },
  { label: 'Horror', value: 'Horror' },
  { label: 'Mystery', value: 'Mystery' },
  { label: 'Romance', value: 'Romance' },
  { label: 'Sci-Fi', value: 'Sci-Fi' },
  { label: 'Thriller', value: 'Thriller' },
];

const RATING_OPTIONS: { label: string; value: YtsRatingOption }[] = [
  { label: 'All', value: '0' },
  { label: '9+', value: '9' },
  { label: '8+', value: '8' },
  { label: '7+', value: '7' },
  { label: '6+', value: '6' },
  { label: '5+', value: '5' },
];

const SORT_OPTIONS: { label: string; value: YtsSortOption }[] = [
  { label: 'Latest', value: 'date_added' },
  { label: 'Downloads', value: 'download_count' },
  { label: 'Rating', value: 'rating' },
  { label: 'Title', value: 'title' },
  { label: 'Year', value: 'year' },
];

// Enable Android LayoutAnimation
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export function SearchScreen() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const gridTileW = (width - H_PAD * 2 - COL_GAP * 2) / 3;
  const inputRef = useRef<TextInput>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState<YtsGenreOption>('all');
  const [minimumRating, setMinimumRating] = useState<YtsRatingOption>('0');
  const [sortBy, setSortBy] = useState<YtsSortOption>('download_count');
  const [activeModal, setActiveModal] = useState<'genre' | 'rating' | 'sort' | null>(null);

  const [movies, setMovies] = useState<MediaItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Idle state - single source of truth
  const [isIdle, setIsIdle] = useState(true);

  const fetchIdRef = useRef(0);

  // Check if all filters are at default values
  const areFiltersDefault = useCallback(() => {
    return genre === 'all' && 
           minimumRating === '0' && 
           sortBy === 'download_count';
  }, [genre, minimumRating, sortBy]);

  // Single source of truth for idle state - monitors query and filters
  useEffect(() => {
    const shouldBeIdle = !query.trim() && areFiltersDefault();
    
    if (shouldBeIdle && !isIdle) {
      // Transition to idle with animation
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setIsIdle(true);
      setMovies([]);
      setHasSearched(false);
      setError(null);
    } else if (!shouldBeIdle && isIdle) {
      // Exit idle mode with animation
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setIsIdle(false);
    }
  }, [query, genre, minimumRating, sortBy, isIdle, areFiltersDefault]);

  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  // Core search function
  const performSearch = useCallback(
    async (searchQuery: string, targetPage: number = 1, isNewSearch: boolean = false) => {
      // Don't fetch if query is empty AND filters are all default
      if (!searchQuery.trim() && areFiltersDefault()) {
        return;
      }

      const id = ++fetchIdRef.current;

      if (isNewSearch) {
        setLoading(true);
        setHasSearched(true);
      } else {
        setLoadingMore(true);
      }
      setError(null);

      try {
        const { results, totalPages: pages } = await searchYtsMovies(
          searchQuery,
          targetPage,
          sortBy,
          undefined,
          genre,
          minimumRating
        );
        if (fetchIdRef.current !== id) return;

        if (isNewSearch) {
          setMovies(results);
        } else {
          setMovies((prev) => {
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
        setError(e instanceof Error ? e.message : 'Search failed');
      } finally {
        if (fetchIdRef.current === id) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [sortBy, genre, minimumRating, areFiltersDefault]
  );

  // Debounced search with 500ms delay
  const debouncedSearch = useCallback((text: string) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    
    debounceTimerRef.current = setTimeout(() => {
      performSearch(text, 1, true);
    }, 500);
  }, [performSearch]);

  // Handle text input changes
  const handleTextChange = useCallback((text: string) => {
    setQuery(text);
    debouncedSearch(text);
  }, [debouncedSearch]);

  // Handle filter changes - all trigger auto-search
  const handleGenreChange = useCallback((value: YtsGenreOption) => {
    setGenre(value);
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      performSearch(query, 1, true);
    }, 300);
  }, [query, performSearch]);

  const handleRatingChange = useCallback((value: YtsRatingOption) => {
    setMinimumRating(value);
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      performSearch(query, 1, true);
    }, 300);
  }, [query, performSearch]);

  const handleSortChange = useCallback((value: YtsSortOption) => {
    setSortBy(value);
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      performSearch(query, 1, true);
    }, 300);
  }, [query, performSearch]);

  const hasMore = useMemo(() => page < totalPages && totalPages > 0, [page, totalPages]);

  const onEndReached = useCallback(() => {
    if (loadingMore || loading || !hasMore) return;
    performSearch(query, page + 1, false);
  }, [performSearch, query, page, loadingMore, loading, hasMore]);

  const openDetail = useCallback(
    (item: MediaItem) => {
      inputRef.current?.blur();
      navigation.navigate('Details', { item });
    },
    [navigation]
  );

  const clearSearch = useCallback(() => {
    setQuery('');
    inputRef.current?.focus();
  }, []);

  const clearFilters = useCallback(() => {
    setGenre('all');
    setMinimumRating('0');
    setSortBy('download_count');
    
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      performSearch(query, 1, true);
    }, 300);
  }, [query, performSearch]);

  const renderItem = useCallback(
    ({ item }: { item: MediaItem }) => (
      <PosterTile item={item} width={gridTileW} onPress={openDetail} />
    ),
    [gridTileW, openDetail]
  );

  const currentGenreLabel = GENRE_OPTIONS.find(o => o.value === genre)?.label || 'All';
  const currentRatingLabel = RATING_OPTIONS.find(o => o.value === minimumRating)?.label || 'All';
  const currentSortLabel = SORT_OPTIONS.find(o => o.value === sortBy)?.label || 'Downloads';

  const hasActiveFilters = genre !== 'all' || minimumRating !== '0' || sortBy !== 'download_count';

  const FilterButton = useCallback(({ 
    label, 
    value, 
    isActive,
    onPress 
  }: { 
    label: string; 
    value: string; 
    isActive: boolean;
    onPress: () => void;
  }) => (
    <Pressable 
      onPress={onPress}
      style={[styles.filterButton, isActive && styles.filterButtonActive]}
    >
      <Text style={styles.filterButtonLabel}>{label}</Text>
      <View style={styles.filterButtonValueRow}>
        <Text style={[styles.filterButtonValue, isActive && styles.filterButtonValueActive]} numberOfLines={1}>
          {value}
        </Text>
        <Ionicons 
          name="chevron-down" 
          size={12} 
          color={isActive ? colors.accent : colors.textMuted} 
        />
      </View>
    </Pressable>
  ), []);

  const PickerModal = useCallback(<T extends string>({
    visible,
    title,
    options,
    selectedValue,
    onSelect,
    onClose,
  }: {
    visible: boolean;
    title: string;
    options: { label: string; value: T }[];
    selectedValue: T;
    onSelect: (value: T) => void;
    onClose: () => void;
  }) => (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <View style={[styles.pickerContainer, { marginTop: insets.top + 140 }]}>
          <View style={styles.pickerHeader}>
            <Text style={styles.pickerTitle}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={24} color={colors.textSecondary} />
            </Pressable>
          </View>
          <ScrollView 
            style={styles.pickerScroll}
            showsVerticalScrollIndicator={false}
          >
            {options.map((option) => (
              <Pressable
                key={option.value}
                style={[
                  styles.pickerOption,
                  selectedValue === option.value && styles.pickerOptionActive
                ]}
                onPress={() => {
                  onSelect(option.value);
                  onClose();
                }}
              >
                <Text style={[
                  styles.pickerOptionText,
                  selectedValue === option.value && styles.pickerOptionTextActive
                ]}>
                  {option.label}
                </Text>
                {selectedValue === option.value && (
                  <Ionicons name="checkmark" size={20} color={colors.accent} />
                )}
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </Pressable>
    </Modal>
  ), [insets.top]);

  // Search and Filter UI - shared between idle and active states
  const SearchAndFilterUI = useMemo(() => (
    <View style={styles.searchAndFilterContainer}>
      {/* Search Bar */}
      <View style={styles.searchBar}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput
          ref={inputRef}
          value={query}
          onChangeText={handleTextChange}
          placeholder="Search movies..."
          placeholderTextColor={colors.textMuted}
          style={styles.searchInput}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
        />
        {query.length > 0 && (
          <Pressable onPress={clearSearch} hitSlop={8}>
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </Pressable>
        )}
      </View>

      {/* Filter Row - Genre, Rating, Sort (3 filters, horizontal) */}
      <View style={styles.filterRow}>
        <FilterButton
          label="Genre"
          value={currentGenreLabel}
          isActive={genre !== 'all'}
          onPress={() => setActiveModal('genre')}
        />
        <FilterButton
          label="Rating"
          value={currentRatingLabel}
          isActive={minimumRating !== '0'}
          onPress={() => setActiveModal('rating')}
        />
        <FilterButton
          label="Sort"
          value={currentSortLabel}
          isActive={sortBy !== 'download_count'}
          onPress={() => setActiveModal('sort')}
        />
      </View>

      {/* Clear Filters */}
      {hasActiveFilters && (
        <Pressable onPress={clearFilters} style={styles.clearFiltersButton}>
          <Ionicons name="close-circle" size={14} color={colors.accent} />
          <Text style={styles.clearFiltersText}>Clear All</Text>
        </Pressable>
      )}
    </View>
  ), [
    query,
    genre,
    minimumRating,
    sortBy,
    currentGenreLabel,
    currentRatingLabel,
    currentSortLabel,
    hasActiveFilters,
    handleTextChange,
    clearSearch,
    clearFilters,
    FilterButton,
  ]);

  const ListEmptyComponent = useMemo(() => {
    if (loading) {
      return (
        <View style={[styles.centerBox, { height: height * 0.4 }]}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      );
    }

    if (error) {
      return (
        <View style={[styles.centerBox, { height: height * 0.4 }]}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable style={styles.retryButton} onPress={() => performSearch(query, 1, true)}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      );
    }

    if (hasSearched && movies.length === 0) {
      return (
        <View style={[styles.centerBox, { height: height * 0.4 }]}>
          <Ionicons name="film-outline" size={48} color={colors.textMuted} />
          <Text style={styles.emptyText}>No movies found</Text>
          <Text style={styles.emptySubtext}>Try different search terms or filters</Text>
        </View>
      );
    }

    return null;
  }, [loading, error, hasSearched, movies.length, height, query, performSearch]);

  const ListFooterComponent = useCallback(() => {
    if (!loadingMore) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={colors.accent} />
      </View>
    );
  }, [loadingMore]);

  return (
    <View style={styles.root}>
      {/* Idle State - Centered with LayoutAnimation */}
      {isIdle ? (
        <View style={[styles.idleWrapper, { paddingTop: insets.top }]}>
          {SearchAndFilterUI}
        </View>
      ) : (
        /* Active State - Results at top with proper bottom padding for tabs */
        <FlatList
          data={movies}
          keyExtractor={(item) => item.id}
          numColumns={3}
          ListHeaderComponent={(
            <View style={{ paddingTop: insets.top + 10, paddingBottom: 20 }}>
              {SearchAndFilterUI}
            </View>
          )}
          ListFooterComponent={ListFooterComponent}
          ListEmptyComponent={ListEmptyComponent}
          columnWrapperStyle={styles.colWrap}
          contentContainerStyle={{
            paddingBottom: insets.bottom + 100,
            paddingHorizontal: H_PAD,
          }}
          showsVerticalScrollIndicator={false}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.5}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          renderItem={renderItem}
        />
      )}

      {/* Picker Modals */}
      <PickerModal
        visible={activeModal === 'genre'}
        title="Select Genre"
        options={GENRE_OPTIONS}
        selectedValue={genre}
        onSelect={handleGenreChange}
        onClose={() => setActiveModal(null)}
      />
      <PickerModal
        visible={activeModal === 'rating'}
        title="Minimum Rating"
        options={RATING_OPTIONS}
        selectedValue={minimumRating}
        onSelect={handleRatingChange}
        onClose={() => setActiveModal(null)}
      />
      <PickerModal
        visible={activeModal === 'sort'}
        title="Sort By"
        options={SORT_OPTIONS}
        selectedValue={sortBy}
        onSelect={handleSortChange}
        onClose={() => setActiveModal(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BG,
  },
  idleWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: H_PAD,
  },
  searchAndFilterContainer: {
    width: '100%',
    maxWidth: 400,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: SEARCH_BAR_BG,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    width: '100%',
  },
  searchInput: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '500',
    padding: 0,
  },
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    gap: 8,
  },
  filterButton: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flex: 1,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  filterButtonActive: {
    borderColor: colors.accent,
    backgroundColor: `${colors.accent}10`,
  },
  filterButtonLabel: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  filterButtonValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: 2,
  },
  filterButtonValue: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
    maxWidth: 100,
  },
  filterButtonValueActive: {
    color: colors.accent,
    fontWeight: '700',
  },
  clearFiltersButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 12,
    marginTop: 4,
  },
  clearFiltersText: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-start',
    alignItems: 'center',
  },
  pickerContainer: {
    backgroundColor: BG,
    borderRadius: 16,
    width: '85%',
    maxHeight: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pickerTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  pickerScroll: {
    maxHeight: 320,
  },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pickerOptionActive: {
    backgroundColor: `${colors.accent}10`,
  },
  pickerOptionText: {
    color: colors.textSecondary,
    fontSize: 15,
    fontWeight: '500',
  },
  pickerOptionTextActive: {
    color: colors.accent,
    fontWeight: '700',
  },
  colWrap: {
    columnGap: COL_GAP,
    justifyContent: 'flex-start',
  },
  centerBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 16,
    fontWeight: '600',
    marginTop: 16,
  },
  emptySubtext: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '500',
    marginTop: 6,
    textAlign: 'center',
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
  footerLoader: {
    paddingVertical: 20,
    alignItems: 'center',
  },
});
