import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { buildMagnetLink, getYtsMovieDetails, sortTorrentsByQuality, type YtsMovie, type YtsTorrent } from '../services/ytsService';
import { colors } from '../theme/colors';
import type { MediaItem } from '../types/media';

type Props = {
  item: MediaItem;
};

export function MovieDetails({ item }: Props) {
  const insets = useSafeAreaInsets();
  const { title, year, posterUrl, rating, runtime, genres, overview } = item;
  
  const [movieDetails, setMovieDetails] = useState<YtsMovie | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);

  // Fetch full movie details with torrents
  useEffect(() => {
    const loadDetails = async () => {
      setLoadingDetails(true);
      const details = await getYtsMovieDetails(item.id);
      if (details) {
        setMovieDetails(details);
      }
      setLoadingDetails(false);
    };
    
    loadDetails();
  }, [item.id]);

  const handleDownloadTorrents = useCallback(() => {
    if (!movieDetails || !movieDetails.torrents || movieDetails.torrents.length === 0) {
      Alert.alert('No Torrents', 'No torrents available for this movie.');
      return;
    }
    setModalVisible(true);
  }, [movieDetails]);

  const handleGetMagnet = useCallback(async (torrent: YtsTorrent) => {
    if (!movieDetails) return;
    
    const magnetLink = buildMagnetLink(torrent.hash, movieDetails.title);
    
    try {
      const supported = await Linking.canOpenURL(magnetLink);
      
      if (supported) {
        await Linking.openURL(magnetLink);
        Alert.alert('Success', `Opening "${movieDetails.title}" (${torrent.quality}) in your torrent app`);
      } else {
        Alert.alert(
          'No Torrent App',
          'Please install a torrent client like Flud or 1DM to handle magnet links.',
          [{ text: 'OK', style: 'default' }]
        );
      }
    } catch (error) {
      console.error('[Torrent] Error opening magnet:', error);
      Alert.alert('Error', 'Failed to open magnet link');
    }
  }, [movieDetails]);

  const closeModal = useCallback(() => {
    setModalVisible(false);
  }, []);

  const renderTorrentRow = useCallback(({ item: torrent }: { item: YtsTorrent }) => (
    <View style={styles.torrentRow}>
      <View style={styles.torrentInfo}>
        <View style={styles.qualityBadge}>
          <Text style={styles.qualityText}>{torrent.quality}</Text>
        </View>
        <Text style={styles.torrentType}>{torrent.type.toUpperCase()}</Text>
        <Text style={styles.torrentMeta}>{torrent.size} • {torrent.seeds} seeds / {torrent.peers} peers</Text>
      </View>
      <Pressable onPress={() => handleGetMagnet(torrent)} style={styles.magnetButton}>
        <Ionicons name="magnet" size={20} color={colors.accent} />
        <Text style={styles.magnetText}>Get</Text>
      </Pressable>
    </View>
  ), [handleGetMagnet]);

  // Get sorted torrents
  const sortedTorrents = movieDetails?.torrents 
    ? sortTorrentsByQuality(movieDetails.torrents) 
    : [];

  return (
    <>
      <ScrollView
        style={styles.container}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 24 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Movie Poster */}
        <View style={styles.heroWrap}>
          <View style={styles.heroCard}>
            <Image
              source={{ uri: posterUrl }}
              style={styles.heroImage}
              contentFit="cover"
              transition={280}
            />
          </View>
        </View>

        {/* Title */}
        <Text style={styles.title}>{title}</Text>

        {/* Meta: Year, Rating, Runtime */}
        <View style={styles.metaRowContainer}>
          <Text style={styles.meta}>{year}</Text>
          {rating !== undefined && (
            <View style={styles.ratingContainer}>
              <Ionicons name="star" size={14} color="#ffd700" />
              <Text style={styles.ratingText}>{rating.toFixed(1)}</Text>
            </View>
          )}
          {runtime !== undefined && runtime > 0 && (
            <Text style={styles.meta}>{runtime} min</Text>
          )}
        </View>

        {/* Genres */}
        {genres && genres.length > 0 && (
          <View style={styles.genresContainer}>
            {genres.map((genre, index) => (
              <View key={index} style={styles.genreBadge}>
                <Text style={styles.genreText}>{genre}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Synopsis */}
        {overview ? (
          <View style={styles.synopsisSection}>
            <Text style={styles.sectionTitle}>Synopsis</Text>
            <Text style={styles.description}>{overview}</Text>
          </View>
        ) : null}

        {/* Download Button */}
        <Pressable 
          style={styles.downloadButton}
          onPress={handleDownloadTorrents}
          disabled={loadingDetails || !movieDetails?.torrents?.length}
        >
          {loadingDetails ? (
            <ActivityIndicator size="small" color={colors.background} />
          ) : (
            <>
              <Ionicons name="download" size={20} color={colors.background} />
              <Text style={styles.downloadButtonText}>Download Torrents</Text>
            </>
          )}
        </Pressable>

        {!loadingDetails && !movieDetails?.torrents?.length && (
          <Text style={styles.noTorrentsText}>No torrents available for this movie</Text>
        )}
      </ScrollView>

      {/* Torrent Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{title}</Text>
                <Text style={styles.modalSubtitle}>
                  {sortedTorrents.length} torrent{sortedTorrents.length !== 1 ? 's' : ''} available
                </Text>
              </View>
              <Pressable onPress={closeModal} style={styles.closeButton}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </Pressable>
            </View>

            {sortedTorrents.length > 0 && (
              <FlatList
                data={sortedTorrents}
                keyExtractor={(torrent) => torrent.hash}
                renderItem={renderTorrentRow}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.torrentList}
              />
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#14181c',
  },
  content: {
    paddingHorizontal: 22,
    paddingTop: 16,
  },
  heroWrap: {
    alignItems: 'center',
    marginBottom: 20,
  },
  heroCard: {
    width: '72%',
    maxWidth: 280,
    aspectRatio: 2 / 3,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.55,
    shadowRadius: 24,
    elevation: 18,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  title: {
    color: colors.textPrimary,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 0.2,
    lineHeight: 34,
  },
  metaRowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
    flexWrap: 'wrap',
  },
  meta: {
    color: colors.textSecondary,
    fontSize: 15,
    fontWeight: '600',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 215, 0, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  ratingText: {
    color: '#ffd700',
    fontSize: 13,
    fontWeight: '700',
  },
  genresContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  genreBadge: {
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
  },
  genreText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  synopsisSection: {
    marginTop: 24,
  },
  sectionTitle: {
    color: colors.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  description: {
    color: colors.textSecondary,
    fontSize: 15,
    fontWeight: '400',
    lineHeight: 22,
  },
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.accent,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginTop: 28,
  },
  downloadButtonText: {
    color: colors.background,
    fontSize: 16,
    fontWeight: '700',
  },
  noTorrentsText: {
    color: colors.textMuted,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 16,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  modalTitle: {
    color: colors.textPrimary,
    fontSize: 20,
    fontWeight: '700',
    maxWidth: '80%',
  },
  modalSubtitle: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '500',
    marginTop: 4,
  },
  closeButton: {
    padding: 8,
    backgroundColor: colors.surface,
    borderRadius: 20,
  },
  torrentList: {
    gap: 10,
  },
  torrentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: colors.surface,
    borderRadius: 12,
  },
  torrentInfo: {
    flex: 1,
    marginRight: 12,
  },
  qualityBadge: {
    backgroundColor: colors.accent,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginBottom: 4,
  },
  qualityText: {
    color: colors.background,
    fontSize: 12,
    fontWeight: '800',
  },
  torrentType: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 2,
  },
  torrentMeta: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '500',
  },
  magnetButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.surfaceMuted,
    borderRadius: 10,
    minWidth: 60,
  },
  magnetText: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
});
