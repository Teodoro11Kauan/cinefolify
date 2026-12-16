import { Platform, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { tmdb } from '@cinefolify/api/tmdb-client';
import { cn } from '@cinefolify/core/utils';
import { Text, useThemeColors } from '@cinefolify/ui';

// Inversão inteligente de cores do iOS não deve inverter pôsteres. Só no iOS:
// no navegador o expo-image repassaria a prop para o <img> e o React reclama.
const IOS_KEEP_COLORS = Platform.OS === 'ios' ? { accessibilityIgnoresInvertColors: true } : {};

type PosterSize = 'xs' | 'sm' | 'md' | 'lg';

// Largura na tela → tamanho pedido ao TMDB (2x para telas densas)
const SIZES: Record<PosterSize, { w: number; tmdb: 'w92' | 'w154' | 'w185' | 'w342' | 'w500' }> = {
  xs: { w: 40, tmdb: 'w92' },
  sm: { w: 64, tmdb: 'w154' },
  md: { w: 104, tmdb: 'w342' },
  lg: { w: 140, tmdb: 'w500' },
};

/**
 * Pôster do TMDB com cache em disco (expo-image), fundo neutro enquanto carrega
 * e um fallback com o nome quando não há imagem.
 */
export function Poster({
  path,
  title,
  size = 'md',
  width,
  className,
  rounded = 'rounded-xl',
}: {
  path: string | null | undefined;
  title?: string;
  size?: PosterSize;
  /** Sobrescreve a largura (a altura segue 3:2) */
  width?: number;
  className?: string;
  rounded?: string;
}) {
  const colors = useThemeColors();
  const spec = SIZES[size];
  const w = width ?? spec.w;
  const h = Math.round(w * 1.5);
  const uri = path ? tmdb.getImageUrl(path, spec.tmdb) : null;
  return (
    <View
      className={cn('overflow-hidden bg-bg-subtle', rounded, className)}
      style={{ width: w, height: h }}
      accessibilityLabel={title ? `Pôster de ${title}` : undefined}
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
          transition={180}
          cachePolicy="memory-disk"
          recyclingKey={uri}
          {...IOS_KEEP_COLORS}
        />
      ) : (
        <View className="flex-1 items-center justify-center gap-1 p-1.5">
          <Ionicons name="film-outline" size={Math.min(28, w / 3)} color={colors['fg-subtle']} />
          {title && w >= 64 ? (
            <Text className="text-center text-caption text-fg-subtle" numberOfLines={3}>
              {title}
            </Text>
          ) : null}
        </View>
      )}
    </View>
  );
}

/** Backdrop em largura total (hero). */
export function Backdrop({ path, className, height = 340 }: { path: string | null | undefined; className?: string; height?: number }) {
  const uri = path ? tmdb.getBackdropUrl(path, 'w1280') : null;
  return (
    <View className={cn('absolute inset-x-0 top-0 bg-[#373F51]', className)} style={{ height }}>
      {uri ? (
        <Image source={{ uri }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={250} cachePolicy="memory-disk" {...IOS_KEEP_COLORS} />
      ) : null}
    </View>
  );
}
