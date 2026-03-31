import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';

type Props = {
  score: number;
};

export function WorthItMeter({ score }: Props) {
  const clamped = Math.max(0, Math.min(100, score));
  const widthPct = `${clamped}%` as const;

  return (
    <View style={styles.wrap}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>Worth it?</Text>
        <Text style={styles.value}>{Math.round(clamped)}%</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fillShadow, { width: widthPct }]} />
        <LinearGradient
          colors={[colors.accentMuted, colors.accent, '#5cff9a']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={[styles.fill, { width: widthPct }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 8,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 10,
  },
  label: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  value: {
    color: colors.accent,
    fontSize: 20,
    fontWeight: '800',
    textShadowColor: colors.accentGlow,
    textShadowRadius: 12,
    textShadowOffset: { width: 0, height: 0 },
  },
  track: {
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.surface,
    overflow: 'visible',
    position: 'relative',
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: 5,
  },
  fillShadow: {
    position: 'absolute',
    left: 0,
    top: -2,
    bottom: -2,
    borderRadius: 8,
    backgroundColor: colors.accent,
    opacity: 0.45,
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 14,
    elevation: 8,
  },
});
