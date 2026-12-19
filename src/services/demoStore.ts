import AsyncStorage from '@react-native-async-storage/async-storage';
import { Countdown, CountdownInput, CoupleSpace, SpaceMember } from '../types';
import { generateLocalInviteCode, normalizeInviteCode } from '../utils/invite';

const STORAGE_KEY = '@till_then/demo_state_v1';

interface DemoPersistedState {
  userId: string;
  displayName: string;
  space: CoupleSpace | null;
  members: SpaceMember[];
  countdowns: Countdown[];
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function futureIso(daysFromNow: number, hour = 18, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function pastIso(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(12, 0, 0, 0);
  return d.toISOString();
}

function buildSeedCountdowns(spaceId: string, userId: string, displayName: string): Countdown[] {
  const now = new Date().toISOString();
  return [
    {
      id: makeId('cd'),
      space_id: spaceId,
      title: 'Weekend Coast Trip',
      target_date: futureIso(18, 9, 0),
      is_all_day: true,
      emoji: '🏖️',
      theme_id: 'ocean',
      note: 'Packing the polaroid camera and playlists.',
      is_pinned: true,
      created_by: userId,
      created_by_name: displayName,
      created_at: now,
      updated_at: now,
    },
    {
      id: makeId('cd'),
      space_id: spaceId,
      title: 'Our Anniversary Dinner',
      target_date: futureIso(42, 19, 30),
      is_all_day: false,
      emoji: '🍷',
      theme_id: 'sunset',
      note: 'Table at the rooftop Italian spot.',
      is_pinned: false,
      created_by: userId,
      created_by_name: displayName,
      created_at: now,
      updated_at: now,
    },
    {
      id: makeId('cd'),
      space_id: spaceId,
      title: 'Kyoto Flight',
      target_date: futureIso(94, 11, 15),
      is_all_day: false,
      emoji: '✈️',
      theme_id: 'rose',
      note: 'Cherry blossoms & ramen stops.',
      is_pinned: false,
      created_by: userId,
      created_by_name: displayName,
      created_at: now,
      updated_at: now,
    },
    {
      id: makeId('cd'),
      space_id: spaceId,
      title: 'First Road Trip',
      target_date: pastIso(63),
      is_all_day: true,
      emoji: '🚗',
      theme_id: 'sage',
      note: 'Still thinking about that roadside bakery.',
      is_pinned: false,
      created_by: userId,
      created_by_name: displayName,
      created_at: now,
      updated_at: now,
    },
  ];
}

export async function loadDemoState(): Promise<DemoPersistedState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as DemoPersistedState;
    }
  } catch {
    // Ignore corrupt cache and re-initialize
  }

  const initial: DemoPersistedState = {
    userId: makeId('demo_user'),
    displayName: '',
    space: null,
    members: [],
    countdowns: [],
  };
  await saveDemoState(initial);
  return initial;
}

async function saveDemoState(state: DemoPersistedState): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export async function demoCreateSpace(displayName: string, spaceName?: string) {
  const current = await loadDemoState();
  const cleanName = displayName.trim();
  const now = new Date().toISOString();
  const space: CoupleSpace = {
    id: makeId('demo_space'),
    name: spaceName?.trim() || `${cleanName}'s Space`,
    invite_code: generateLocalInviteCode(),
    created_by: current.userId,
    created_at: now,
    updated_at: now,
  };
  const me: SpaceMember = {
    space_id: space.id,
    user_id: current.userId,
    display_name: cleanName,
    joined_at: now,
  };
  const next: DemoPersistedState = {
    ...current,
    displayName: cleanName,
    space,
    members: [me],
    countdowns: buildSeedCountdowns(space.id, current.userId, cleanName),
  };
  await saveDemoState(next);
  return next;
}

export async function demoJoinSpace(inviteCode: string, displayName: string) {
  const current = await loadDemoState();
  const cleanCode = normalizeInviteCode(inviteCode);
  if (cleanCode.length !== 6) {
    throw new Error('Invite code must be 6 characters.');
  }
  const cleanName = displayName.trim();
  const now = new Date().toISOString();
  const space: CoupleSpace = {
    id: makeId('demo_space'),
    name: `Alex & ${cleanName}`,
    invite_code: cleanCode,
    created_by: 'demo_partner',
    created_at: now,
    updated_at: now,
  };
  const partner: SpaceMember = {
    space_id: space.id,
    user_id: 'demo_partner',
    display_name: 'Alex',
    joined_at: new Date(Date.now() - 3600 * 1000).toISOString(),
  };
  const me: SpaceMember = {
    space_id: space.id,
    user_id: current.userId,
    display_name: cleanName,
    joined_at: now,
  };
  const next: DemoPersistedState = {
    ...current,
    displayName: cleanName,
    space,
    members: [partner, me],
    countdowns: buildSeedCountdowns(space.id, 'demo_partner', 'Alex'),
  };
  await saveDemoState(next);
  return next;
}

export async function demoCreateCountdown(input: CountdownInput): Promise<Countdown> {
  const current = await loadDemoState();
  if (!current.space) throw new Error('No active space found.');
  const now = new Date().toISOString();
  const newItem: Countdown = {
    id: makeId('cd'),
    space_id: current.space.id,
    title: input.title.trim(),
    target_date: input.target_date,
    is_all_day: input.is_all_day,
    emoji: input.emoji,
    theme_id: input.theme_id,
    note: input.note?.trim() || null,
    is_pinned: input.is_pinned,
    created_by: current.userId,
    created_by_name: current.displayName || 'You',
    created_at: now,
    updated_at: now,
  };

  const countdowns = current.countdowns.map((item) =>
    input.is_pinned ? { ...item, is_pinned: false } : item,
  );
  countdowns.push(newItem);

  await saveDemoState({ ...current, countdowns });
  return newItem;
}

export async function demoUpdateCountdown(id: string, input: Partial<CountdownInput>): Promise<Countdown[]> {
  const current = await loadDemoState();
  const now = new Date().toISOString();
  const countdowns = current.countdowns.map((item) => {
    if (item.id === id) {
      return {
        ...item,
        ...input,
        title: input.title !== undefined ? input.title.trim() : item.title,
        note: input.note !== undefined ? input.note?.trim() || null : item.note,
        updated_at: now,
      };
    }
    if (input.is_pinned) {
      return { ...item, is_pinned: false };
    }
    return item;
  });
  await saveDemoState({ ...current, countdowns });
  return countdowns;
}

export async function demoDeleteCountdown(id: string): Promise<Countdown[]> {
  const current = await loadDemoState();
  const countdowns = current.countdowns.filter((item) => item.id !== id);
  await saveDemoState({ ...current, countdowns });
  return countdowns;
}

export async function demoRenameSpace(name: string): Promise<CoupleSpace> {
  const current = await loadDemoState();
  if (!current.space) throw new Error('No active space found.');
  const updated: CoupleSpace = {
    ...current.space,
    name: name.trim(),
    updated_at: new Date().toISOString(),
  };
  await saveDemoState({ ...current, space: updated });
  return updated;
}

export async function demoRegenerateInviteCode(): Promise<string> {
  const current = await loadDemoState();
  if (!current.space) throw new Error('No active space found.');
  const code = generateLocalInviteCode();
  const updated: CoupleSpace = {
    ...current.space,
    invite_code: code,
    updated_at: new Date().toISOString(),
  };
  await saveDemoState({ ...current, space: updated });
  return code;
}

export async function demoLeaveSpace(): Promise<void> {
  const current = await loadDemoState();
  await saveDemoState({
    ...current,
    space: null,
    members: [],
    countdowns: [],
  });
}

export async function demoSimulatePartnerJoin(partnerName = 'Maya'): Promise<SpaceMember[]> {
  const current = await loadDemoState();
  if (!current.space) return [];
  if (current.members.length >= 2) return current.members;
  const partner: SpaceMember = {
    space_id: current.space.id,
    user_id: 'demo_partner',
    display_name: partnerName,
    joined_at: new Date().toISOString(),
  };
  const members = [...current.members, partner];
  const updatedSpace: CoupleSpace = {
    ...current.space,
    name:
      current.space.name === `${current.displayName}'s Space`
        ? `${current.displayName} & ${partnerName}`
        : current.space.name,
  };
  await saveDemoState({ ...current, space: updatedSpace, members });
  return members;
}
