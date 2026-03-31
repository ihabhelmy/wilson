import { Image } from 'expo-image';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import type { MediaItem } from '../types/media';
import { ComingSoonPlaceholder } from './ComingSoonPlaceholder';

type Props = {
  title: string;
  items: MediaItem[];
  tileWidth: number;
  onSelect: (item: MediaItem) => void;
};

export function FeaturedRow({ title, items, tileWidth, onSelect }: Props) {
  const tileHeight = (tileWidth * 3) / 2;
  const snap = tileWidth + 12;

  if (items.length === 0) return null;

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>{title}</Text>
      <FlatList
        horizontal
        data={items}
        keyExtractor={(i) => `feat-${i.id}`}
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={snap}
        snapToAlignment="start"
        ItemSeparatorComponent={() => <View style={{ width: 12 }} />}
        contentContainerStyle={styles.rowContent}
        renderItem={({ item }) => (
          <FeaturedTile
            item={item}
            tileWidth={tileWidth}
            tileHeight={tileHeight}
            onSelect={onSelect}
          />
        )}
      />
    </View>
  );
}

type FeaturedTileProps = {
  item: MediaItem;
  tileWidth: number;
  tileHeight: number;
  onSelect: (item: MediaItem) => void;
};

function FeaturedTile({ item, tileWidth, tileHeight, onSelect }: FeaturedTileProps) {
  const [imageError, setImageError] = useState(false);
  const hasValidPoster = item.posterUrl && !imageError;

  return (
    <Pressable
      onPress={() => onSelect(item)}
      style={({ pressed }) => [pressed && styles.tilePressed]}
      accessibilityRole="button"
      accessibilityLabel={item.title}
    >
      <View style={[styles.tile, { width: tileWidth, height: tileHeight }]}>
        {hasValidPoster ? (
          <Image
            source={{ uri: item.posterUrl }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={200}
            onError={() => setImageError(true)}
            cachePolicy="memory-disk"
          />
        ) : (
          <ComingSoonPlaceholder width={tileWidth} height={tileHeight} />
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: 20,
  },
  heading: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 12,
    marginLeft: 2,
  },
  rowContent: {
    paddingRight: 16,
  },
  tile: {
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  tilePressed: {
    opacity: 0.92,
    transform: [{ scale: 0.98 }],
  },
});
