import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  AppSessionState,
  Countdown,
  CountdownInput,
  CoupleSpace,
  SpaceMember,
} from '../types';
import { normalizeInviteCode } from '../utils/invite';
import {
  demoCreateCountdown,
  demoCreateSpace,
  demoDeleteCountdown,
  demoJoinSpace,
  demoLeaveSpace,
  demoRegenerateInviteCode,
  demoRenameSpace,
  demoSimulatePartnerJoin,
  demoUpdateCountdown,
  loadDemoState,
} from './demoStore';

function friendlyError(err: unknown): Error {
  if (err instanceof Error) return err;
  if (typeof err === 'object' && err !== null && 'message' in err) {
    return new Error(String((err as { message: unknown }).message));
  }
  return new Error('Something went wrong. Please try again.');
}

async function ensureSupabaseUser(): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
  if (sessionErr) throw friendlyError(sessionErr);
  if (sessionData.session?.user) {
    return sessionData.session.user.id;
  }

  const { data: authData, error: authErr } = await supabase.auth.signInAnonymously();
  if (authErr || !authData.user) {
    throw new Error(
      authErr?.message?.includes('Anonymous')
        ? 'Please enable Anonymous Sign-Ins in Supabase Dashboard -> Authentication -> Providers.'
        : authErr?.message || 'Unable to start a session.',
    );
  }
  return authData.user.id;
}

export async function bootstrapSession(): Promise<AppSessionState> {
  if (!isSupabaseConfigured || !supabase) {
    const demo = await loadDemoState();
    return {
      mode: 'demo',
      userId: demo.userId,
      displayName: demo.displayName,
      space: demo.space,
      members: demo.members,
      countdowns: demo.countdowns,
    };
  }

  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user?.id;

  if (!userId) {
    return {
      mode: 'supabase',
      userId: '',
      displayName: '',
      space: null,
      members: [],
      countdowns: [],
    };
  }

  const { data: membership, error: memberErr } = await supabase
    .from('space_members')
    .select('space_id, display_name')
    .eq('user_id', userId)
    .order('joined_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (memberErr || !membership) {
    return {
      mode: 'supabase',
      userId,
      displayName: '',
      space: null,
      members: [],
      countdowns: [],
    };
  }

  const bundle = await fetchSpaceBundle(membership.space_id);
  return {
    mode: 'supabase',
    userId,
    displayName: membership.display_name,
    space: bundle.space,
    members: bundle.members,
    countdowns: bundle.countdowns,
  };
}

export async function fetchSpaceBundle(spaceId: string): Promise<{
  space: CoupleSpace | null;
  members: SpaceMember[];
  countdowns: Countdown[];
}> {
  if (!isSupabaseConfigured || !supabase) {
    const demo = await loadDemoState();
    return {
      space: demo.space,
      members: demo.members,
      countdowns: demo.countdowns,
    };
  }

  const [spaceRes, membersRes, countdownsRes] = await Promise.all([
    supabase.from('spaces').select('*').eq('id', spaceId).maybeSingle(),
    supabase
      .from('space_members')
      .select('*')
      .eq('space_id', spaceId)
      .order('joined_at', { ascending: true }),
    supabase
      .from('countdowns')
      .select('*')
      .eq('space_id', spaceId)
      .order('target_date', { ascending: true }),
  ]);

  if (spaceRes.error) throw friendlyError(spaceRes.error);
  if (membersRes.error) throw friendlyError(membersRes.error);
  if (countdownsRes.error) throw friendlyError(countdownsRes.error);

  return {
    space: (spaceRes.data as CoupleSpace | null) ?? null,
    members: (membersRes.data as SpaceMember[]) ?? [],
    countdowns: (countdownsRes.data as Countdown[]) ?? [],
  };
}

export async function createCoupleSpace(
  displayName: string,
  spaceName?: string,
): Promise<AppSessionState> {
  const cleanName = displayName.trim();
  if (!cleanName) throw new Error('Please enter your name.');

  if (!isSupabaseConfigured || !supabase) {
    const next = await demoCreateSpace(cleanName, spaceName);
    return { mode: 'demo', ...next };
  }

  const userId = await ensureSupabaseUser();
  const { data: space, error } = await supabase.rpc('create_couple_space', {
    p_display_name: cleanName,
    p_space_name: spaceName?.trim() || null,
  });

  if (error || !space) throw friendlyError(error);
  const createdSpace = space as CoupleSpace;
  const bundle = await fetchSpaceBundle(createdSpace.id);

  return {
    mode: 'supabase',
    userId,
    displayName: cleanName,
    space: bundle.space ?? createdSpace,
    members: bundle.members,
    countdowns: bundle.countdowns,
  };
}

export async function joinCoupleSpace(
  inviteCode: string,
  displayName: string,
): Promise<AppSessionState> {
  const cleanName = displayName.trim();
  const cleanCode = normalizeInviteCode(inviteCode);

  if (!cleanName) throw new Error('Please enter your name.');
  if (cleanCode.length !== 6) throw new Error('Enter the 6-character invite code.');

  if (!isSupabaseConfigured || !supabase) {
    const next = await demoJoinSpace(cleanCode, cleanName);
    return { mode: 'demo', ...next };
  }

  const userId = await ensureSupabaseUser();
  const { data: space, error } = await supabase.rpc('join_space_by_code', {
    p_invite_code: cleanCode,
    p_display_name: cleanName,
  });

  if (error || !space) throw friendlyError(error);
  const joinedSpace = space as CoupleSpace;
  const bundle = await fetchSpaceBundle(joinedSpace.id);

  return {
    mode: 'supabase',
    userId,
    displayName: cleanName,
    space: bundle.space ?? joinedSpace,
    members: bundle.members,
    countdowns: bundle.countdowns,
  };
}

export async function createCountdown(
  spaceId: string,
  userId: string,
  displayName: string,
  input: CountdownInput,
): Promise<Countdown> {
  if (!isSupabaseConfigured || !supabase) {
    return demoCreateCountdown(input);
  }

  const { data, error } = await supabase
    .from('countdowns')
    .insert({
      space_id: spaceId,
      title: input.title.trim(),
      target_date: input.target_date,
      is_all_day: input.is_all_day,
      emoji: input.emoji,
      theme_id: input.theme_id,
      note: input.note?.trim() || null,
      is_pinned: input.is_pinned,
      created_by: userId,
      created_by_name: displayName,
    })
    .select('*')
    .single();

  if (error || !data) throw friendlyError(error);
  return data as Countdown;
}

export async function updateCountdown(
  id: string,
  input: Partial<CountdownInput>,
): Promise<Countdown[]> {
  if (!isSupabaseConfigured || !supabase) {
    return demoUpdateCountdown(id, input);
  }

  const payload: Record<string, unknown> = {};
  if (input.title !== undefined) payload.title = input.title.trim();
  if (input.target_date !== undefined) payload.target_date = input.target_date;
  if (input.is_all_day !== undefined) payload.is_all_day = input.is_all_day;
  if (input.emoji !== undefined) payload.emoji = input.emoji;
  if (input.theme_id !== undefined) payload.theme_id = input.theme_id;
  if (input.note !== undefined) payload.note = input.note?.trim() || null;
  if (input.is_pinned !== undefined) payload.is_pinned = input.is_pinned;

  const { data, error } = await supabase
    .from('countdowns')
    .update(payload)
    .eq('id', id)
    .select('space_id')
    .single();

  if (error || !data) throw friendlyError(error);
  const bundle = await fetchSpaceBundle(data.space_id as string);
  return bundle.countdowns;
}

export async function deleteCountdown(id: string, spaceId: string): Promise<Countdown[]> {
  if (!isSupabaseConfigured || !supabase) {
    return demoDeleteCountdown(id);
  }

  const { error } = await supabase.from('countdowns').delete().eq('id', id);
  if (error) throw friendlyError(error);
  const bundle = await fetchSpaceBundle(spaceId);
  return bundle.countdowns;
}

export async function renameSpace(spaceId: string, name: string): Promise<CoupleSpace> {
  const clean = name.trim();
  if (!clean) throw new Error('Space name cannot be empty.');

  if (!isSupabaseConfigured || !supabase) {
    return demoRenameSpace(clean);
  }

  const { data, error } = await supabase
    .from('spaces')
    .update({ name: clean })
    .eq('id', spaceId)
    .select('*')
    .single();

  if (error || !data) throw friendlyError(error);
  return data as CoupleSpace;
}

export async function regenerateInviteCode(spaceId: string): Promise<string> {
  if (!isSupabaseConfigured || !supabase) {
    return demoRegenerateInviteCode();
  }

  const { data, error } = await supabase.rpc('regenerate_invite_code', {
    p_space_id: spaceId,
  });

  if (error || !data) throw friendlyError(error);
  return data as string;
}

export async function leaveSpace(spaceId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    await demoLeaveSpace();
    return;
  }

  const { error } = await supabase.rpc('leave_space', {
    p_space_id: spaceId,
  });
  if (error) throw friendlyError(error);
}

export async function simulatePartnerJoinInDemo(): Promise<SpaceMember[]> {
  return demoSimulatePartnerJoin('Maya');
}

export function subscribeToSpace(
  spaceId: string,
  onRefresh: () => void,
): () => void {
  if (!isSupabaseConfigured || !supabase) {
    return () => {};
  }

  const client = supabase;
  const channel = client
    .channel(`space-sync:${spaceId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'countdowns',
        filter: `space_id=eq.${spaceId}`,
      },
      onRefresh,
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'space_members',
        filter: `space_id=eq.${spaceId}`,
      },
      onRefresh,
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'spaces',
        filter: `id=eq.${spaceId}`,
      },
      onRefresh,
    )
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}
