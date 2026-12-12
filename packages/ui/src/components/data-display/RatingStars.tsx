import { forwardRef } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { cn } from '@cinefolify/core/utils';
import { Star } from 'lucide-react-native';
import { Box } from '../primitives/Box';

export interface RatingStarsProps {
  rating: number;
  maxRating?: number;
  size?: 'sm' | 'md' | 'lg';
  interactive?: boolean;
  onChange?: (rating: number) => void;
  showValue?: boolean;
  className?: string;
  testID?: string;
  halfStars?: boolean;
}

const SIZE_CLASSES = {
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-6 h-6',
};

const SIZE_SPACING = {
  sm: 2,
  md: 3,
  lg: 4,
};

export const RatingStars = forwardRef<HTMLDivElement, RatingStarsProps>(
  (
    {
      rating = 0,
      maxRating = 10,
      size = 'md',
      interactive = false,
      onChange,
      showValue = false,
      className,
      testID,
      halfStars = false,
    },
    ref
  ) => {
    const handlePress = (index: number) => {
      if (interactive && onChange) {
        const newRating = halfStars ? index + 0.5 : index + 1;
        onChange(newRating);
      }
    };

    const stars = Array.from({ length: maxRating }, (_, i) => {
      const starValue = i + 1;
      let fillType: 'empty' | 'half' | 'full' = 'empty';

      if (halfStars) {
        if (rating >= starValue) fillType = 'full';
        else if (rating >= starValue - 0.5) fillType = 'half';
      } else {
        if (rating >= starValue) fillType = 'full';
      }

      return (
        <TouchableOpacity
          key={i}
          onPress={() => handlePress(i)}
          disabled={!interactive}
          activeOpacity={interactive ? 0.8 : 1}
          style={styles.starWrapper}
          testID={`${testID}-star-${i}`}
        >
          <Star
            className={cn(
              SIZE_CLASSES[size],
              fillType === 'full' ? 'text-warning fill-current' :
              fillType === 'half' ? 'text-warning/50' :
              'text-fg-subtle'
            )}
          />
        </TouchableOpacity>
      );
    });

    return (
      <View ref={ref as any} style={cn(styles.container, className)} testID={testID}>
        <View style={[styles.starsRow, { gap: SIZE_SPACING[size] }]}>
          {stars}
        </View>
        {showValue && (
          <Box className="text-body-sm font-medium text-fg ml-2" style={styles.value}>
            {rating.toFixed(halfStars ? 1 : 0)}
          </Box>
        )}
      </View>
    );
  }
);

RatingStars.displayName = 'RatingStars';

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center' },
  starsRow: { flexDirection: 'row', alignItems: 'center' },
  starWrapper: { padding: 1 },
  value: { minWidth: 30, textAlign: 'left' },
});