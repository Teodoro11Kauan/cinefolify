import Animated from 'react-native-reanimated';
import { cssInterop } from 'nativewind';

// O NativeWind só aplica `className` em componentes registrados. Os do
// Reanimated não vêm registrados: sem isto, `<Animated.View className=...>`
// perde todo o estilo (o style animado continua funcionando).
cssInterop(Animated.View, { className: 'style' });
cssInterop(Animated.Text, { className: 'style' });
cssInterop(Animated.ScrollView, { className: 'style', contentContainerClassName: 'contentContainerStyle' });
