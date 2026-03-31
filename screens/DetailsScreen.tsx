import { useHeaderHeight } from '@react-navigation/elements';
import { RouteProp, useRoute } from '@react-navigation/native';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MovieDetails } from '../components/MovieDetails';
import type { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';

type DetailsRoute = RouteProp<RootStackParamList, 'Details'>;

export function DetailsScreen() {
  const { params } = useRoute<DetailsRoute>();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { item } = params;
  const uri = item.posterUrl;

  return (
    <View style={styles.root}>
      <Image source={{ uri }} style={styles.backdrop} contentFit="cover" transition={300} />
      <BlurView intensity={55} tint="dark" style={StyleSheet.absoluteFill} />
      <LinearGradient
        colors={['rgba(20,24,28,0.2)', colors.background, colors.background]}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.content, { paddingTop: headerHeight }]}>
        <MovieDetails item={item} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    transform: [{ scale: 1.15 }],
    opacity: 0.55,
  },
  content: {
    flex: 1,
  },
});
