import { View, StyleSheet } from 'react-native';
import { cn } from '@cinefolify/core/utils';
import { Box } from '../primitives/Box';

export interface SkeletonProps {
  className?: string;
  style?: any;
  variant?: 'text' | 'circular' | 'rectangular';
  width?: string | number;
  height?: string | number;
  animation?: 'pulse' | 'wave' | 'none';
}

export const Skeleton = ({
  className,
  style,
  variant = 'text',
  width,
  height,
  animation = 'wave',
}: SkeletonProps) => {
  const baseStyles = [styles.skeleton, styles[variant], className, style];
  const animationStyles = animation !== 'none' ? styles[animation] : null;

  return (
    <View
      style={[
        baseStyles,
        animationStyles,
        { width, height },
      ]}
    />
  );
};

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: '#E3E6DA',
    borderRadius: 4,
    overflow: 'hidden',
  },
  text: {
    height: 16,
    borderRadius: 4,
  },
  circular: {
    borderRadius: 9999,
  },
  rectangular: {
    borderRadius: 8,
  },
  pulse: {
    // Pulse animation handled via reanimated or CSS
  },
  wave: {
    // Wave animation would need reanimated
  },
});

// Specialized skeleton components
export const SkeletonText = ({ lines = 1, className, ...props }: { lines?: number; className?: string } & Omit<SkeletonProps, 'variant'>) => (
  <View style={styles.textContainer} className={className}>
    {Array.from({ length: lines }, (_, i) => (
      <Skeleton key={i} variant="text" width={i === lines - 1 ? '60%' : '100%'} {...props} />
    ))}
  </View>
);

export const SkeletonAvatar = ({ size = 'md', className, ...props }: { size?: 'sm' | 'md' | 'lg' | 'xl'; className?: string } & Omit<SkeletonProps, 'variant' | 'width' | 'height'>) => {
  const sizes = { sm: 32, md: 40, lg: 56, xl: 80 };
  return <Skeleton variant="circular" width={sizes[size]} height={sizes[size]} className={className} {...props} />;
};

export const SkeletonCard = ({ className, ...props }: { className?: string } & Omit<SkeletonProps, 'variant'>) => (
  <View style={styles.cardContainer} className={className}>
    <Skeleton variant="rectangular" height={200} {...props} />
    <View style={styles.cardContent}>
      <Skeleton variant="text" width="40%" {...props} />
      <Skeleton variant="text" width="60%" {...props} />
      <Skeleton variant="text" width="80%" {...props} />
    </View>
  </View>
);

export const SkeletonListItem = ({ className, ...props }: { className?: string } & Omit<SkeletonProps, 'variant'>) => (
  <View style={styles.listItemContainer} className={className}>
    <Skeleton variant="rectangular" width={64} height={96} {...props} />
    <View style={styles.listItemContent}>
      <Skeleton variant="text" width="70%" {...props} />
      <Skeleton variant="text" width="40%" {...props} />
    </View>
  </View>
);

const styles = StyleSheet.create({
  textContainer: { gap: 8 },
  cardContainer: { gap: 12 },
  cardContent: { gap: 8, paddingHorizontal: 16, paddingBottom: 16 },
  listItemContainer: { flexDirection: 'row', gap: 12, paddingVertical: 16 },
  listItemContent: { flex: 1, gap: 8, justifyContent: 'center' },
});