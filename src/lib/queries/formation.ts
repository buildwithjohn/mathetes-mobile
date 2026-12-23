import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/stores/auth";
import { useProfile } from "@/lib/queries/profile";
import type {
  FellowshipEvent,
  FellowshipEventRsvp,
  FormationActivity,
  FormationCampaign,
  FormationCampaignCompletion,
} from "@/lib/database.types";

export const formationKeys = {
  rhythm: ["formation", "rhythm"] as const,
  campaigns: ["formation", "campaigns"] as const,
  completions: (campaignIds: string[]) => ["formation", "completions", ...campaignIds] as const,
  events: ["formation", "events"] as const,
  rsvps: (eventIds: string[]) => ["formation", "rsvps", ...eventIds] as const,
  badges: ["formation", "badges"] as const,
};

export type FormationActivityKind =
  | "word_read"
  | "devotional_read"
  | "plan_day_complete"
  | "reflection_saved"
  | "prayer_offered"
  | "verse_shared"
  | "quest_complete"
  | "mission_complete";

// Fire-and-forget formation logging. The ledger is secondary to the action the
// user just took (reading, praying, sharing), so a failure here never blocks
// them. But it is surfaced with a warning rather than silently swallowed, so a
// broken ledger is visible in logs instead of showing up as mysterious zeros.
// Returns whether the activity was recorded, so callers can refresh badges.
export async function logFormationActivity(
  kind: FormationActivityKind,
  targetKey = ""
): Promise<boolean> {
  const { error } = await supabase.rpc("record_formation_activity", {
    p_kind: kind,
    p_target_key: targetKey,
  });
  if (error) {
    console.warn(`[formation] could not log "${kind}":`, error.message);
    return false;
  }
  return true;
}

export type EarnedFormationBadge = {
  key: string;
  title: string;
  description: string;
  icon: string;
  earned_at: string;
};

export function useMyFormationBadges() {
  const authId = useAuth((s) => s.session?.user.id ?? null);
  return useQuery({
    queryKey: formationKeys.badges,
    enabled: !!authId,
    queryFn: async (): Promise<EarnedFormationBadge[]> => {
      const { data: earned, error: earnedError } = await supabase
        .from("member_badges")
        .select("badge_key, earned_at");
      if (earnedError) throw earnedError;
      if (!earned?.length) return [];

      const { data: definitions, error: definitionsError } = await supabase
        .from("formation_badges")
        .select("key, title, description, icon")
        .in("key", earned.map((item) => item.badge_key));
      if (definitionsError) throw definitionsError;

      const byKey = new Map((definitions ?? []).map((item) => [item.key, item]));
      return earned.flatMap((item) => {
        const definition = byKey.get(item.badge_key);
        return definition ? [{ ...definition, earned_at: item.earned_at }] : [];
      });
    },
  });
}

export function useRecordFormationActivity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (args: { kind: FormationActivityKind; targetKey?: string }) => {
      const { error } = await supabase.rpc("record_formation_activity", {
        p_kind: args.kind,
        p_target_key: args.targetKey ?? "",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: formationKeys.rhythm });
      queryClient.invalidateQueries({ queryKey: formationKeys.badges });
    },
  });
}

// Records that a piece of daily content was read, the first time it is opened
// this session. The RPC de-dupes per day, so re-opening the same Word or
// devotional later the same day records nothing new. This is what makes the
// "First light" badge and the daily rhythm reflect ordinary reading, not just
// plan/prayer/share actions.
export function useLogContentRead(
  kind: "word_read" | "devotional_read",
  key: string | null | undefined
) {
  const queryClient = useQueryClient();
  const loggedKey = useRef<string | null>(null);
  useEffect(() => {
    if (!key || loggedKey.current === key) return;
    loggedKey.current = key;
    void logFormationActivity(kind, key).then((recorded) => {
      if (!recorded) return;
      queryClient.invalidateQueries({ queryKey: formationKeys.rhythm });
      queryClient.invalidateQueries({ queryKey: formationKeys.badges });
    });
  }, [kind, key, queryClient]);
}

export function useFormationRhythm() {
  const authId = useAuth((s) => s.session?.user.id ?? null);
  return useQuery({
    queryKey: formationKeys.rhythm,
    enabled: !!authId,
    queryFn: async (): Promise<FormationActivity[]> => {
      const { data, error } = await supabase
        .from("formation_activities")
        .select("*")
        .order("occurred_on", { ascending: false })
        .limit(42)
        .returns<FormationActivity[]>();
      if (error) throw error;
      return data ?? [];
    },
  });
}

export type DailyStepKey = "word" | "devotional" | "reflection";

export type TodayProgress = {
  ready: boolean;
  total: number;
  doneCount: number;
  complete: boolean;
  done: Record<DailyStepKey, boolean>;
  // The most recent badge earned today, if any, to celebrate on the home screen.
  badgeToday: EarnedFormationBadge | null;
  // True for a member who has never logged any formation activity or earned any
  // badge: used to gently welcome newcomers to the start of the journey. Becomes
  // false on their first action, so the welcome self-dismisses.
  newcomer: boolean;
};

// Derives today's daily goal (read the Word, sit with the devotional, write a
// reflection) from the formation activity ledger. This is the spine of the
// home-screen daily loop. "Today" is the device's local date; the backend
// stamps occurred_on in UTC, so around local midnight a just-logged action can
// fall on the previous/next date for an hour (WAT is UTC+1) — acceptable for
// the daily card.
export function useTodayProgress(): TodayProgress {
  const rhythm = useFormationRhythm();
  const badges = useMyFormationBadges();
  const today = format(new Date(), "yyyy-MM-dd");

  const todays = (rhythm.data ?? []).filter((a) => a.occurred_on === today);
  const didKind = (kind: string) => todays.some((a) => a.kind === kind);

  const done: Record<DailyStepKey, boolean> = {
    word: didKind("word_read"),
    devotional: didKind("devotional_read"),
    reflection: didKind("reflection_saved"),
  };
  const doneCount = Object.values(done).filter(Boolean).length;
  const total = 3;

  const badgeToday =
    (badges.data ?? []).find((b) => (b.earned_at ?? "").slice(0, 10) === today) ??
    null;

  const everActive =
    (rhythm.data ?? []).length > 0 || (badges.data ?? []).length > 0;

  return {
    ready: rhythm.isSuccess,
    total,
    doneCount,
    complete: doneCount >= total,
    done,
    badgeToday,
    newcomer: rhythm.isSuccess && badges.isSuccess && !everActive,
  };
}

export type HouseQuestSignal = {
  houseName: string;
  completed: number;
  members: number;
};

// The gentle, aggregate house signal for a House Quest: how many of the
// viewer's own housemates have taken part, out of the house's active members.
// Returns null when there is nothing to show (not a house quest, no house, or
// the backend function is not yet deployed) so the UI can simply omit it.
export function useHouseQuestSignal(campaignId: string) {
  const authId = useAuth((s) => s.session?.user.id ?? null);
  return useQuery({
    queryKey: ["formation", "house-signal", campaignId],
    enabled: !!authId && !!campaignId,
    staleTime: 5 * 60 * 1000,
    retry: false,
    queryFn: async (): Promise<HouseQuestSignal | null> => {
      const { data, error } = await supabase.rpc("house_quest_signal", {
        p_campaign: campaignId,
      });
      if (error) throw error;
      const row = data?.[0];
      if (!row) return null;
      return {
        houseName: row.house_name,
        completed: row.completed,
        members: row.members,
      };
    },
  });
}

export function useFormationCampaigns() {
  const authId = useAuth((s) => s.session?.user.id ?? null);
  return useQuery({
    queryKey: formationKeys.campaigns,
    enabled: !!authId,
    queryFn: async (): Promise<FormationCampaign[]> => {
      const { data, error } = await supabase
        .from("formation_campaigns")
        .select("*")
        .eq("published", true)
        .order("starts_on", { ascending: true })
        .returns<FormationCampaign[]>();
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useMyCampaignCompletions(campaignIds: string[]) {
  const authId = useAuth((s) => s.session?.user.id ?? null);
  return useQuery({
    queryKey: formationKeys.completions(campaignIds),
    enabled: !!authId && campaignIds.length > 0,
    queryFn: async (): Promise<FormationCampaignCompletion[]> => {
      const { data, error } = await supabase
        .from("formation_campaign_completions")
        .select("*")
        .in("campaign_id", campaignIds)
        .returns<FormationCampaignCompletion[]>();
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useCompleteCampaign() {
  const queryClient = useQueryClient();
  const { data: profile } = useProfile();
  return useMutation({
    mutationFn: async (args: { campaignId: string; kind: string }) => {
      if (!profile) throw new Error("Your profile is still loading.");
      const { error } = await supabase
        .from("formation_campaign_completions")
        .upsert({ campaign_id: args.campaignId, user_id: profile.id });
      if (error) throw error;
      // Secondary: record the formation activity for the rhythm and badges.
      // Non-fatal and kind-aware — the completion above is the real action, so a
      // logging hiccup must never surface as a failed completion, and a campus
      // mission must log mission_complete (not quest_complete).
      await logFormationActivity(
        args.kind === "campus_mission" ? "mission_complete" : "quest_complete",
        args.campaignId,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["formation"] });
    },
  });
}

export function useFellowshipEvents() {
  const authId = useAuth((s) => s.session?.user.id ?? null);
  return useQuery({
    queryKey: formationKeys.events,
    enabled: !!authId,
    queryFn: async (): Promise<FellowshipEvent[]> => {
      const { data, error } = await supabase
        .from("fellowship_events")
        .select("*")
        .eq("published", true)
        .gte("starts_at", new Date().toISOString())
        .order("starts_at", { ascending: true })
        .limit(10)
        .returns<FellowshipEvent[]>();
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useMyEventRsvps(eventIds: string[]) {
  const authId = useAuth((s) => s.session?.user.id ?? null);
  return useQuery({
    queryKey: formationKeys.rsvps(eventIds),
    enabled: !!authId && eventIds.length > 0,
    queryFn: async (): Promise<FellowshipEventRsvp[]> => {
      const { data, error } = await supabase
        .from("fellowship_event_rsvps")
        .select("*")
        .in("event_id", eventIds)
        .returns<FellowshipEventRsvp[]>();
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useSetEventRsvp() {
  const queryClient = useQueryClient();
  const { data: profile } = useProfile();
  return useMutation({
    mutationFn: async (args: { eventId: string; response: "going" | "interested" | "not_going" }) => {
      if (!profile) throw new Error("Your profile is still loading.");
      const { error } = await supabase
        .from("fellowship_event_rsvps")
        .upsert({ event_id: args.eventId, user_id: profile.id, response: args.response });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["formation", "rsvps"] });
    },
  });
}
