import { useState } from 'react';
import { Image, View, type ImageSourcePropType } from 'react-native';
import { cn } from '@cinefolify/core/utils';
import { Text } from './Text';

const SIZE = { xs: 24, sm: 32, md: 40, lg: 56, xl: 88 } as const;

export interface AvatarProps {
  source?: ImageSourcePropType;
  fallback?: string;
  size?: keyof typeof SIZE;
  className?: string;
}

export function Avatar({ source, fallback = '?', size = 'md', className }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const px = SIZE[size];
  const initials = fallback
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
  return (
    <View
      className={cn('items-center justify-center overflow-hidden rounded-full bg-secondary-light', className)}
      style={{ width: px, height: px }}
    >
      {source && !failed ? (
        <Image source={source} style={{ width: px, height: px }} onError={() => setFailed(true)} accessibilityIgnoresInvertColors />
      ) : (
        <Text className="font-semibold text-secondary-text" style={{ fontSize: px * 0.38 }}>
          {initials || '?'}
        </Text>
      )}
    </View>
  );
}
