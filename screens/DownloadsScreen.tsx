import { Ionicons } from '@expo/vector-icons';
import * as Sharing from 'expo-sharing';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { getAllDownloads, type MovieDownload } from '../utils/downloads';
import {
  formatFileSize,
  hasDirectoryAccess,
  requestDirectoryPermissions,
  scanForMovies,
  type ScannedMovie,
} from '../utils/fileScanner';

export function DownloadsScreen() {
  const insets = useSafeAreaInsets();
  const [movies, setMovies] = useState<ScannedMovie[]>([]);
  const [downloadHistory, setDownloadHistory] = useState<Record<string, MovieDownload>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hasPermission, setHasPermission] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDownloadHistory = useCallback(async () => {
    const downloads = await getAllDownloads();
    const historyMap: Record<string, MovieDownload> = {};
    downloads.forEach((d) => {
      historyMap[d.title.toLowerCase()] = d;
    });
    setDownloadHistory(historyMap);
  }, []);

  const loadMovies = useCallback(async () => {
    try {
      const hasAccess = await hasDirectoryAccess();
      setHasPermission(hasAccess);

      if (!hasAccess) {
        setError('Storage access required to scan for movies');
        setLoading(false);
        return;
      }

      const scannedMovies = await scanForMovies();
      setMovies(scannedMovies);
      await loadDownloadHistory();
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to scan for movies');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [loadDownloadHistory]);

  useEffect(() => {
    loadMovies();
  }, [loadMovies]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadMovies();
  }, [loadMovies]);

  const handleRequestPermission = async () => {
    const uri = await requestDirectoryPermissions();
    if (uri) {
      setHasPermission(true);
      loadMovies();
    } else {
      Alert.alert(
        'Permission Required',
        'Storage access is needed to browse downloaded movies. Please select your Downloads or Movies folder.'
      );
    }
  };

  const handlePlayMovie = async (movie: ScannedMovie) => {
    try {
      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) {
        Alert.alert('Error', 'Sharing is not available on this device');
        return;
      }

      await Sharing.shareAsync(movie.fullPath, {
        mimeType: 'video/*',
        dialogTitle: `Play ${movie.folderName}`,
      });
    } catch (e) {
      Alert.alert('Error', 'Failed to open video');
    }
  };

  const getPosterUrl = (folderName: string): string | null => {
    const normalizedName = folderName.toLowerCase();
    const match = Object.entries(downloadHistory).find(([title]) =>
      normalizedName.includes(title) || title.includes(normalizedName)
    );
    if (match) {
      return `https://yts.mx/assets/images/movies/${match[1].title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}/medium-cover.jpg`;
    }
    return null;
  };

  const renderMovieItem = ({ item }: { item: ScannedMovie }) => {
    const posterUrl = getPosterUrl(item.folderName);

    return (
      <Pressable style={styles.movieCard} onPress={() => handlePlayMovie(item)}>
        <View style={styles.posterContainer}>
          {posterUrl ? (
            <Image source={{ uri: posterUrl }} style={styles.poster} />
          ) : (
            <View style={styles.genericIcon}>
              <Ionicons name="film-outline" size={40} color={colors.textMuted} />
            </View>
          )}
          <View style={styles.playOverlay}>
            <Ionicons name="play-circle" size={48} color={colors.accent} />
          </View>
        </View>
        <View style={styles.movieInfo}>
          <Text style={styles.folderName} numberOfLines={2}>
            {item.folderName}
          </Text>
          <Text style={styles.fileInfo}>
            {formatFileSize(item.size)} • {item.fileName.split('.').pop()?.toUpperCase()}
          </Text>
        </View>
      </Pressable>
    );
  };

  if (!hasPermission) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Downloads</Text>
        </View>
        <View style={styles.centerContent}>
          <Ionicons name="folder-open-outline" size={64} color={colors.textMuted} />
          <Text style={styles.title}>Permission Required</Text>
          <Text style={styles.description}>
            Grant access to browse your downloaded movies
          </Text>
          <Pressable style={styles.permissionButton} onPress={handleRequestPermission}>
            <Text style={styles.permissionButtonText}>Grant Access</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (loading && !refreshing) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Downloads</Text>
        </View>
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.loadingText}>Scanning for movies...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Downloads</Text>
        <Text style={styles.movieCount}>{movies.length} movies found</Text>
      </View>

      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <FlatList
        data={movies}
        keyExtractor={(item) => item.fullPath}
        numColumns={2}
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={styles.columnWrapper}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="videocam-off-outline" size={64} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>No Movies Found</Text>
            <Text style={styles.emptyDescription}>
              Download movies via the YTS torrent links to see them here
            </Text>
          </View>
        }
        renderItem={renderMovieItem}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    color: colors.textPrimary,
    fontSize: 20,
    fontWeight: '800',
  },
  movieCount: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '500',
  },
  listContent: {
    padding: 16,
    paddingBottom: 100,
  },
  columnWrapper: {
    justifyContent: 'space-between',
    gap: 16,
  },
  movieCard: {
    flex: 1,
    maxWidth: '48%',
    marginBottom: 16,
  },
  posterContainer: {
    aspectRatio: 2 / 3,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    position: 'relative',
  },
  poster: {
    width: '100%',
    height: '100%',
  },
  genericIcon: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  playOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
    opacity: 0,
  },
  movieInfo: {
    marginTop: 8,
    gap: 4,
  },
  folderName: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  fileInfo: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '500',
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    gap: 16,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '700',
  },
  description: {
    color: colors.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  loadingText: {
    color: colors.textSecondary,
    fontSize: 14,
    marginTop: 16,
  },
  permissionButton: {
    marginTop: 24,
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: colors.accent,
    borderRadius: 8,
  },
  permissionButtonText: {
    color: colors.background,
    fontSize: 16,
    fontWeight: '700',
  },
  errorBanner: {
    backgroundColor: 'rgba(255, 59, 48, 0.1)',
    padding: 12,
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 8,
  },
  errorText: {
    color: '#FF3B30',
    fontSize: 13,
    textAlign: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
    gap: 16,
  },
  emptyTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  emptyDescription: {
    color: colors.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
});
