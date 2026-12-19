import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { WebDateInput } from './WebDateInput';
import { showConfirm } from '../utils/dialog';
import { hapticNotification, hapticSelection, NotificationType } from '../utils/haptics';
import { Countdown, CountdownInput, ThemeId } from '../types';
import {
  COUNTDOWN_THEMES,
  EMOJI_PRESETS,
  SurfacePalette,
  THEME_LIST,
} from '../theme/palettes';
import {
  defaultFutureDate,
  formatEventDate,
  formatPrimaryValue,
  getCountdownBreakdown,
} from '../utils/time';

interface Props {
  visible: boolean;
  editingCountdown: Countdown | null;
  palette: SurfacePalette;
  onClose: () => void;
  onSave: (input: CountdownInput, editingId?: string) => Promise<void>;
  onDelete?: (countdown: Countdown) => Promise<void>;
}

export function CountdownEditorModal({
  visible,
  editingCountdown,
  palette,
  onClose,
  onSave,
  onDelete,
}: Props) {
  const [title, setTitle] = useState('');
  const [emoji, setEmoji] = useState('✨');
  const [themeId, setThemeId] = useState<ThemeId>('sunset');
  const [targetDate, setTargetDate] = useState<Date>(defaultFutureDate(14));
  const [isAllDay, setIsAllDay] = useState(true);
  const [note, setNote] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAndroidDate, setShowAndroidDate] = useState(false);
  const [showAndroidTime, setShowAndroidTime] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setError(null);
    if (editingCountdown) {
      setTitle(editingCountdown.title);
      setEmoji(editingCountdown.emoji);
      setThemeId(editingCountdown.theme_id);
      setTargetDate(new Date(editingCountdown.target_date));
      setIsAllDay(editingCountdown.is_all_day);
      setNote(editingCountdown.note ?? '');
      setIsPinned(editingCountdown.is_pinned);
    } else {
      setTitle('');
      setEmoji('✈️');
      const randomTheme = THEME_LIST[Math.floor(Math.random() * (THEME_LIST.length - 1))];
      setThemeId(randomTheme.id);
      setTargetDate(defaultFutureDate(21));
      setIsAllDay(true);
      setNote('');
      setIsPinned(false);
    }
  }, [visible, editingCountdown]);

  const activeTheme = COUNTDOWN_THEMES[themeId] ?? COUNTDOWN_THEMES.sunset;
  const previewBreakdown = getCountdownBreakdown(targetDate.toISOString(), isAllDay);
  const previewPrimary = formatPrimaryValue(previewBreakdown, isAllDay);

  const handleSave = async () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Give this countdown a title first.');
      hapticNotification(NotificationType.Warning);
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSave(
        {
          title: cleanTitle,
          target_date: targetDate.toISOString(),
          is_all_day: isAllDay,
          emoji: emoji.trim() || '✨',
          theme_id: themeId,
          note: note.trim() || null,
          is_pinned: isPinned,
        },
        editingCountdown?.id,
      );
      hapticNotification(NotificationType.Success);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save countdown.');
      hapticNotification(NotificationType.Error);
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePress = () => {
    if (!editingCountdown || !onDelete) return;
    showConfirm({
      title: 'Delete countdown?',
      message: `"${editingCountdown.title}" will be removed for both of you.`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: async () => {
        try {
          await onDelete(editingCountdown);
          onClose();
        } catch (e) {
          setError(e instanceof Error ? e.message : 'Could not delete countdown.');
        }
      },
    });
  };

  const onDateChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') {
      setShowAndroidDate(false);
      setShowAndroidTime(false);
    }
    if (event.type === 'dismissed' || !selected) return;
    setTargetDate(selected);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: palette.bg }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: palette.border }]}>
          <Pressable onPress={onClose} hitSlop={10} style={styles.headerBtn}>
            <Text style={[styles.cancelText, { color: palette.textSecondary }]}>Cancel</Text>
          </Pressable>
          <Text style={[styles.headerTitle, { color: palette.text }]}>
            {editingCountdown ? 'Edit Countdown' : 'New Countdown'}
          </Text>
          <Pressable
            onPress={handleSave}
            disabled={saving}
            hitSlop={10}
            style={[styles.savePill, { backgroundColor: activeTheme.swatch, opacity: saving ? 0.6 : 1 }]}
          >
            <Text style={styles.saveText}>{saving ? 'Saving' : 'Save'}</Text>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Live Preview Card */}
          <LinearGradient
            colors={[activeTheme.colors[0], activeTheme.colors[1]]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.previewCard}
          >
            <View style={styles.previewLeft}>
              <View style={styles.previewEmojiBox}>
                <Text style={styles.previewEmoji}>{emoji || '✨'}</Text>
              </View>
              <View style={styles.previewTextCol}>
                <Text style={styles.previewTitle} numberOfLines={1}>
                  {title.trim() || 'Your next memory'}
                </Text>
                <Text style={styles.previewDate} numberOfLines={1}>
                  {formatEventDate(targetDate.toISOString(), isAllDay)}
                </Text>
              </View>
            </View>
            <View style={styles.previewRight}>
              <Text style={styles.previewNumber}>{previewPrimary.value}</Text>
              <Text style={styles.previewUnit}>{previewPrimary.unit}</Text>
            </View>
          </LinearGradient>

          {error ? (
            <View style={[styles.errorBox, { backgroundColor: palette.dangerSoft }]}>
              <Ionicons name="alert-circle" size={16} color={palette.danger} />
              <Text style={[styles.errorText, { color: palette.danger }]}>{error}</Text>
            </View>
          ) : null}

          {/* Title */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: palette.textSecondary }]}>EVENT TITLE</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="e.g., Tokyo Trip, Concert Night..."
              placeholderTextColor={palette.textTertiary}
              maxLength={60}
              style={[
                styles.input,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                  color: palette.text,
                },
              ]}
            />
          </View>

          {/* Emoji Picker */}
          <View style={styles.section}>
            <View style={styles.labelRow}>
              <Text style={[styles.label, { color: palette.textSecondary }]}>ICON</Text>
              <TextInput
                value={emoji}
                onChangeText={(val) => setEmoji(val.slice(-2))}
                placeholder="Emoji"
                placeholderTextColor={palette.textTertiary}
                style={[
                  styles.customEmojiInput,
                  {
                    backgroundColor: palette.surface,
                    borderColor: palette.border,
                    color: palette.text,
                  },
                ]}
              />
            </View>
            <View
              style={[
                styles.emojiGrid,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              {EMOJI_PRESETS.map((item) => {
                const selected = item === emoji;
                return (
                  <Pressable
                    key={item}
                    onPress={() => {
                      setEmoji(item);
                      hapticSelection();
                    }}
                    style={[
                      styles.emojiOption,
                      selected && { backgroundColor: palette.accentSoft, borderColor: activeTheme.swatch, borderWidth: 1.5 },
                    ]}
                  >
                    <Text style={styles.emojiOptionText}>{item}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Date & Time */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: palette.textSecondary }]}>WHEN</Text>
            <View
              style={[
                styles.groupedCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <View style={[styles.settingRow, { borderBottomColor: palette.border, borderBottomWidth: 1 }]}>
                <Text style={[styles.settingLabel, { color: palette.text }]}>All-day event</Text>
                <Switch
                  value={isAllDay}
                  onValueChange={(val) => {
                    setIsAllDay(val);
                    hapticSelection();
                  }}
                  trackColor={{ true: activeTheme.swatch }}
                />
              </View>

              {Platform.OS === 'web' ? (
                <WebDateInput
                  value={targetDate}
                  isAllDay={isAllDay}
                  palette={palette}
                  onChange={setTargetDate}
                />
              ) : Platform.OS === 'ios' ? (
                <View style={styles.iosPickerWrap}>
                  <DateTimePicker
                    value={targetDate}
                    mode={isAllDay ? 'date' : 'datetime'}
                    display="spinner"
                    themeVariant={palette.isDark ? 'dark' : 'light'}
                    onChange={onDateChange}
                  />
                </View>
              ) : (
                <View style={styles.androidDateRow}>
                  <Pressable
                    onPress={() => setShowAndroidDate(true)}
                    style={[styles.androidDateBtn, { backgroundColor: palette.surfaceMuted }]}
                  >
                    <Ionicons name="calendar-outline" size={16} color={palette.text} />
                    <Text style={[styles.androidDateText, { color: palette.text }]}>
                      {targetDate.toLocaleDateString()}
                    </Text>
                  </Pressable>
                  {!isAllDay ? (
                    <Pressable
                      onPress={() => setShowAndroidTime(true)}
                      style={[styles.androidDateBtn, { backgroundColor: palette.surfaceMuted }]}
                    >
                      <Ionicons name="time-outline" size={16} color={palette.text} />
                      <Text style={[styles.androidDateText, { color: palette.text }]}>
                        {targetDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                      </Text>
                    </Pressable>
                  ) : null}
                  {showAndroidDate ? (
                    <DateTimePicker value={targetDate} mode="date" onChange={onDateChange} />
                  ) : null}
                  {showAndroidTime ? (
                    <DateTimePicker value={targetDate} mode="time" onChange={onDateChange} />
                  ) : null}
                </View>
              )}
            </View>
          </View>

          {/* Theme */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: palette.textSecondary }]}>COLOR THEME</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.themeRow}>
              {THEME_LIST.map((t) => {
                const selected = t.id === themeId;
                return (
                  <Pressable
                    key={t.id}
                    onPress={() => {
                      setThemeId(t.id);
                      hapticSelection();
                    }}
                    style={styles.themeItem}
                  >
                    <LinearGradient
                      colors={[t.colors[0], t.colors[1]]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={[styles.themeCircle, selected && styles.themeCircleSelected]}
                    >
                      {selected ? <Ionicons name="checkmark" size={18} color="#FFFFFF" /> : null}
                    </LinearGradient>
                    <Text style={[styles.themeLabel, { color: selected ? palette.text : palette.textTertiary }]}>
                      {t.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Note */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: palette.textSecondary }]}>NOTE (OPTIONAL)</Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="A sweet detail, flight number, or idea..."
              placeholderTextColor={palette.textTertiary}
              multiline
              maxLength={240}
              style={[
                styles.input,
                styles.noteInput,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                  color: palette.text,
                },
              ]}
            />
          </View>

          {/* Pin toggle */}
          <View
            style={[
              styles.groupedCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={styles.settingRow}>
              <View style={styles.pinLabelCol}>
                <Text style={[styles.settingLabel, { color: palette.text }]}>Feature at the top</Text>
                <Text style={[styles.settingHint, { color: palette.textTertiary }]}>
                  Pin this event as your main hero card
                </Text>
              </View>
              <Switch
                value={isPinned}
                onValueChange={(val) => {
                  setIsPinned(val);
                  hapticSelection();
                }}
                trackColor={{ true: activeTheme.swatch }}
              />
            </View>
          </View>

          {/* Delete button when editing */}
          {editingCountdown && onDelete ? (
            <Pressable
              onPress={handleDeletePress}
              style={[styles.deleteBtn, { backgroundColor: palette.dangerSoft }]}
            >
              <Ionicons name="trash-outline" size={17} color={palette.danger} />
              <Text style={[styles.deleteText, { color: palette.danger }]}>Delete Countdown</Text>
            </Pressable>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerBtn: {
    minWidth: 64,
  },
  cancelText: {
    fontSize: 16,
    fontWeight: '500',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  savePill: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 999,
    minWidth: 64,
    alignItems: 'center',
  },
  saveText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 48,
    gap: 20,
  },
  previewCard: {
    borderRadius: 22,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  previewLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  previewEmojiBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewEmoji: {
    fontSize: 22,
  },
  previewTextCol: {
    flex: 1,
    gap: 2,
  },
  previewTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  previewDate: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 12.5,
    fontWeight: '500',
  },
  previewRight: {
    alignItems: 'flex-end',
  },
  previewNumber: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    lineHeight: 28,
  },
  previewUnit: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 11,
    fontWeight: '600',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
  },
  errorText: {
    fontSize: 13.5,
    fontWeight: '600',
    flex: 1,
  },
  section: {
    gap: 8,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginLeft: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontWeight: '500',
  },
  noteInput: {
    minHeight: 86,
    textAlignVertical: 'top',
  },
  customEmojiInput: {
    borderWidth: 1,
    borderRadius: 10,
    width: 58,
    paddingVertical: 4,
    textAlign: 'center',
    fontSize: 18,
  },
  emojiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 10,
    borderRadius: 18,
    borderWidth: 1,
    gap: 6,
    justifyContent: 'space-between',
  },
  emojiOption: {
    width: '12.5%',
    aspectRatio: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiOptionText: {
    fontSize: 22,
  },
  groupedCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  pinLabelCol: {
    flex: 1,
    paddingRight: 12,
    gap: 2,
  },
  settingHint: {
    fontSize: 12.5,
  },
  iosPickerWrap: {
    paddingVertical: 4,
    alignItems: 'center',
  },
  androidDateRow: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
  },
  androidDateBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
  },
  androidDateText: {
    fontSize: 15,
    fontWeight: '600',
  },
  themeRow: {
    gap: 12,
    paddingVertical: 4,
  },
  themeItem: {
    alignItems: 'center',
    gap: 6,
  },
  themeCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeCircleSelected: {
    transform: [{ scale: 1.08 }],
  },
  themeLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  deleteBtn: {
    marginTop: 4,
    borderRadius: 16,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  deleteText: {
    fontSize: 15.5,
    fontWeight: '700',
  },
});
