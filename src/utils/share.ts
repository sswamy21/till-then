import { Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';

export async function shareOrCopy(
  message: string,
  title?: string,
): Promise<'shared' | 'copied' | 'cancelled'> {
  if (Platform.OS === 'web') {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text: message });
        return 'shared';
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return 'cancelled';
        }
        // Fall through to clipboard copy if share API is unsupported or denied
      }
    }
    await Clipboard.setStringAsync(message);
    return 'copied';
  }

  try {
    const result = await Share.share({ message, title });
    return result.action === Share.dismissedAction ? 'cancelled' : 'shared';
  } catch {
    return 'cancelled';
  }
}
