import { View, Text } from "react-native";
import { Users } from "lucide-react-native";
import { useHouseQuestSignal } from "@/lib/queries/formation";
import { colors } from "@/theme/colors";

// A gentle, aggregate house signal on a House Quest card: how many of the
// member's own housemates have taken part. Belonging, not ranking — it shows a
// count and a soft bar, never names, never other houses. Renders nothing when
// there is no signal to show (e.g. the backend function is not yet deployed).
export function HouseQuestSignal({ campaignId }: { campaignId: string }) {
  const { data } = useHouseQuestSignal(campaignId);
  if (!data || data.members <= 0) return null;

  const { houseName, completed, members } = data;
  const fraction = Math.max(0, Math.min(1, completed / members));

  return (
    <View className="mt-4 rounded-xl bg-surface2 px-4 py-3">
      <View className="flex-row items-center gap-2">
        <Users color={colors.copperDeep} size={14} strokeWidth={2} />
        <Text className="flex-1 font-sans-medium text-[12.5px] text-ink-soft">
          {houseName} · {completed} of {members} housemates
        </Text>
      </View>
      <View className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-rule">
        <View
          className="h-1.5 rounded-full bg-copper"
          style={{ width: `${fraction * 100}%` }}
        />
      </View>
      <Text className="mt-2 text-[11px] leading-4 text-ink-mute">
        Your house, walking together. No rankings here, only the joy of not
        going alone.
      </Text>
    </View>
  );
}
