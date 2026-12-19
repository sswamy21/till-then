import 'react-native-url-polyfill/auto';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const rawUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const rawPublicKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
  '';

const looksLikePlaceholder =
  rawUrl.includes('your-project-ref') ||
  rawPublicKey.includes('your-publishable-key') ||
  rawPublicKey.includes('your-anon-public-key');

export const isSupabaseConfigured =
  rawUrl.startsWith('https://') && rawPublicKey.length > 20 && !looksLikePlaceholder;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawPublicKey, {
      auth: {
        // Use native browser localStorage on web (reliable on iOS Home Screen PWAs)
        // and AsyncStorage on native iOS/Android.
        storage: Platform.OS === 'web' ? undefined : AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: Platform.OS === 'web',
      },
    })
  : null;
