import { View, Text } from "react-native";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import {
  type LucideIcon,
  Check,
  ChevronRight,
  Sparkles,
} from "lucide-react-native";
import { Ring } from "@/components/Ring";
import { PressableScale } from "@/components/PressableScale";
import { colors } from "@/theme/colors";

export type DailyStep = {
  key: string;
  label: string;
  hint: string;
  done: boolean;
  onPress: () => void;
  Icon: LucideIcon;
};

type Props = {
  doneCount: number;
  total: number;
  complete: boolean;
  steps: DailyStep[];
  // Title of a badge earned today, surfaced as a small celebratory chip.
  badgeTitle?: string | null;
  // One-shot flag set when the day has just been completed this session.
  celebrate?: boolean;
};

// The home-screen daily loop: one clear goal (read the Word, sit with the
// devotional, write a reflection), a progress ring, and a warm complete state.
// Deliberately no score, rank, or comparison — only the person's own rhythm.
export function DailyGoalCard({
  doneCount,
  total,
  complete,
  steps,
  badgeTitle,
  celebrate = false,
}: Props) {
  const fraction = total > 0 ? doneCount / total : 0;

  return (
    <Animated.View
      entering={FadeIn.duration(420)}
      className={`rounded-2xl border px-5 py-5 ${
        complete ? "border-copper/30 bg-copper/5" : "border-rule bg-paper"
      }`}
    >
      {/* Header: progress ring + state copy */}
      <View className="flex-row items-center gap-4">
        <Ring size={56} stroke={4} value={fraction} color={colors.copper}>
          {complete ? (
            <Animated.View entering={ZoomIn.springify().damping(12)}>
              <Check color={colors.copper} size={24} strokeWidth={2.4} />
            </Animated.View>
          ) : (
            <Text
              className="font-display text-[19px] text-ink"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {doneCount}
              <Text className="text-ink-mute">/{total}</Text>
            </Text>
          )}
        </Ring>

        <View className="flex-1">
          <Text className="font-sans-medium text-[11px] uppercase text-ink-mute" style={{ letterSpacing: 1.6 }}>
            Your rhythm today
          </Text>
          <Text className="mt-0.5 font-display text-[20px] leading-[25px] text-ink">
            {complete
              ? "Today, complete"
              : doneCount === 0
                ? "Begin with the Word"
                : `${total - doneCount} to go`}
          </Text>
        </View>

        {celebrate ? (
          <Animated.View entering={ZoomIn.springify().damping(10)}>
            <Sparkles color={colors.copper} size={22} strokeWidth={1.8} />
          </Animated.View>
        ) : null}
      </View>

      {/* When complete, a quiet line rather than more to-dos */}
      {complete ? (
        <Text className="mt-4 font-display-italic text-[15px] leading-[22px] text-ink-soft">
          His mercies are new every morning. Rest in what you have sown today.
        </Text>
      ) : (
        <View className="mt-4 gap-1.5">
          {steps.map((step) => (
            <PressableScale
              key={step.key}
              haptic="light"
              scaleTo={0.99}
              onPress={step.onPress}
              className="flex-row items-center gap-3.5 rounded-xl px-1.5 py-2"
            >
              {step.done ? (
                <View className="h-7 w-7 items-center justify-center rounded-full bg-copper">
                  <Check color={colors.parchment} size={16} strokeWidth={2.6} />
                </View>
              ) : (
                <View className="h-7 w-7 items-center justify-center rounded-full border border-rule">
                  <step.Icon color={colors.inkMute} size={15} strokeWidth={1.8} />
                </View>
              )}
              <View className="flex-1">
                <Text
                  className={`font-sans-medium text-[15px] ${
                    step.done ? "text-ink-mute line-through" : "text-ink"
                  }`}
                >
                  {step.label}
                </Text>
                {!step.done ? (
                  <Text className="mt-0.5 text-[12.5px] text-ink-mute">{step.hint}</Text>
                ) : null}
              </View>
              {!step.done ? (
                <ChevronRight color={colors.inkMute} size={17} strokeWidth={1.6} />
              ) : null}
            </PressableScale>
          ))}
        </View>
      )}

      {/* A badge earned today, celebrated gently */}
      {badgeTitle ? (
        <Animated.View
          entering={FadeIn.delay(200)}
          className="mt-4 flex-row items-center gap-2 self-start rounded-full border border-copper/30 bg-copper/5 px-3 py-1.5"
        >
          <Sparkles color={colors.copper} size={14} strokeWidth={2} />
          <Text className="font-sans-medium text-[12.5px] text-copper-deep">
            New badge · {badgeTitle}
          </Text>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}
