import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as Linking from 'expo-linking';
import { AppSessionState, Countdown, CountdownInput } from './src/types';
import { useTheme } from './src/hooks/useTheme';
import { PairingScreen } from './src/screens/PairingScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { extractInviteCodeFromUrl } from './src/utils/invite';
import { showAlert, showConfirm } from './src/utils/dialog';
import {
  bootstrapSession,
  createCountdown,
  createCoupleSpace,
  deleteCountdown,
  fetchSpaceBundle,
  joinCoupleSpace,
  leaveSpace,
  linkEmailAccount,
  regenerateInviteCode,
  renameSpace,
  sendPasswordResetEmail,
  setAccountPassword,
  signInWithEmail,
  signOutAccount,
  simulatePartnerJoinInDemo,
  subscribeToSpace,
  updateCountdown,
} from './src/services/countdownService';

function TillThenApp() {
  const palette = useTheme();
  const [loading, setLoading] = useState(true);
  const [bootError, setBootError] = useState<string | null>(null);
  const [session, setSession] = useState<AppSessionState | null>(null);
  const [pendingInviteCode, setPendingInviteCode] = useState<string | null>(null);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setBootError(null);
    try {
      const state = await bootstrapSession();
      setSession(state);
    } catch (e) {
      setBootError(
        e instanceof Error
          ? e.message
          : 'Could not reach TillThen right now. Check your connection and retry.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInitial();
  }, [loadInitial]);

  // Listen for incoming magic invite links (tillthen://join/CODE or https://.../?code=CODE)
  useEffect(() => {
    const handleUrl = (url: string | null) => {
      const code = extractInviteCodeFromUrl(url);
      if (code) {
        setPendingInviteCode(code);
      }
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      handleUrl(window.location.href);
    } else {
      void Linking.getInitialURL().then(handleUrl);
    }
    const subscription = Linking.addEventListener('url', ({ url }) => handleUrl(url));
    return () => subscription.remove();
  }, []);

  // If an invite magic link is opened while already inside a space, offer to switch/join
  useEffect(() => {
    if (!pendingInviteCode || !session?.space) return;
    if (pendingInviteCode === session.space.invite_code) {
      setPendingInviteCode(null);
      return;
    }

    const code = pendingInviteCode;
    setPendingInviteCode(null);
    showConfirm({
      title: 'Join invited space?',
      message: `You opened an invite link for code ${code}. Do you want to leave "${session.space.name}" and join it?`,
      confirmLabel: 'Join new space',
      cancelLabel: 'Stay here',
      onConfirm: async () => {
        try {
          const next = await joinCoupleSpace(code, session.displayName || 'Me');
          setSession(next);
        } catch (e) {
          showAlert(
            'Could not join space',
            e instanceof Error ? e.message : 'Please check the invite code.',
          );
        }
      },
    });
  }, [pendingInviteCode, session]);

  const refreshSpace = useCallback(async () => {
    if (!session?.space) return;
    const bundle = await fetchSpaceBundle(session.space.id);
    setSession((prev) =>
      prev
        ? {
            ...prev,
            space: bundle.space ?? prev.space,
            members: bundle.members,
            countdowns: bundle.countdowns,
          }
        : prev,
    );
  }, [session?.space]);

  // Subscribe to real-time updates from Supabase when paired
  useEffect(() => {
    const spaceId = session?.space?.id;
    if (!spaceId || session?.mode !== 'supabase') return;
    return subscribeToSpace(spaceId, () => {
      void refreshSpace();
    });
  }, [session?.space?.id, session?.mode, refreshSpace]);

  const handleCreateSpace = useCallback(async (displayName: string, spaceName?: string) => {
    const next = await createCoupleSpace(displayName, spaceName);
    setSession(next);
  }, []);

  const handleJoinSpace = useCallback(async (inviteCode: string, displayName: string) => {
    const next = await joinCoupleSpace(inviteCode, displayName);
    setSession(next);
  }, []);

  const handleSignInWithEmail = useCallback(async (email: string, password: string) => {
    const next = await signInWithEmail(email, password);
    setSession(next);
  }, []);

  const handleResetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(email);
  }, []);

  const handleLinkEmail = useCallback(async (email: string, password: string) => {
    const result = await linkEmailAccount(email, password);
    setSession((prev) =>
      prev
        ? {
            ...prev,
            userEmail: result.email,
            isAnonymous: result.isAnonymous,
          }
        : prev,
    );
    return result;
  }, []);

  const handleSetPassword = useCallback(async (password: string) => {
    await setAccountPassword(password);
    setSession((prev) => (prev ? { ...prev, isAnonymous: false } : prev));
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOutAccount();
    setSession((prev) =>
      prev
        ? {
            ...prev,
            userId: '',
            userEmail: null,
            isAnonymous: true,
            displayName: '',
            space: null,
            members: [],
            countdowns: [],
          }
        : prev,
    );
  }, []);

  const handleSaveCountdown = useCallback(
    async (input: CountdownInput, editingId?: string) => {
      if (!session?.space) return;
      if (editingId) {
        const countdowns = await updateCountdown(editingId, input);
        setSession((prev) => (prev ? { ...prev, countdowns } : prev));
      } else {
        await createCountdown(session.space.id, session.userId, session.displayName, input);
        await refreshSpace();
      }
    },
    [session, refreshSpace],
  );

  const handleTogglePin = useCallback(async (countdown: Countdown) => {
    const countdowns = await updateCountdown(countdown.id, {
      is_pinned: !countdown.is_pinned,
    });
    setSession((prev) => (prev ? { ...prev, countdowns } : prev));
  }, []);

  const handleDeleteCountdown = useCallback(
    async (countdown: Countdown) => {
      if (!session?.space) return;
      const countdowns = await deleteCountdown(countdown.id, session.space.id);
      setSession((prev) => (prev ? { ...prev, countdowns } : prev));
    },
    [session?.space],
  );

  const handleRenameSpace = useCallback(
    async (name: string) => {
      if (!session?.space) return;
      const updated = await renameSpace(session.space.id, name);
      setSession((prev) => (prev ? { ...prev, space: updated } : prev));
    },
    [session?.space],
  );

  const handleRegenerateCode = useCallback(async () => {
    if (!session?.space) return '';
    const newCode = await regenerateInviteCode(session.space.id);
    setSession((prev) =>
      prev && prev.space
        ? { ...prev, space: { ...prev.space, invite_code: newCode } }
        : prev,
    );
    return newCode;
  }, [session?.space]);

  const handleSimulatePartnerJoin = useCallback(async () => {
    await simulatePartnerJoinInDemo();
    await refreshSpace();
  }, [refreshSpace]);

  const handleLeaveSpace = useCallback(async () => {
    if (!session?.space) return;
    await leaveSpace(session.space.id);
    setSession((prev) =>
      prev
        ? {
            ...prev,
            space: null,
            members: [],
            countdowns: [],
          }
        : prev,
    );
  }, [session?.space]);

  if (loading) {
    return (
      <View style={[styles.loader, { backgroundColor: palette.bg }]}>
        <StatusBar style={palette.isDark ? 'light' : 'dark'} />
        <ActivityIndicator size="large" color={palette.accent} />
      </View>
    );
  }

  if (bootError || !session) {
    return (
      <View style={[styles.loader, styles.errorWrap, { backgroundColor: palette.bg }]}>
        <StatusBar style={palette.isDark ? 'light' : 'dark'} />
        <Text style={[styles.errorTitle, { color: palette.text }]}>Connection issue</Text>
        <Text style={[styles.errorSub, { color: palette.textSecondary }]}>
          {bootError || 'Could not load your countdowns right now.'}
        </Text>
        <Pressable
          onPress={() => void loadInitial()}
          style={[styles.retryBtn, { backgroundColor: palette.accent }]}
        >
          <Text style={styles.retryText}>Try Again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <>
      <StatusBar style={palette.isDark ? 'light' : 'dark'} />
      {session.space ? (
        <HomeScreen
          mode={session.mode}
          space={session.space}
          members={session.members}
          currentUserId={session.userId}
          userEmail={session.userEmail}
          isAnonymous={session.isAnonymous}
          countdowns={session.countdowns}
          palette={palette}
          onRefresh={refreshSpace}
          onSaveCountdown={handleSaveCountdown}
          onTogglePin={handleTogglePin}
          onDeleteCountdown={handleDeleteCountdown}
          onRenameSpace={handleRenameSpace}
          onRegenerateCode={handleRegenerateCode}
          onLinkEmail={handleLinkEmail}
          onSetPassword={handleSetPassword}
          onSignOut={handleSignOut}
          onSimulatePartnerJoin={
            session.mode === 'demo' ? handleSimulatePartnerJoin : undefined
          }
          onLeaveSpace={handleLeaveSpace}
        />
      ) : (
        <PairingScreen
          mode={session.mode}
          palette={palette}
          initialInviteCode={pendingInviteCode}
          onClearInitialCode={() => setPendingInviteCode(null)}
          onCreateSpace={handleCreateSpace}
          onJoinSpace={handleJoinSpace}
          onSignInWithEmail={handleSignInWithEmail}
          onResetPassword={handleResetPassword}
        />
      )}
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <TillThenApp />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorWrap: {
    paddingHorizontal: 32,
    gap: 10,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  errorSub: {
    fontSize: 14.5,
    textAlign: 'center',
    lineHeight: 20,
  },
  retryBtn: {
    marginTop: 8,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 999,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
