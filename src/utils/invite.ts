import { Platform } from 'react-native';
import * as Linking from 'expo-linking';

const SAFE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function normalizeInviteCode(input: string): string {
  return input
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
}

export function formatInviteCodeDisplay(code: string): string {
  const clean = normalizeInviteCode(code);
  if (clean.length <= 3) return clean;
  return `${clean.slice(0, 3)} ${clean.slice(3)}`;
}

export function generateLocalInviteCode(): string {
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    const idx = Math.floor(Math.random() * SAFE_ALPHABET.length);
    code += SAFE_ALPHABET[idx];
  }
  return code;
}

export function buildInviteDeepLink(code: string): string {
  const clean = normalizeInviteCode(code);
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/?code=${clean}`;
  }
  return `tillthen://join/${clean}`;
}

export function buildInviteShareMessage(spaceName: string, code: string): string {
  const clean = normalizeInviteCode(code);
  const link = buildInviteDeepLink(clean);
  return `Join our shared countdown space "${spaceName}" on TillThen!\n\nInvite code: ${clean}\nTap to join: ${link}`;
}

/**
 * Extracts a 6-character invite code from incoming deep links or web URLs such as:
 * - tillthen://join/A7K9MP
 * - tillthen://join?code=A7K9MP
 * - https://tillthen.vercel.app/?code=A7K9MP
 * - https://tillthen.vercel.app/join/A7K9MP
 * - exp://192.168.1.10:8081/--/join/A7K9MP
 */
export function extractInviteCodeFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;

  try {
    const parsed = Linking.parse(url);
    const queryCode = parsed.queryParams?.code;
    if (typeof queryCode === 'string') {
      const normalized = normalizeInviteCode(queryCode);
      if (normalized.length === 6) return normalized;
    }

    const combined = `${parsed.hostname ?? ''}/${parsed.path ?? ''}`.replace(/\/+/g, '/');
    const match = combined.match(/join\/([A-Za-z0-9]{6})/i);
    if (match && match[1]) {
      return normalizeInviteCode(match[1]);
    }
  } catch {
    // Fall back to direct regex extraction below
  }

  const queryMatch = url.match(/[?&]code=([A-Za-z0-9]{6})(?:&|$)/i);
  if (queryMatch && queryMatch[1]) {
    return normalizeInviteCode(queryMatch[1]);
  }

  const fallback = url.match(/join\/([A-Za-z0-9]{6})/i);
  if (fallback && fallback[1]) {
    return normalizeInviteCode(fallback[1]);
  }
  return null;
}
