import { useEffect } from "react";
import { Modal, View, Text } from "react-native";
import Animated, { FadeIn, FadeOut, ZoomIn } from "react-native-reanimated";
import {
  type LucideIcon,
  Award,
  Sunrise,
  Heart,
  Map as MapIcon,
  Hand,
  Send,
  Users,
  CalendarCheck,
  Sparkles,
} from "lucide-react-native";
import { PressableScale } from "@/components/PressableScale";
import { Ring } from "@/components/Ring";
import { haptic } from "@/utils/haptics";
import { colors } from "@/theme/colors";
import type { EarnedFormationBadge } from "@/lib/queries/formation";

// The seed stores a short icon name per badge; map it to a real glyph. Unknown
// names fall back to a general award mark so a new badge never renders blank.
const ICONS: Record<string, LucideIcon> = {
  sunrise: Sunrise,
  heart: Heart,
  map: MapIcon,
  hands: Hand,
  send: Send,
  people: Users,
  calendar: CalendarCheck,
};

type Props = {
  badge: EarnedFormationBadge | null;
  onDismiss: () => void;
};

// A reverent, one-at-a-time "moment" when a formation badge is earned. Warm and
// quiet by design, not an arcade pop: the milestone is between the member and
// God, never a score or a ranking.
export function BadgeCelebration({ badge, onDismiss }: Props) {
  useEffect(() => {
    if (badge) haptic("success");
  }, [badge?.key]);

  if (!badge) return null;
  const Icon = ICONS[badge.icon] ?? Award;

  return (
    <Modal transparent visible animationType="none" onRequestClose={onDismiss}>
      <Animated.View
        entering={FadeIn.duration(260)}
        exiting={FadeOut.duration(200)}
        className="flex-1 items-center justify-center bg-ink/70 px-8"
      >
        <Animated.View
          entering={ZoomIn.springify().damping(14).mass(0.8)}
          className="w-full max-w-[360px] items-center rounded-[28px] bg-parchment px-7 py-9"
        >
          <Text
            className="font-sans-semibold text-[11px] uppercase text-copper-deep"
            style={{ letterSpacing: 2 }}
          >
            A milestone
          </Text>

          {/* Icon in a full ring, with a soft sparkle flourish */}
          <View className="mt-6 items-center justify-center">
            <Ring size={96} stroke={3} value={1} color={colors.copper}>
              <View className="h-[70px] w-[70px] items-center justify-center rounded-full bg-copper/10">
                <Icon color={colors.copper} size={34} strokeWidth={1.7} />
              </View>
            </Ring>
            <Animated.View
              entering={ZoomIn.delay(260).springify().damping(10)}
              className="absolute -right-1 -top-1"
            >
              <Sparkles color={colors.copper} size={22} strokeWidth={1.8} />
            </Animated.View>
          </View>

          <Text className="mt-6 text-center font-display text-[27px] leading-[32px] text-ink">
            {badge.title}
          </Text>
          <Text className="mt-2.5 text-center text-[14px] leading-[20px] text-ink-soft">
            {badge.description}
          </Text>

          <Text className="mt-5 text-center font-display-italic text-[15px] leading-[22px] text-ink-mute">
            Well done. Keep returning to Him.
          </Text>

          <PressableScale
            haptic="medium"
            onPress={onDismiss}
            className="mt-7 w-full items-center rounded-full bg-ink py-3.5"
          >
            <Text className="font-sans-semibold text-[15px] text-parchment">Amen</Text>
          </PressableScale>

          <Text className="mt-4 text-center text-[11px] leading-4 text-ink-mute">
            Yours alone. Celebrate the return, not the comparison.
          </Text>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}
