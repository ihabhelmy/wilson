import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import type { MediaItem } from '../types/media';
import { getRating } from '../utils/ratings';

type Props = {
  item: MediaItem;
  width: number;
  onPress: (item: MediaItem) => void;
};

const SCORE_BAR_HEIGHT = 2;

export function PosterTile({ item, width, onPress }: Props) {
  const [imageError, setImageError] = useState(false);
  const [userRating, setUserRating] = useState<number | null>(null);
  const height = (width * 3) / 2;
  const hasValidPoster = item.posterUrl && !imageError;

  // Load user's saved rating
  useEffect(() => {
    let mounted = true;
    getRating(item.id).then((rating) => {
      if (mounted) setUserRating(rating);
    });
    return () => { mounted = false; };
  }, [item.id]);

  const getScoreColor = (score: number): string => {
    if (score < 30) return '#ff6b6b';
    if (score < 60) return '#ffd93d';
    return colors.accent;
  };

  return (
    <Pressable
      onPress={() => onPress(item)}
      style={({ pressed }) => [styles.press, { width }, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={item.title}
    >
      <View style={[styles.frame, { width, height }]}>
        {hasValidPoster ? (
          <Image
            source={{ uri: item.posterUrl }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={180}
            onError={() => setImageError(true)}
            cachePolicy="memory-disk"
          />
        ) : (
          <View style={[StyleSheet.absoluteFill, styles.placeholder]}>
            <Text style={styles.placeholderText}>{item.title.charAt(0)}</Text>
          </View>
        )}

        {/* User rating bar - only show if user has rated */}
        {userRating !== null && (
          <View style={styles.scoreBarContainer}>
            <View
              style={[
                styles.scoreBar,
                {
                  width: `${userRating}%`,
                  backgroundColor: getScoreColor(userRating),
                },
              ]}
            />
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  press: {
    marginBottom: 10,
  },
  pressed: {
    opacity: 0.92,
    transform: [{ scale: 0.98 }],
  },
  frame: {
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  scoreBarContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: SCORE_BAR_HEIGHT,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  scoreBar: {
    height: '100%',
  },
  placeholder: {
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    color: colors.textMuted,
    fontSize: 32,
    fontWeight: '800',
  },
});
