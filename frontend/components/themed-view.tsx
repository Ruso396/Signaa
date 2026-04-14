import { View, type ViewProps, StyleSheet } from 'react-native';

import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export type ThemedViewProps = ViewProps;

export function ThemedView({ style, ...rest }: ThemedViewProps) {
  const colorScheme = useColorScheme() ?? 'light';
  const backgroundColor =
    colorScheme === 'light' ? Colors.light.background : Colors.dark.background;

  return <View style={[{ backgroundColor }, style]} {...rest} />;
}
