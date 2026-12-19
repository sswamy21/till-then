import React, { useEffect, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { showAlert, showConfirm } from '../utils/dialog';
import { hapticNotification, hapticSelection, NotificationType } from '../utils/haptics';
import { shareOrCopy } from '../utils/share';
import { BackendMode, CoupleSpace, SpaceMember } from '../types';
import { SurfacePalette } from '../theme/palettes';
import { LinkEmailResult } from '../services/countdownService';
import {
  buildInviteDeepLink,
  buildInviteShareMessage,
  formatInviteCodeDisplay,
} from '../utils/invite';

interface Props {
  visible: boolean;
  mode: BackendMode;
  space: CoupleSpace;
  members: SpaceMember[];
  currentUserId: string;
  userEmail: string | null;
  isAnonymous: boolean;
  palette: SurfacePalette;
  onClose: () => void;
  onRenameSpace: (newName: string) => Promise<void>;
  onRegenerateCode: () => Promise<string>;
  onLinkEmail: (email: string, password: string) => Promise<LinkEmailResult>;
  onSetPassword: (password: string) => Promise<void>;
  onSignOut: () => Promise<void>;
  onSimulatePartnerJoin?: () => Promise<void>;
  onLeaveSpace: () => Promise<void>;
}

export function SettingsModal({
  visible,
  mode,
  space,
  members,
  currentUserId,
  userEmail,
  isAnonymous,
  palette,
  onClose,
  onRenameSpace,
  onRegenerateCode,
  onLinkEmail,
  onSetPassword,
  onSignOut,
  onSimulatePartnerJoin,
  onLeaveSpace,
}: Props) {
  const [spaceName, setSpaceName] = useState(space.name);
  const [savingName, setSavingName] = useState(false);
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);
  const [rotating, setRotating] = useState(false);

  const [showLinkForm, setShowLinkForm] = useState(false);
  const [linkEmail, setLinkEmail] = useState('');
  const [linkPassword, setLinkPassword] = useState('');
  const [linking, setLinking] = useState(false);
  const [linkStatus, setLinkStatus] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (visible) {
      setSpaceName(space.name);
      setCopiedType(null);
      setLinkStatus(null);
    }
  }, [visible, space.name]);

  const partner = members.find((m) => m.user_id !== currentUserId) ?? null;
  const inviteLink = buildInviteDeepLink(space.invite_code);

  const handleCopyCode = async () => {
    await Clipboard.setStringAsync(space.invite_code);
    hapticNotification(NotificationType.Success);
    setCopiedType('code');
    setTimeout(() => setCopiedType(null), 2000);
  };

  const handleCopyLink = async () => {
    await Clipboard.setStringAsync(inviteLink);
    hapticNotification(NotificationType.Success);
    setCopiedType('link');
    setTimeout(() => setCopiedType(null), 2000);
  };

  const handleShareInvite = async () => {
    hapticSelection();
    const status = await shareOrCopy(
      buildInviteShareMessage(space.name, space.invite_code),
      'Join TillThen',
    );
    if (status === 'copied') {
      setCopiedType('link');
      setTimeout(() => setCopiedType(null), 2000);
    }
  };

  const handleSaveName = async () => {
    const clean = spaceName.trim();
    if (!clean || clean === space.name) return;
    setSavingName(true);
    try {
      await onRenameSpace(clean);
      hapticNotification(NotificationType.Success);
    } catch (e) {
      showAlert('Could not rename', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setSavingName(false);
    }
  };

  const handleRotateCode = () => {
    showConfirm({
      title: 'Generate a new code?',
      message:
        'The old invite code and link will stop working immediately. Anyone already paired stays connected.',
      confirmLabel: 'Regenerate',
      onConfirm: async () => {
        setRotating(true);
        try {
          await onRegenerateCode();
          hapticNotification(NotificationType.Success);
        } catch (e) {
          showAlert('Error', e instanceof Error ? e.message : 'Could not update code.');
        } finally {
          setRotating(false);
        }
      },
    });
  };

  const handleLeave = () => {
    showConfirm({
      title: 'Leave this shared space?',
      message:
        'You can rejoin anytime with the invite code (as long as the space still exists).',
      confirmLabel: 'Leave Space',
      destructive: true,
      onConfirm: async () => {
        try {
          await onLeaveSpace();
          onClose();
        } catch (e) {
          showAlert('Error', e instanceof Error ? e.message : 'Could not leave space.');
        }
      },
    });
  };

  const handleLinkSubmit = async () => {
    setLinkStatus(null);
    setLinking(true);
    try {
      if (userEmail) {
        await onSetPassword(linkPassword);
        setLinkStatus({
          kind: 'success',
          text: 'Password saved! You can now sign in from any phone or Home Screen app.',
        });
        setShowLinkForm(false);
        setLinkPassword('');
        hapticNotification(NotificationType.Success);
        return;
      }

      const result = await onLinkEmail(linkEmail, linkPassword);
      setLinkStatus({ kind: 'success', text: result.message });
      if (result.status === 'linked') {
        setShowLinkForm(false);
        setLinkEmail('');
        setLinkPassword('');
      }
      hapticNotification(NotificationType.Success);
    } catch (e) {
      setLinkStatus({
        kind: 'error',
        text: e instanceof Error ? e.message : 'Could not link email.',
      });
      hapticNotification(NotificationType.Error);
    } finally {
      setLinking(false);
    }
  };

  const handleSignOutPress = () => {
    showConfirm({
      title: 'Sign out?',
      message: 'Your space and countdowns stay completely safe. You can sign back in anytime.',
      confirmLabel: 'Sign Out',
      destructive: false,
      onConfirm: async () => {
        try {
          await onSignOut();
          onClose();
        } catch (e) {
          showAlert('Error', e instanceof Error ? e.message : 'Could not sign out.');
        }
      },
    });
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: palette.bg }]}>
        <View style={[styles.header, { borderBottomColor: palette.border }]}>
          <View style={styles.headerSpacer} />
          <Text style={[styles.headerTitle, { color: palette.text }]}>Our Space</Text>
          <Pressable onPress={onClose} hitSlop={10} style={styles.doneBtn}>
            <Text style={[styles.doneText, { color: palette.accent }]}>Done</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Sync status banner */}
          <View
            style={[
              styles.statusCard,
              {
                backgroundColor: mode === 'supabase' ? palette.successSoft : palette.accentSoft,
              },
            ]}
          >
            <Ionicons
              name={mode === 'supabase' ? 'cloud-done-outline' : 'flask-outline'}
              size={18}
              color={mode === 'supabase' ? palette.success : palette.accent}
            />
            <View style={styles.statusTextCol}>
              <Text
                style={[
                  styles.statusTitle,
                  { color: mode === 'supabase' ? palette.success : palette.accent },
                ]}
              >
                {mode === 'supabase' ? 'Live Cloud Sync Active' : 'Local Demo Mode'}
              </Text>
              <Text style={[styles.statusSubtitle, { color: palette.textSecondary }]}>
                {mode === 'supabase'
                  ? 'Changes appear instantly on both phones via Supabase Realtime.'
                  : 'Add your Supabase keys in .env to sync live between two iPhones.'}
              </Text>
            </View>
          </View>

          {/* Members */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: palette.textSecondary }]}>PAIRED TOGETHER</Text>
            <View
              style={[
                styles.card,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              {members.map((member, index) => {
                const isMe = member.user_id === currentUserId;
                return (
                  <View
                    key={member.user_id}
                    style={[
                      styles.memberRow,
                      index > 0 && { borderTopColor: palette.border, borderTopWidth: 1 },
                    ]}
                  >
                    <View
                      style={[
                        styles.avatar,
                        { backgroundColor: isMe ? palette.accentSoft : palette.successSoft },
                      ]}
                    >
                      <Text
                        style={[
                          styles.avatarText,
                          { color: isMe ? palette.accent : palette.success },
                        ]}
                      >
                        {member.display_name.slice(0, 1).toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.memberInfo}>
                      <Text style={[styles.memberName, { color: palette.text }]}>
                        {member.display_name}
                        {isMe ? ' (you)' : ''}
                      </Text>
                      <Text style={[styles.memberMeta, { color: palette.textTertiary }]}>
                        Connected to this space
                      </Text>
                    </View>
                    <View style={[styles.onlineDot, { backgroundColor: palette.success }]} />
                  </View>
                );
              })}

              {!partner ? (
                <View
                  style={[
                    styles.memberRow,
                    { borderTopColor: palette.border, borderTopWidth: 1 },
                  ]}
                >
                  <View style={[styles.avatar, { backgroundColor: palette.surfaceMuted }]}>
                    <Ionicons name="heart-outline" size={18} color={palette.textTertiary} />
                  </View>
                  <View style={styles.memberInfo}>
                    <Text style={[styles.memberName, { color: palette.textSecondary }]}>
                      Waiting for your partner
                    </Text>
                    <Text style={[styles.memberMeta, { color: palette.textTertiary }]}>
                      Share the invite code or link below
                    </Text>
                  </View>
                </View>
              ) : null}
            </View>

            {mode === 'demo' && !partner && onSimulatePartnerJoin ? (
              <Pressable
                onPress={onSimulatePartnerJoin}
                style={[styles.simBtn, { borderColor: palette.border }]}
              >
                <Ionicons name="sparkles-outline" size={15} color={palette.accent} />
                <Text style={[styles.simBtnText, { color: palette.accent }]}>
                  Preview partner joining (Demo)
                </Text>
              </Pressable>
            ) : null}
          </View>

          {/* Invite Card */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: palette.textSecondary }]}>
              INVITE CODE & MAGIC LINK
            </Text>
            <View
              style={[
                styles.inviteCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.inviteHint, { color: palette.textSecondary }]}>
                Private to just 2 people. Send this code or tap share for a direct link.
              </Text>

              <Pressable
                onPress={handleCopyCode}
                style={[styles.codeBox, { backgroundColor: palette.surfaceMuted }]}
              >
                <Text style={[styles.codeText, { color: palette.text }]}>
                  {formatInviteCodeDisplay(space.invite_code)}
                </Text>
                <View style={styles.codeCopyBadge}>
                  <Ionicons
                    name={copiedType === 'code' ? 'checkmark' : 'copy-outline'}
                    size={16}
                    color={copiedType === 'code' ? palette.success : palette.accent}
                  />
                  <Text
                    style={[
                      styles.codeCopyText,
                      { color: copiedType === 'code' ? palette.success : palette.accent },
                    ]}
                  >
                    {copiedType === 'code' ? 'Copied' : 'Copy'}
                  </Text>
                </View>
              </Pressable>

              <Text style={[styles.linkPreview, { color: palette.textTertiary }]} numberOfLines={1}>
                {inviteLink}
              </Text>

              <View style={styles.inviteActions}>
                <Pressable
                  onPress={handleShareInvite}
                  style={[styles.sharePrimaryBtn, { backgroundColor: palette.accent }]}
                >
                  <Ionicons name="share-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.sharePrimaryText}>Share Invite</Text>
                </Pressable>
                <Pressable
                  onPress={handleCopyLink}
                  style={[styles.shareSecondaryBtn, { backgroundColor: palette.surfaceMuted }]}
                >
                  <Ionicons
                    name={copiedType === 'link' ? 'checkmark' : 'link-outline'}
                    size={18}
                    color={copiedType === 'link' ? palette.success : palette.text}
                  />
                  <Text
                    style={[
                      styles.shareSecondaryText,
                      { color: copiedType === 'link' ? palette.success : palette.text },
                    ]}
                  >
                    {copiedType === 'link' ? 'Copied' : 'Copy Link'}
                  </Text>
                </Pressable>
              </View>

              <Pressable
                onPress={handleRotateCode}
                disabled={rotating}
                style={styles.rotateBtn}
              >
                <Ionicons name="refresh-outline" size={14} color={palette.textTertiary} />
                <Text style={[styles.rotateText, { color: palette.textTertiary }]}>
                  {rotating ? 'Generating...' : 'Regenerate invite code'}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Space Name */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: palette.textSecondary }]}>SPACE NAME</Text>
            <View style={styles.renameRow}>
              <TextInput
                value={spaceName}
                onChangeText={setSpaceName}
                maxLength={48}
                placeholder="Our Countdowns"
                placeholderTextColor={palette.textTertiary}
                style={[
                  styles.renameInput,
                  {
                    backgroundColor: palette.surface,
                    borderColor: palette.border,
                    color: palette.text,
                  },
                ]}
              />
              <Pressable
                onPress={handleSaveName}
                disabled={savingName || !spaceName.trim() || spaceName.trim() === space.name}
                style={[
                  styles.renameBtn,
                  {
                    backgroundColor: palette.accent,
                    opacity:
                      savingName || !spaceName.trim() || spaceName.trim() === space.name ? 0.4 : 1,
                  },
                ]}
              >
                <Text style={styles.renameBtnText}>Save</Text>
              </Pressable>
            </View>
          </View>

          {Platform.OS === 'web' ? (
            <View
              style={[
                styles.statusCard,
                { backgroundColor: palette.surface, borderColor: palette.border, borderWidth: 1 },
              ]}
            >
              <Ionicons name="phone-portrait-outline" size={18} color={palette.accent} />
              <View style={styles.statusTextCol}>
                <Text style={[styles.statusTitle, { color: palette.text }]}>
                  Install on your iPhone
                </Text>
                <Text style={[styles.statusSubtitle, { color: palette.textSecondary }]}>
                  In Safari, tap the Share button and pick “Add to Home Screen” for a full-screen
                  app icon.
                </Text>
              </View>
            </View>
          ) : null}

          {/* Account & Cross-Device Recovery */}
          {mode === 'supabase' ? (
            <View style={styles.section}>
              <Text style={[styles.label, { color: palette.textSecondary }]}>
                ACCOUNT & RECOVERY
              </Text>
              <View
                style={[
                  styles.inviteCard,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                {userEmail && !isAnonymous ? (
                  <>
                    <View style={styles.accountRow}>
                      <Ionicons name="shield-checkmark" size={20} color={palette.success} />
                      <View style={styles.statusTextCol}>
                        <Text style={[styles.memberName, { color: palette.text }]}>
                          Protected Account
                        </Text>
                        <Text style={[styles.memberMeta, { color: palette.textSecondary }]}>
                          {userEmail}
                        </Text>
                      </View>
                    </View>

                    {!showLinkForm ? (
                      <View style={styles.inviteActions}>
                        <Pressable
                          onPress={() => {
                            setShowLinkForm(true);
                            setLinkStatus(null);
                            hapticSelection();
                          }}
                          style={[
                            styles.shareSecondaryBtn,
                            { backgroundColor: palette.surfaceMuted },
                          ]}
                        >
                          <Ionicons name="key-outline" size={17} color={palette.text} />
                          <Text style={[styles.shareSecondaryText, { color: palette.text }]}>
                            Set Password
                          </Text>
                        </Pressable>
                        <Pressable
                          onPress={handleSignOutPress}
                          style={[
                            styles.shareSecondaryBtn,
                            { backgroundColor: palette.surfaceMuted },
                          ]}
                        >
                          <Ionicons name="log-out-outline" size={17} color={palette.text} />
                          <Text style={[styles.shareSecondaryText, { color: palette.text }]}>
                            Sign Out
                          </Text>
                        </Pressable>
                      </View>
                    ) : (
                      <View style={styles.linkForm}>
                        <TextInput
                          value={linkPassword}
                          onChangeText={setLinkPassword}
                          placeholder="New password (min 6 characters)"
                          placeholderTextColor={palette.textTertiary}
                          secureTextEntry
                          autoCapitalize="none"
                          autoCorrect={false}
                          style={[
                            styles.renameInput,
                            {
                              backgroundColor: palette.bg,
                              borderColor: palette.border,
                              color: palette.text,
                            },
                          ]}
                        />
                        <View style={styles.inviteActions}>
                          <Pressable
                            onPress={() => {
                              setShowLinkForm(false);
                              setLinkStatus(null);
                              setLinkPassword('');
                            }}
                            style={[
                              styles.shareSecondaryBtn,
                              { backgroundColor: palette.surfaceMuted },
                            ]}
                          >
                            <Text style={[styles.shareSecondaryText, { color: palette.text }]}>
                              Cancel
                            </Text>
                          </Pressable>
                          <Pressable
                            onPress={handleLinkSubmit}
                            disabled={linking}
                            style={[
                              styles.sharePrimaryBtn,
                              { backgroundColor: palette.accent, opacity: linking ? 0.65 : 1 },
                            ]}
                          >
                            <Text style={styles.sharePrimaryText}>
                              {linking ? 'Saving...' : 'Save'}
                            </Text>
                          </Pressable>
                        </View>
                      </View>
                    )}
                  </>
                ) : (
                  <>
                    <Text style={[styles.inviteHint, { color: palette.textSecondary }]}>
                      {userEmail
                        ? `Email ${userEmail} is waiting for verification or a password. Set a password below once you confirm it.`
                        : 'Link an email & password so you keep your exact space across Safari, the Home Screen app, and future phones.'}
                    </Text>

                    {!showLinkForm ? (
                      <Pressable
                        onPress={() => {
                          setShowLinkForm(true);
                          setLinkStatus(null);
                          hapticSelection();
                        }}
                        style={[styles.sharePrimaryBtn, { backgroundColor: palette.accent }]}
                      >
                        <Ionicons name="mail-outline" size={17} color="#FFFFFF" />
                        <Text style={styles.sharePrimaryText}>
                          {userEmail ? 'Set Password' : 'Link Email & Password'}
                        </Text>
                      </Pressable>
                    ) : (
                      <View style={styles.linkForm}>
                        {!userEmail ? (
                          <TextInput
                            value={linkEmail}
                            onChangeText={setLinkEmail}
                            placeholder="you@example.com"
                            placeholderTextColor={palette.textTertiary}
                            autoCapitalize="none"
                            autoCorrect={false}
                            keyboardType="email-address"
                            style={[
                              styles.renameInput,
                              {
                                backgroundColor: palette.bg,
                                borderColor: palette.border,
                                color: palette.text,
                              },
                            ]}
                          />
                        ) : null}
                        <TextInput
                          value={linkPassword}
                          onChangeText={setLinkPassword}
                          placeholder="Password (min 6 characters)"
                          placeholderTextColor={palette.textTertiary}
                          secureTextEntry
                          autoCapitalize="none"
                          autoCorrect={false}
                          style={[
                            styles.renameInput,
                            {
                              backgroundColor: palette.bg,
                              borderColor: palette.border,
                              color: palette.text,
                            },
                          ]}
                        />
                        <View style={styles.inviteActions}>
                          <Pressable
                            onPress={() => {
                              setShowLinkForm(false);
                              setLinkStatus(null);
                            }}
                            style={[
                              styles.shareSecondaryBtn,
                              { backgroundColor: palette.surfaceMuted },
                            ]}
                          >
                            <Text style={[styles.shareSecondaryText, { color: palette.text }]}>
                              Cancel
                            </Text>
                          </Pressable>
                          <Pressable
                            onPress={handleLinkSubmit}
                            disabled={linking}
                            style={[
                              styles.sharePrimaryBtn,
                              { backgroundColor: palette.accent, opacity: linking ? 0.65 : 1 },
                            ]}
                          >
                            <Text style={styles.sharePrimaryText}>
                              {linking ? 'Saving...' : 'Save'}
                            </Text>
                          </Pressable>
                        </View>
                      </View>
                    )}
                  </>
                )}

                {linkStatus ? (
                  <View
                    style={[
                      styles.statusCard,
                      {
                        backgroundColor:
                          linkStatus.kind === 'success'
                            ? palette.successSoft
                            : palette.dangerSoft,
                      },
                    ]}
                  >
                    <Ionicons
                      name={
                        linkStatus.kind === 'success'
                          ? 'checkmark-circle-outline'
                          : 'alert-circle-outline'
                      }
                      size={16}
                      color={linkStatus.kind === 'success' ? palette.success : palette.danger}
                    />
                    <Text
                      style={[
                        styles.statusSubtitle,
                        {
                          color:
                            linkStatus.kind === 'success' ? palette.success : palette.danger,
                          flex: 1,
                        },
                      ]}
                    >
                      {linkStatus.text}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          ) : null}

          {/* Leave Space */}
          <Pressable
            onPress={handleLeave}
            style={[styles.leaveBtn, { backgroundColor: palette.dangerSoft }]}
          >
            <Ionicons name="exit-outline" size={18} color={palette.danger} />
            <Text style={[styles.leaveText, { color: palette.danger }]}>Leave Shared Space</Text>
          </Pressable>
        </ScrollView>
      </View>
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
  headerSpacer: {
    width: 52,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  doneBtn: {
    width: 52,
    alignItems: 'flex-end',
  },
  doneText: {
    fontSize: 16,
    fontWeight: '700',
  },
  content: {
    padding: 20,
    paddingBottom: 48,
    gap: 22,
  },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderRadius: 16,
  },
  statusTextCol: {
    flex: 1,
    gap: 2,
  },
  statusTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  statusSubtitle: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  section: {
    gap: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginLeft: 4,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '800',
  },
  memberInfo: {
    flex: 1,
    gap: 1,
  },
  memberName: {
    fontSize: 15.5,
    fontWeight: '700',
  },
  memberMeta: {
    fontSize: 12.5,
  },
  onlineDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  simBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  simBtnText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  inviteCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  inviteHint: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  codeBox: {
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  codeText: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 3.5,
    fontVariant: ['tabular-nums'],
  },
  codeCopyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  codeCopyText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  linkPreview: {
    fontSize: 12.5,
    textAlign: 'center',
  },
  inviteActions: {
    flexDirection: 'row',
    gap: 10,
  },
  sharePrimaryBtn: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  sharePrimaryText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  shareSecondaryBtn: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  shareSecondaryText: {
    fontSize: 15,
    fontWeight: '700',
  },
  rotateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingTop: 2,
  },
  rotateText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  renameRow: {
    flexDirection: 'row',
    gap: 10,
  },
  renameInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15.5,
    fontWeight: '600',
  },
  renameBtn: {
    borderRadius: 14,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  renameBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  leaveBtn: {
    marginTop: 6,
    borderRadius: 16,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  leaveText: {
    fontSize: 15.5,
    fontWeight: '700',
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  linkForm: {
    gap: 10,
  },
});
