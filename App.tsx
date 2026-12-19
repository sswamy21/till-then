import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as Linking from 'expo-linking';
import {
  AppSessionState,
  Countdown,
  CountdownInput,
} from './src/types';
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
  regenerateInviteCode,
  renameSpace,
  simulatePartnerJoinInDemo,
  subscribeToSpace,
  updateCountdown,
} from './src/services/countdownService';

function TillThenApp() {
  const palette = useTheme();
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<AppSessionState | null>(null);
  const [pendingInviteCode, setPendingInviteCode] = useState<string | null>(null);

  const loadInitial = useCallback(async () => {
    try {
      const state = await bootstrapSession();
      setSession(state);
    } catch (e) {
      showAlert(
        'Could not load space',
        e instanceof Error ? e.message : 'Please check your connection and try again.',
      );
      setSession({
        mode: 'demo',
        userId: '',
        displayName: '',
        space: null,
        members: [],
        countdowns: [],
      });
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

  if (loading || !session) {
    return (
      <View style={[styles.loader, { backgroundColor: palette.bg }]}>
        <StatusBar style={palette.isDark ? 'light' : 'dark'} />
        <ActivityIndicator size="large" color={palette.accent} />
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
          countdowns={session.countdowns}
          palette={palette}
          onRefresh={refreshSpace}
          onSaveCountdown={handleSaveCountdown}
          onTogglePin={handleTogglePin}
          onDeleteCountdown={handleDeleteCountdown}
          onRenameSpace={handleRenameSpace}
          onRegenerateCode={handleRegenerateCode}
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
});
