import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Countdown } from '../types';
import { COUNTDOWN_THEMES, SurfacePalette } from '../theme/palettes';
import {
  formatCompactDate,
  formatPrimaryValue,
  getCountdownBreakdown,
} from '../utils/time';

interface Props {
  countdown: Countdown;
  nowMs: number;
  palette: SurfacePalette;
  onPress: () => void;
}

export function CountdownRowCard({ countdown, nowMs, palette, onPress }: Props) {
  const theme = COUNTDOWN_THEMES[countdown.theme_id] ?? COUNTDOWN_THEMES.sunset;
  const breakdown = getCountdownBreakdown(countdown.target_date, countdown.is_all_day, nowMs);
  const primary = formatPrimaryValue(breakdown, countdown.is_all_day);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: palette.surface,
          borderColor: palette.border,
          shadowColor: palette.shadow,
        },
        pressed && styles.pressed,
      ]}
    >
      <LinearGradient
        colors={[theme.colors[0], theme.colors[1]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.iconTile}
      >
        <Text style={styles.emoji}>{countdown.emoji}</Text>
      </LinearGradient>

      <View style={styles.middle}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: palette.text }]} numberOfLines={1}>
            {countdown.title}
          </Text>
          {countdown.is_pinned ? (
            <Ionicons name="pin" size={12} color={theme.swatch} style={styles.pinIcon} />
          ) : null}
        </View>

        <Text style={[styles.subtitle, { color: palette.textSecondary }]} numberOfLines={1}>
          {formatCompactDate(countdown.target_date, countdown.is_all_day)}
          {countdown.created_by_name ? `  ·  ${countdown.created_by_name}` : ''}
        </Text>
      </View>

      <View style={styles.right}>
        <Text
          style={[
            styles.value,
            { color: breakdown.isPast ? palette.textSecondary : theme.swatch },
          ]}
          numberOfLines={1}
        >
          {primary.value}
        </Text>
        <Text style={[styles.unit, { color: palette.textTertiary }]} numberOfLines={1}>
          {primary.unit}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    gap: 14,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  pressed: {
    transform: [{ scale: 0.985 }],
    opacity: 0.94,
  },
  iconTile: {
    width: 50,
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 23,
  },
  middle: {
    flex: 1,
    gap: 3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  pinIcon: {
    marginLeft: 6,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '500',
  },
  right: {
    alignItems: 'flex-end',
    minWidth: 62,
  },
  value: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.8,
    lineHeight: 27,
    fontVariant: ['tabular-nums'],
  },
  unit: {
    fontSize: 11,
    fontWeight: '600',
  },
});
