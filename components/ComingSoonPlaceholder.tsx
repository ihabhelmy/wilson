import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';

type Props = {
  width: number;
  height: number;
};

export function ComingSoonPlaceholder({ width, height }: Props) {
  return (
    <View style={[styles.container, { width, height }]}>
      <Text style={styles.text}>?</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  text: {
    color: colors.textMuted,
    fontSize: 32,
    fontWeight: '700',
  },
});
