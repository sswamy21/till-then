import React, { useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { hapticImpact, hapticSelection, ImpactStyle } from '../utils/haptics';
import {
  BackendMode,
  Countdown,
  CountdownInput,
  CoupleSpace,
  SpaceMember,
} from '../types';
import { SurfacePalette } from '../theme/palettes';
import { LinkEmailResult } from '../services/countdownService';
import { useNow } from '../hooks/useNow';
import { getCountdownBreakdown, getEffectiveTargetDate } from '../utils/time';
import { HeroCountdownCard } from '../components/HeroCountdownCard';
import { CountdownRowCard } from '../components/CountdownRowCard';
import { CountdownEditorModal } from '../components/CountdownEditorModal';
import { CountdownDetailModal } from '../components/CountdownDetailModal';
import { SettingsModal } from '../components/SettingsModal';

interface Props {
  mode: BackendMode;
  space: CoupleSpace;
  members: SpaceMember[];
  currentUserId: string;
  userEmail: string | null;
  isAnonymous: boolean;
  countdowns: Countdown[];
  palette: SurfacePalette;
  onRefresh: () => Promise<void>;
  onSaveCountdown: (input: CountdownInput, editingId?: string) => Promise<void>;
  onTogglePin: (countdown: Countdown) => Promise<void>;
  onDeleteCountdown: (countdown: Countdown) => Promise<void>;
  onRenameSpace: (name: string) => Promise<void>;
  onRegenerateCode: () => Promise<string>;
  onLinkEmail: (email: string, password: string) => Promise<LinkEmailResult>;
  onSetPassword: (password: string) => Promise<void>;
  onSignOut: () => Promise<void>;
  onSimulatePartnerJoin?: () => Promise<void>;
  onLeaveSpace: () => Promise<void>;
}

export function HomeScreen({
  mode,
  space,
  members,
  currentUserId,
  userEmail,
  isAnonymous,
  countdowns,
  palette,
  onRefresh,
  onSaveCountdown,
  onTogglePin,
  onDeleteCountdown,
  onRenameSpace,
  onRegenerateCode,
  onLinkEmail,
  onSetPassword,
  onSignOut,
  onSimulatePartnerJoin,
  onLeaveSpace,
}: Props) {
  const nowMs = useNow(1000);
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<'upcoming' | 'past'>('upcoming');
  const [refreshing, setRefreshing] = useState(false);

  const [editorVisible, setEditorVisible] = useState(false);
  const [editingCountdown, setEditingCountdown] = useState<Countdown | null>(null);
  const [selectedCountdownId, setSelectedCountdownId] = useState<string | null>(null);
  const [settingsVisible, setSettingsVisible] = useState(false);

  const partner = members.find((m) => m.user_id !== currentUserId) ?? null;

  const { heroCountdown, upcomingRest, pastCountdowns } = useMemo(() => {
    const upcoming: Countdown[] = [];
    const past: Countdown[] = [];

    for (const item of countdowns) {
      const breakdown = getCountdownBreakdown(item.target_date, item.is_all_day, nowMs);
      if (breakdown.isPast) {
        past.push(item);
      } else {
        upcoming.push(item);
      }
    }

    upcoming.sort((a, b) => {
      if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
      return (
        getEffectiveTargetDate(a.target_date, a.is_all_day).getTime() -
        getEffectiveTargetDate(b.target_date, b.is_all_day).getTime()
      );
    });

    past.sort(
      (a, b) =>
        getEffectiveTargetDate(b.target_date, b.is_all_day).getTime() -
        getEffectiveTargetDate(a.target_date, a.is_all_day).getTime(),
    );

    return {
      heroCountdown: upcoming[0] ?? null,
      upcomingRest: upcoming.slice(1),
      pastCountdowns: past,
    };
  }, [countdowns, nowMs]);

  const selectedCountdown = useMemo(
    () => countdowns.find((c) => c.id === selectedCountdownId) ?? null,
    [countdowns, selectedCountdownId],
  );

  const handlePullRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  const openNewEditor = () => {
    hapticImpact(ImpactStyle.Light);
    setEditingCountdown(null);
    setEditorVisible(true);
  };

  const openEditEditor = (item: Countdown) => {
    setEditingCountdown(item);
    setEditorVisible(true);
  };

  const totalUpcoming = (heroCountdown ? 1 : 0) + upcomingRest.length;

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: palette.bg }]}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={[styles.spaceTitle, { color: palette.text }]} numberOfLines={1}>
            {space.name}
          </Text>
          <Pressable
            onPress={() => {
              hapticSelection();
              setSettingsVisible(true);
            }}
            style={styles.partnerPillRow}
          >
            <View
              style={[
                styles.statusDot,
                { backgroundColor: partner ? palette.success : palette.accent },
              ]}
            />
            <Text style={[styles.partnerText, { color: palette.textSecondary }]}>
              {partner ? `Paired with ${partner.display_name}` : 'Tap to invite partner'}
            </Text>
            {mode === 'demo' ? (
              <View style={[styles.demoBadge, { backgroundColor: palette.surfaceMuted }]}>
                <Text style={[styles.demoBadgeText, { color: palette.textTertiary }]}>Demo</Text>
              </View>
            ) : null}
          </Pressable>
        </View>

        <Pressable
          onPress={() => {
            hapticSelection();
            setSettingsVisible(true);
          }}
          style={[
            styles.settingsBtn,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Ionicons name="people-outline" size={20} color={palette.text} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 20) + 92 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handlePullRefresh}
            tintColor={palette.accent}
          />
        }
      >
        {/* Invite Prompt Card when waiting for partner */}
        {!partner ? (
          <Pressable
            onPress={() => {
              hapticSelection();
              setSettingsVisible(true);
            }}
            style={[
              styles.inviteBanner,
              { backgroundColor: palette.accentSoft, borderColor: 'rgba(214,93,79,0.22)' },
            ]}
          >
            <View style={styles.inviteBannerText}>
              <Text style={[styles.inviteBannerTitle, { color: palette.accent }]}>
                Invite code: {space.invite_code}
              </Text>
              <Text style={[styles.inviteBannerSub, { color: palette.textSecondary }]}>
                Share this code or magic link so she can join in seconds.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={palette.accent} />
          </Pressable>
        ) : null}

        {/* Segmented Filter */}
        <View style={[styles.segmentBg, { backgroundColor: palette.surfaceMuted }]}>
          <Pressable
            onPress={() => {
              setFilter('upcoming');
              hapticSelection();
            }}
            style={[
              styles.segmentBtn,
              filter === 'upcoming' && [styles.segmentActive, { backgroundColor: palette.surface }],
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                { color: filter === 'upcoming' ? palette.text : palette.textSecondary },
              ]}
            >
              Upcoming ({totalUpcoming})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setFilter('past');
              hapticSelection();
            }}
            style={[
              styles.segmentBtn,
              filter === 'past' && [styles.segmentActive, { backgroundColor: palette.surface }],
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                { color: filter === 'past' ? palette.text : palette.textSecondary },
              ]}
            >
              Memories ({pastCountdowns.length})
            </Text>
          </Pressable>
        </View>

        {filter === 'upcoming' ? (
          heroCountdown ? (
            <>
              <HeroCountdownCard
                countdown={heroCountdown}
                nowMs={nowMs}
                onPress={() => {
                  hapticSelection();
                  setSelectedCountdownId(heroCountdown.id);
                }}
              />

              {upcomingRest.length > 0 ? (
                <View style={styles.listSection}>
                  <Text style={[styles.sectionLabel, { color: palette.textSecondary }]}>
                    COMING UP
                  </Text>
                  <View style={styles.listGap}>
                    {upcomingRest.map((item) => (
                      <CountdownRowCard
                        key={item.id}
                        countdown={item}
                        nowMs={nowMs}
                        palette={palette}
                        onPress={() => {
                          hapticSelection();
                          setSelectedCountdownId(item.id);
                        }}
                      />
                    ))}
                  </View>
                </View>
              ) : null}
            </>
          ) : (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Text style={styles.emptyEmoji}>✨</Text>
              <Text style={[styles.emptyTitle, { color: palette.text }]}>
                Nothing on the calendar yet
              </Text>
              <Text style={[styles.emptySub, { color: palette.textSecondary }]}>
                Add your next trip, date night, or anniversary and watch it count down together.
              </Text>
              <Pressable
                onPress={openNewEditor}
                style={[styles.emptyBtn, { backgroundColor: palette.accent }]}
              >
                <Ionicons name="add" size={18} color="#FFFFFF" />
                <Text style={styles.emptyBtnText}>Add first countdown</Text>
              </Pressable>
            </View>
          )
        ) : pastCountdowns.length > 0 ? (
          <View style={styles.listGap}>
            {pastCountdowns.map((item) => (
              <CountdownRowCard
                key={item.id}
                countdown={item}
                nowMs={nowMs}
                palette={palette}
                onPress={() => {
                  hapticSelection();
                  setSelectedCountdownId(item.id);
                }}
              />
            ))}
          </View>
        ) : (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={styles.emptyEmoji}>🕰️</Text>
            <Text style={[styles.emptyTitle, { color: palette.text }]}>No past memories yet</Text>
            <Text style={[styles.emptySub, { color: palette.textSecondary }]}>
              Once a countdown arrives, it’ll stay here so you can see how long it’s been.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Floating Add Button */}
      <Pressable
        onPress={openNewEditor}
        style={({ pressed }) => [
          styles.fab,
          {
            bottom: Math.max(insets.bottom, 18) + 12,
            backgroundColor: palette.accent,
            shadowColor: palette.shadow,
          },
          pressed && styles.fabPressed,
        ]}
        accessibilityLabel="Add countdown"
      >
        <Ionicons name="add" size={30} color="#FFFFFF" />
      </Pressable>

      {/* Modals */}
      <CountdownEditorModal
        visible={editorVisible}
        editingCountdown={editingCountdown}
        palette={palette}
        onClose={() => setEditorVisible(false)}
        onSave={onSaveCountdown}
        onDelete={onDeleteCountdown}
      />

      <CountdownDetailModal
        countdown={selectedCountdown}
        nowMs={nowMs}
        onClose={() => setSelectedCountdownId(null)}
        onEdit={openEditEditor}
        onTogglePin={onTogglePin}
        onDelete={onDeleteCountdown}
      />

      <SettingsModal
        visible={settingsVisible}
        mode={mode}
        space={space}
        members={members}
        currentUserId={currentUserId}
        userEmail={userEmail}
        isAnonymous={isAnonymous}
        palette={palette}
        onClose={() => setSettingsVisible(false)}
        onRenameSpace={onRenameSpace}
        onRegenerateCode={onRegenerateCode}
        onLinkEmail={onLinkEmail}
        onSetPassword={onSetPassword}
        onSignOut={onSignOut}
        onSimulatePartnerJoin={onSimulatePartnerJoin}
        onLeaveSpace={onLeaveSpace}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 14,
    gap: 12,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  headerLeft: {
    flex: 1,
    gap: 3,
  },
  spaceTitle: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.7,
  },
  partnerPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  partnerText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  demoBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  demoBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  settingsBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 4,
    gap: 18,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  inviteBanner: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  inviteBannerText: {
    flex: 1,
    gap: 2,
  },
  inviteBannerTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  inviteBannerSub: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  segmentBg: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 14,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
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
  listSection: {
    gap: 10,
    marginTop: 4,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.9,
    marginLeft: 4,
  },
  listGap: {
    gap: 12,
  },
  emptyCard: {
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 26,
    paddingVertical: 42,
    alignItems: 'center',
    gap: 10,
  },
  emptyEmoji: {
    fontSize: 38,
    marginBottom: 2,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 14.5,
    lineHeight: 20,
    textAlign: 'center',
  },
  emptyBtn: {
    marginTop: 10,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  emptyBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  fab: {
    position: 'absolute',
    right: 22,
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  fabPressed: {
    transform: [{ scale: 0.94 }],
  },
});
