import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState, useRef } from 'react';
import { PanResponder, StyleSheet, Text, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import { colors } from '../theme/colors';
import { getRating, setRating } from '../utils/ratings';

type Props = {
  mediaId: string;
};

const TRACK_HEIGHT = 12;
const HANDLE_SIZE = 28;

export function WorthItSlider({ mediaId }: Props) {
  const [value, setValue] = useState<number>(50);
  const [isDragging, setIsDragging] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [trackWidth, setTrackWidth] = useState(0);
  const trackRef = useRef<View>(null);

  // Load saved rating
  useEffect(() => {
    let mounted = true;
    getRating(mediaId).then((rating) => {
      if (mounted && rating !== null) {
        setValue(rating);
      }
      setLoaded(true);
    });
    return () => {
      mounted = false;
    };
  }, [mediaId]);

  // Save on change (debounced)
  useEffect(() => {
    if (!loaded) return;
    const timeout = setTimeout(() => {
      setRating(mediaId, value);
    }, 100);
    return () => clearTimeout(timeout);
  }, [value, mediaId, loaded]);

  const getColorForValue = (val: number): string => {
    if (val < 30) return '#ff6b6b'; // Red
    if (val < 60) return '#ffd93d'; // Yellow
    return colors.accent; // Green
  };

  const handleLayout = (event: LayoutChangeEvent) => {
    setTrackWidth(event.nativeEvent.layout.width);
  };

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (event: GestureResponderEvent) => {
      setIsDragging(true);
      // Set initial value based on touch position
      const touchX = event.nativeEvent.locationX;
      const newValue = Math.max(0, Math.min(100, (touchX / trackWidth) * 100));
      setValue(Math.round(newValue));
    },
    onPanResponderMove: (event: GestureResponderEvent) => {
      const touchX = event.nativeEvent.locationX;
      const newValue = Math.max(0, Math.min(100, (touchX / trackWidth) * 100));
      setValue(Math.round(newValue));
    },
    onPanResponderRelease: () => setIsDragging(false),
  });

  const trackColor = getColorForValue(value);
  const fillWidth = (value / 100) * trackWidth;
  const handlePosition = fillWidth;

  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>Worth it?</Text>
        <Text style={[styles.value, { color: trackColor }]}>{Math.round(value)}%</Text>
      </View>

      <View ref={trackRef} style={styles.trackContainer} onLayout={handleLayout} {...panResponder.panHandlers}>
        {/* Glow effect */}
        {isDragging && trackWidth > 0 && (
          <View
            style={[
              styles.glow,
              {
                left: handlePosition - (HANDLE_SIZE + 8) / 2,
                backgroundColor: trackColor,
                shadowColor: trackColor,
              },
            ]}
          />
        )}

        {/* Background track */}
        <View style={styles.track}>
          {/* Fill gradient */}
          <LinearGradient
            colors={[trackColor + '66', trackColor]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={[styles.fill, { width: fillWidth }]}
          />
        </View>

        {/* Neon handle */}
        {trackWidth > 0 && (
          <View
            style={[
              styles.handle,
              {
                left: handlePosition,
                borderColor: trackColor,
                shadowColor: trackColor,
                opacity: loaded ? 1 : 0,
              },
            ]}
          >
            <View style={[styles.handleInner, { backgroundColor: trackColor }]} />
          </View>
        )}
      </View>

      <View style={styles.scaleLabels}>
        <Text style={styles.scaleText}>Skip</Text>
        <Text style={styles.scaleText}>Must Watch</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 24,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 12,
  },
  label: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  value: {
    fontSize: 20,
    fontWeight: '800',
    textShadowColor: colors.accentGlow,
    textShadowRadius: 12,
    textShadowOffset: { width: 0, height: 0 },
  },
  trackContainer: {
    height: TRACK_HEIGHT + HANDLE_SIZE,
    justifyContent: 'center',
    position: 'relative',
  },
  track: {
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: TRACK_HEIGHT / 2,
  },
  glow: {
    position: 'absolute',
    width: HANDLE_SIZE + 8,
    height: HANDLE_SIZE + 8,
    borderRadius: (HANDLE_SIZE + 8) / 2,
    top: 0,
    opacity: 0.4,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 16,
    elevation: 8,
  },
  handle: {
    position: 'absolute',
    width: HANDLE_SIZE,
    height: HANDLE_SIZE,
    borderRadius: HANDLE_SIZE / 2,
    backgroundColor: colors.surface,
    borderWidth: 3,
    top: (TRACK_HEIGHT - HANDLE_SIZE) / 2,
    marginLeft: -HANDLE_SIZE / 2,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  handleInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  scaleLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  scaleText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '500',
  },
});
