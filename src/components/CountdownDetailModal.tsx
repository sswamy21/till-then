import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { showConfirm } from '../utils/dialog';
import { hapticImpact, hapticSelection, ImpactStyle } from '../utils/haptics';
import { shareOrCopy } from '../utils/share';
import { Countdown } from '../types';
import { COUNTDOWN_THEMES } from '../theme/palettes';
import {
  formatCountdownShareText,
  formatEventDate,
  formatPrimaryValue,
  getCountdownBreakdown,
  pad2,
} from '../utils/time';

interface Props {
  countdown: Countdown | null;
  nowMs: number;
  onClose: () => void;
  onEdit: (countdown: Countdown) => void;
  onTogglePin: (countdown: Countdown) => Promise<void>;
  onDelete: (countdown: Countdown) => Promise<void>;
}

export function CountdownDetailModal({
  countdown,
  nowMs,
  onClose,
  onEdit,
  onTogglePin,
  onDelete,
}: Props) {
  if (!countdown) return null;

  const theme = COUNTDOWN_THEMES[countdown.theme_id] ?? COUNTDOWN_THEMES.sunset;
  const breakdown = getCountdownBreakdown(countdown.target_date, countdown.is_all_day, nowMs);
  const primary = formatPrimaryValue(breakdown, countdown.is_all_day);

  const [copiedShare, setCopiedShare] = React.useState(false);

  const handleShare = async () => {
    hapticSelection();
    const status = await shareOrCopy(
      formatCountdownShareText(
        countdown.title,
        countdown.emoji,
        countdown.target_date,
        countdown.is_all_day,
      ),
      countdown.title,
    );
    if (status === 'copied') {
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    }
  };

  const handlePin = async () => {
    hapticImpact(ImpactStyle.Light);
    await onTogglePin(countdown);
  };

  const handleDelete = () => {
    showConfirm({
      title: 'Delete countdown?',
      message: `"${countdown.title}" will be removed for both of you.`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: async () => {
        await onDelete(countdown);
        onClose();
      },
    });
  };

  return (
    <Modal
      visible={!!countdown}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <LinearGradient
        colors={[theme.colors[0], theme.colors[1]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.fullCard}
      >
        <View style={styles.orbTop} />
        <View style={styles.orbBottom} />

        {/* Top bar */}
        <View style={styles.topBar}>
          <Pressable onPress={onClose} style={styles.iconCircle}>
            <Ionicons name="chevron-down" size={22} color="#FFFFFF" />
          </Pressable>

          <View style={styles.topActions}>
            <Pressable onPress={handlePin} style={styles.iconCircle}>
              <Ionicons
                name={countdown.is_pinned ? 'pin' : 'pin-outline'}
                size={19}
                color="#FFFFFF"
              />
            </Pressable>
            <Pressable
              onPress={() => {
                onClose();
                onEdit(countdown);
              }}
              style={styles.iconCircle}
            >
              <Ionicons name="pencil" size={18} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* Center Hero */}
        <View style={styles.center}>
          <View style={styles.emojiRing}>
            <Text style={styles.emoji}>{countdown.emoji}</Text>
          </View>

          <Text style={styles.title}>{countdown.title}</Text>
          <Text style={styles.date}>
            {formatEventDate(countdown.target_date, countdown.is_all_day)}
          </Text>

          <View style={styles.primaryRow}>
            <Text style={styles.bigValue} adjustsFontSizeToFit numberOfLines={1}>
              {primary.value}
            </Text>
            <Text style={styles.bigUnit}>{primary.unit}</Text>
          </View>

          {/* 4-unit breakdown tiles */}
          <View style={styles.grid}>
            <View style={styles.tile}>
              <Text style={styles.tileValue}>{breakdown.days}</Text>
              <Text style={styles.tileLabel}>DAYS</Text>
            </View>
            <View style={styles.tile}>
              <Text style={styles.tileValue}>{pad2(breakdown.hours)}</Text>
              <Text style={styles.tileLabel}>HRS</Text>
            </View>
            <View style={styles.tile}>
              <Text style={styles.tileValue}>{pad2(breakdown.minutes)}</Text>
              <Text style={styles.tileLabel}>MIN</Text>
            </View>
            <View style={styles.tile}>
              <Text style={styles.tileValue}>{pad2(breakdown.seconds)}</Text>
              <Text style={styles.tileLabel}>SEC</Text>
            </View>
          </View>

          {countdown.note ? (
            <View style={styles.noteBox}>
              <Text style={styles.noteText}>“{countdown.note}”</Text>
            </View>
          ) : null}

          <Text style={styles.creatorText}>
            Added by {countdown.created_by_name || 'you'}
            {breakdown.isPast ? '  ·  Memory' : ''}
          </Text>
        </View>

        {/* Bottom action bar */}
        <View style={styles.bottomBar}>
          <Pressable onPress={handleShare} style={styles.primaryBtn}>
            <Ionicons
              name={copiedShare ? 'checkmark' : 'share-outline'}
              size={18}
              color={theme.swatch}
            />
            <Text style={[styles.primaryBtnText, { color: theme.swatch }]}>
              {copiedShare ? 'Copied!' : 'Share'}
            </Text>
          </Pressable>

          <Pressable onPress={handleDelete} style={styles.secondaryBtn}>
            <Ionicons name="trash-outline" size={18} color="#FFFFFF" />
            <Text style={styles.secondaryBtnText}>Delete</Text>
          </Pressable>
        </View>
      </LinearGradient>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fullCard: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 18,
    paddingBottom: 34,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  orbTop: {
    position: 'absolute',
    top: -80,
    right: -60,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  orbBottom: {
    position: 'absolute',
    bottom: -90,
    left: -70,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topActions: {
    flexDirection: 'row',
    gap: 10,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
    gap: 12,
  },
  emojiRing: {
    width: 78,
    height: 78,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emoji: {
    fontSize: 40,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.6,
    textAlign: 'center',
  },
  date: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 15,
    fontWeight: '600',
  },
  primaryRow: {
    alignItems: 'center',
    marginTop: 12,
  },
  bigValue: {
    color: '#FFFFFF',
    fontSize: 82,
    fontWeight: '800',
    letterSpacing: -3,
    lineHeight: 88,
    fontVariant: ['tabular-nums'],
  },
  bigUnit: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 20,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
    width: '100%',
  },
  tile: {
    flex: 1,
    borderRadius: 18,
    paddingVertical: 14,
    backgroundColor: 'rgba(0,0,0,0.16)',
    alignItems: 'center',
  },
  tileValue: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  tileLabel: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.7,
    marginTop: 2,
  },
  noteBox: {
    marginTop: 12,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.16)',
    maxWidth: '94%',
  },
  noteText: {
    color: '#FFFFFF',
    fontSize: 15,
    lineHeight: 21,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  creatorText: {
    marginTop: 8,
    color: 'rgba(255,255,255,0.75)',
    fontSize: 13,
    fontWeight: '600',
  },
  bottomBar: {
    flexDirection: 'row',
    gap: 12,
  },
  primaryBtn: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 18,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
