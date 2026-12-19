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
import { BackendMode } from '../types';
import { SurfacePalette } from '../theme/palettes';
import { normalizeInviteCode } from '../utils/invite';
import { hapticNotification, hapticSelection, NotificationType } from '../utils/haptics';

interface Props {
  mode: BackendMode;
  palette: SurfacePalette;
  initialInviteCode: string | null;
  onClearInitialCode: () => void;
  onCreateSpace: (displayName: string, spaceName?: string) => Promise<void>;
  onJoinSpace: (inviteCode: string, displayName: string) => Promise<void>;
  onSignInWithEmail: (email: string, password: string) => Promise<void>;
  onResetPassword: (email: string) => Promise<void>;
}

type PairingTab = 'create' | 'join' | 'signin';

export function PairingScreen({
  mode,
  palette,
  initialInviteCode,
  onClearInitialCode,
  onCreateSpace,
  onJoinSpace,
  onSignInWithEmail,
  onResetPassword,
}: Props) {
  const [tab, setTab] = useState<PairingTab>(initialInviteCode ? 'join' : 'create');
  const [name, setName] = useState('');
  const [spaceName, setSpaceName] = useState('');
  const [inviteCode, setInviteCode] = useState(initialInviteCode ?? '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (initialInviteCode) {
      setTab('join');
      setInviteCode(normalizeInviteCode(initialInviteCode));
      setError(null);
      setInfo(null);
      onClearInitialCode();
    }
  }, [initialInviteCode, onClearInitialCode]);

  const switchTab = (next: PairingTab) => {
    setTab(next);
    setError(null);
    setInfo(null);
    hapticSelection();
  };

  const handleSubmit = async () => {
    setError(null);
    setInfo(null);

    if (tab === 'signin') {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        setError('Enter your linked email address.');
        hapticNotification(NotificationType.Warning);
        return;
      }
      if (!password) {
        setError('Enter your password.');
        hapticNotification(NotificationType.Warning);
        return;
      }
      setSubmitting(true);
      try {
        await onSignInWithEmail(cleanEmail, password);
        hapticNotification(NotificationType.Success);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not sign in.');
        hapticNotification(NotificationType.Error);
      } finally {
        setSubmitting(false);
      }
      return;
    }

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

  const handleForgotPassword = async () => {
    setError(null);
    setInfo(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Enter your email above first, then tap Forgot Password.');
      return;
    }
    try {
      await onResetPassword(cleanEmail);
      setInfo('Password reset link sent! Check your inbox.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send reset email.');
    }
  };

  const footerNote =
    tab === 'create'
      ? 'We’ll generate a private 6-character code & invite link to send to your partner.'
      : tab === 'join'
        ? 'Spaces are strictly limited to two people for privacy.'
        : 'Sign in with the email you linked in Our Space to restore your countdowns on any device.';

  const ctaLabel =
    tab === 'create' ? 'Create Our Space' : tab === 'join' ? 'Join Space' : 'Sign In';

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
          {/* Hero graphic */}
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
                onPress={() => switchTab('create')}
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
                  numberOfLines={1}
                >
                  Create
                </Text>
              </Pressable>

              <Pressable
                onPress={() => switchTab('join')}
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
                  numberOfLines={1}
                >
                  Join Code
                </Text>
              </Pressable>

              {mode === 'supabase' ? (
                <Pressable
                  onPress={() => switchTab('signin')}
                  style={[
                    styles.segmentBtn,
                    tab === 'signin' && [styles.segmentActive, { backgroundColor: palette.surface }],
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      { color: tab === 'signin' ? palette.text : palette.textSecondary },
                    ]}
                    numberOfLines={1}
                  >
                    Sign In
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {tab === 'signin' ? (
              <>
                <View style={styles.field}>
                  <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>EMAIL</Text>
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="you@example.com"
                    placeholderTextColor={palette.textTertiary}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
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

                <View style={styles.field}>
                  <View style={styles.labelRow}>
                    <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>
                      PASSWORD
                    </Text>
                    <Pressable onPress={handleForgotPassword} hitSlop={8}>
                      <Text style={[styles.forgotText, { color: palette.accent }]}>
                        Forgot?
                      </Text>
                    </Pressable>
                  </View>
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Your password"
                    placeholderTextColor={palette.textTertiary}
                    secureTextEntry
                    autoCapitalize="none"
                    autoCorrect={false}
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
              </>
            ) : (
              <>
                <View style={styles.field}>
                  <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>
                    YOUR NAME
                  </Text>
                  <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder="e.g., Sathvik"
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
              </>
            )}

            {error ? (
              <View style={[styles.feedbackBox, { backgroundColor: palette.dangerSoft }]}>
                <Ionicons name="alert-circle" size={16} color={palette.danger} />
                <Text style={[styles.feedbackText, { color: palette.danger }]}>{error}</Text>
              </View>
            ) : null}

            {info ? (
              <View style={[styles.feedbackBox, { backgroundColor: palette.successSoft }]}>
                <Ionicons name="checkmark-circle" size={16} color={palette.success} />
                <Text style={[styles.feedbackText, { color: palette.success }]}>{info}</Text>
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
                  <Text style={styles.ctaText}>{ctaLabel}</Text>
                  <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                </>
              )}
            </Pressable>
          </View>

          <Text style={[styles.footerNote, { color: palette.textTertiary }]}>{footerNote}</Text>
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
    paddingHorizontal: 6,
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
    fontSize: 13.5,
    fontWeight: '700',
  },
  field: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginRight: 4,
  },
  fieldLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginLeft: 4,
  },
  forgotText: {
    fontSize: 12.5,
    fontWeight: '700',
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
  feedbackBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
  },
  feedbackText: {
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
