import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { hapticNotification, hapticSelection, NotificationType } from '../utils/haptics';
import { BackendMode } from '../types';
import { SurfacePalette } from '../theme/palettes';
import { normalizeInviteCode } from '../utils/invite';

interface Props {
  mode: BackendMode;
  palette: SurfacePalette;
  initialInviteCode: string | null;
  onClearInitialCode: () => void;
  onCreateSpace: (displayName: string, spaceName?: string) => Promise<void>;
  onJoinSpace: (inviteCode: string, displayName: string) => Promise<void>;
}

export function PairingScreen({
  mode,
  palette,
  initialInviteCode,
  onClearInitialCode,
  onCreateSpace,
  onJoinSpace,
}: Props) {
  const [tab, setTab] = useState<'create' | 'join'>(initialInviteCode ? 'join' : 'create');
  const [name, setName] = useState('');
  const [spaceName, setSpaceName] = useState('');
  const [inviteCode, setInviteCode] = useState(initialInviteCode ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialInviteCode) {
      setTab('join');
      setInviteCode(normalizeInviteCode(initialInviteCode));
      setError(null);
      onClearInitialCode();
    }
  }, [initialInviteCode, onClearInitialCode]);

  const handleSubmit = async () => {
    const cleanName = name.trim();
    if (!cleanName) {
      setError('Enter your first name so your partner knows it’s you.');
      hapticNotification(NotificationType.Warning);
      return;
    }

    if (tab === 'join' && normalizeInviteCode(inviteCode).length !== 6) {
      setError('Enter the 6-character invite code from your partner.');
      hapticNotification(NotificationType.Warning);
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      if (tab === 'create') {
        await onCreateSpace(cleanName, spaceName.trim() || undefined);
      } else {
        await onJoinSpace(inviteCode, cleanName);
      }
      hapticNotification(NotificationType.Success);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
      hapticNotification(NotificationType.Error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.bg }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Decorative hero graphic */}
          <View style={styles.heroWrap}>
            <View style={styles.overlapCircles}>
              <LinearGradient
                colors={['#EE7D5C', '#C94B63']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.heroCircle, styles.leftCircle]}
              >
                <Text style={styles.heroEmoji}>✈️</Text>
              </LinearGradient>
              <LinearGradient
                colors={['#4BA3C7', '#295F98']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.heroCircle, styles.rightCircle]}
              >
                <Text style={styles.heroEmoji}>❤️</Text>
              </LinearGradient>
            </View>

            <Text style={[styles.brand, { color: palette.text }]}>TillThen</Text>
            <Text style={[styles.tagline, { color: palette.textSecondary }]}>
              Shared countdowns, just the two of you.
            </Text>

            {mode === 'demo' ? (
              <View style={[styles.demoPill, { backgroundColor: palette.accentSoft }]}>
                <Ionicons name="flask-outline" size={13} color={palette.accent} />
                <Text style={[styles.demoPillText, { color: palette.accent }]}>
                  Demo Mode · Local preview
                </Text>
              </View>
            ) : null}
          </View>

          {/* Pairing Card */}
          <View
            style={[
              styles.card,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
                shadowColor: palette.shadow,
              },
            ]}
          >
            {/* Segmented Tab */}
            <View style={[styles.segmentBg, { backgroundColor: palette.surfaceMuted }]}>
              <Pressable
                onPress={() => {
                  setTab('create');
                  setError(null);
                  hapticSelection();
                }}
                style={[
                  styles.segmentBtn,
                  tab === 'create' && [styles.segmentActive, { backgroundColor: palette.surface }],
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    { color: tab === 'create' ? palette.text : palette.textSecondary },
                  ]}
                >
                  Create Space
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setTab('join');
                  setError(null);
                  hapticSelection();
                }}
                style={[
                  styles.segmentBtn,
                  tab === 'join' && [styles.segmentActive, { backgroundColor: palette.surface }],
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    { color: tab === 'join' ? palette.text : palette.textSecondary },
                  ]}
                >
                  Have a Code
                </Text>
              </Pressable>
            </View>

            {/* Name */}
            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>YOUR NAME</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="e.g., Alex"
                placeholderTextColor={palette.textTertiary}
                autoCapitalize="words"
                autoCorrect={false}
                maxLength={32}
                style={[
                  styles.input,
                  {
                    backgroundColor: palette.bg,
                    borderColor: palette.border,
                    color: palette.text,
                  },
                ]}
              />
            </View>

            {tab === 'create' ? (
              <View style={styles.field}>
                <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>
                  SPACE NAME (OPTIONAL)
                </Text>
                <TextInput
                  value={spaceName}
                  onChangeText={setSpaceName}
                  placeholder="e.g., Alex & Maya"
                  placeholderTextColor={palette.textTertiary}
                  maxLength={48}
                  style={[
                    styles.input,
                    {
                      backgroundColor: palette.bg,
                      borderColor: palette.border,
                      color: palette.text,
                    },
                  ]}
                />
              </View>
            ) : (
              <View style={styles.field}>
                <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>
                  INVITE CODE
                </Text>
                <TextInput
                  value={inviteCode}
                  onChangeText={(val) => setInviteCode(normalizeInviteCode(val))}
                  placeholder="A7K9MP"
                  placeholderTextColor={palette.textTertiary}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  maxLength={6}
                  style={[
                    styles.input,
                    styles.codeInput,
                    {
                      backgroundColor: palette.bg,
                      borderColor: palette.border,
                      color: palette.text,
                    },
                  ]}
                />
              </View>
            )}

            {error ? (
              <View style={[styles.errorBox, { backgroundColor: palette.dangerSoft }]}>
                <Ionicons name="alert-circle" size={16} color={palette.danger} />
                <Text style={[styles.errorText, { color: palette.danger }]}>{error}</Text>
              </View>
            ) : null}

            <Pressable
              onPress={handleSubmit}
              disabled={submitting}
              style={({ pressed }) => [
                styles.ctaBtn,
                { backgroundColor: palette.accent, opacity: submitting ? 0.7 : pressed ? 0.92 : 1 },
              ]}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Text style={styles.ctaText}>
                    {tab === 'create' ? 'Create Our Space' : 'Join Space'}
                  </Text>
                  <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                </>
              )}
            </Pressable>
          </View>

          <Text style={[styles.footerNote, { color: palette.textTertiary }]}>
            {tab === 'create'
              ? 'We’ll generate a private 6-character code & magic link to send to your girlfriend.'
              : 'Spaces are strictly limited to two people for privacy.'}
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 28,
    gap: 24,
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
  },
  heroWrap: {
    alignItems: 'center',
    gap: 8,
  },
  overlapCircles: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  heroCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.65)',
  },
  leftCircle: {
    marginRight: -16,
    zIndex: 1,
  },
  rightCircle: {
    marginTop: 14,
  },
  heroEmoji: {
    fontSize: 28,
  },
  brand: {
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -1,
  },
  tagline: {
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'center',
  },
  demoPill: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  demoPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  card: {
    borderRadius: 26,
    borderWidth: 1,
    padding: 20,
    gap: 16,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.08,
    shadowRadius: 22,
    elevation: 4,
  },
  segmentBg: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 14,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 11,
    alignItems: 'center',
  },
  segmentActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  segmentText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  field: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginLeft: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 15,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontWeight: '600',
  },
  codeInput: {
    textAlign: 'center',
    fontSize: 24,
    letterSpacing: 5,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  ctaBtn: {
    marginTop: 4,
    borderRadius: 16,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 16.5,
    fontWeight: '700',
  },
  footerNote: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    paddingHorizontal: 16,
  },
});
