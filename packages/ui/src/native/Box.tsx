import { forwardRef } from 'react';
import { View, type ViewProps } from 'react-native';

export interface BoxProps extends ViewProps {
  className?: string;
}

/** View sem estilo próprio: o layout vem todo do className. */
export const Box = forwardRef<View, BoxProps>((props, ref) => <View ref={ref} {...props} />);
Box.displayName = 'Box';
