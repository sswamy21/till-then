import { useColorScheme } from 'react-native';
import { DARK_PALETTE, LIGHT_PALETTE, SurfacePalette } from '../theme/palettes';

export function useTheme(): SurfacePalette {
  const scheme = useColorScheme();
  return scheme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
}
