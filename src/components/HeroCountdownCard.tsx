import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Countdown } from '../types';
import { COUNTDOWN_THEMES } from '../theme/palettes';
import {
  formatEventDate,
  formatPrimaryValue,
  getCountdownBreakdown,
  pad2,
} from '../utils/time';

interface Props {
  countdown: Countdown;
  nowMs: number;
  onPress: () => void;
}

export function HeroCountdownCard({ countdown, nowMs, onPress }: Props) {
  const theme = COUNTDOWN_THEMES[countdown.theme_id] ?? COUNTDOWN_THEMES.sunset;
  const breakdown = getCountdownBreakdown(countdown.target_date, countdown.is_all_day, nowMs);
  const primary = formatPrimaryValue(breakdown, countdown.is_all_day);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.wrapper, pressed && styles.pressed]}
    >
      <LinearGradient
        colors={[theme.colors[0], theme.colors[1]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
      >
        {/* Subtle decorative light orbs */}
        <View style={styles.orbTopRight} />
        <View style={styles.orbBottomLeft} />

        {/* Top row */}
        <View style={styles.topRow}>
          <View style={[styles.emojiBadge, { backgroundColor: theme.pillBg }]}>
            <Text style={styles.emoji}>{countdown.emoji}</Text>
          </View>

          <View style={styles.badgesRight}>
            {countdown.is_pinned ? (
              <View style={[styles.pill, { backgroundColor: theme.pillBg }]}>
                <Ionicons name="pin" size={12} color="#FFFFFF" />
                <Text style={styles.pillText}>Featured</Text>
              </View>
            ) : (
              <View style={[styles.pill, { backgroundColor: theme.pillBg }]}>
                <Text style={styles.pillText}>Next up</Text>
              </View>
            )}
          </View>
        </View>

        {/* Main countdown number */}
        <View style={styles.numberBlock}>
          <Text style={styles.bigNumber} numberOfLines={1} adjustsFontSizeToFit>
            {primary.value}
          </Text>
          <Text style={[styles.unitLabel, { color: theme.mutedTextColor }]}>
            {primary.unit}
          </Text>
        </View>

        {/* Event details */}
        <View style={styles.detailsBlock}>
          <Text style={styles.title} numberOfLines={2}>
            {countdown.title}
          </Text>
          <View style={styles.metaRow}>
            <Ionicons name="calendar-outline" size={13} color={theme.mutedTextColor} />
            <Text style={[styles.dateText, { color: theme.mutedTextColor }]}>
              {formatEventDate(countdown.target_date, countdown.is_all_day)}
            </Text>
          </View>
          {countdown.note ? (
            <Text style={[styles.noteText, { color: theme.mutedTextColor }]} numberOfLines={2}>
              “{countdown.note}”
            </Text>
          ) : null}
        </View>

        {/* Live sub-day ticker when not all-day today */}
        {!breakdown.isToday || !countdown.is_all_day ? (
          <View style={[styles.tickerBar, { backgroundColor: 'rgba(0,0,0,0.14)' }]}>
            <View style={styles.tickerCell}>
              <Text style={styles.tickerValue}>{pad2(breakdown.hours)}</Text>
              <Text style={[styles.tickerLabel, { color: theme.mutedTextColor }]}>HRS</Text>
            </View>
            <Text style={[styles.tickerColon, { color: theme.mutedTextColor }]}>:</Text>
            <View style={styles.tickerCell}>
              <Text style={styles.tickerValue}>{pad2(breakdown.minutes)}</Text>
              <Text style={[styles.tickerLabel, { color: theme.mutedTextColor }]}>MIN</Text>
            </View>
            <Text style={[styles.tickerColon, { color: theme.mutedTextColor }]}>:</Text>
            <View style={styles.tickerCell}>
              <Text style={styles.tickerValue}>{pad2(breakdown.seconds)}</Text>
              <Text style={[styles.tickerLabel, { color: theme.mutedTextColor }]}>SEC</Text>
            </View>

            <View style={styles.tickerSpacer} />

            {countdown.created_by_name ? (
              <Text style={[styles.addedBy, { color: theme.mutedTextColor }]} numberOfLines={1}>
                by {countdown.created_by_name}
              </Text>
            ) : null}
          </View>
        ) : (
          <View style={[styles.todayBanner, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
            <Ionicons name="sparkles" size={14} color="#FFFFFF" />
            <Text style={styles.todayText}>Enjoy every moment together</Text>
          </View>
        )}
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: 28,
    shadowColor: '#2D2016',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 8,
  },
  pressed: {
    transform: [{ scale: 0.985 }],
    opacity: 0.96,
  },
  card: {
    borderRadius: 28,
    padding: 22,
    overflow: 'hidden',
  },
  orbTopRight: {
    position: 'absolute',
    top: -40,
    right: -30,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  orbBottomLeft: {
    position: 'absolute',
    bottom: -55,
    left: -40,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(0,0,0,0.08)',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emojiBadge: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 24,
  },
  badgesRight: {
    flexDirection: 'row',
    gap: 8,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  pillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  numberBlock: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
    marginTop: 22,
  },
  bigNumber: {
    color: '#FFFFFF',
    fontSize: 68,
    fontWeight: '800',
    letterSpacing: -2,
    lineHeight: 74,
    fontVariant: ['tabular-nums'],
  },
  unitLabel: {
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  detailsBlock: {
    marginTop: 12,
    gap: 5,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateText: {
    fontSize: 13.5,
    fontWeight: '500',
  },
  noteText: {
    marginTop: 4,
    fontSize: 14,
    lineHeight: 19,
    fontStyle: 'italic',
  },
  tickerBar: {
    marginTop: 20,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  tickerCell: {
    alignItems: 'center',
    minWidth: 32,
  },
  tickerValue: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  tickerLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginTop: 1,
  },
  tickerColon: {
    fontSize: 16,
    fontWeight: '700',
    marginHorizontal: 4,
    marginBottom: 10,
  },
  tickerSpacer: {
    flex: 1,
  },
  addedBy: {
    fontSize: 12,
    fontWeight: '600',
    maxWidth: 120,
  },
  todayBanner: {
    marginTop: 18,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  todayText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '600',
  },
});
