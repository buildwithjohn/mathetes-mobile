import { View, Text, ScrollView, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import { ChevronLeft, ChevronRight, BookOpen } from "lucide-react-native";
import { useDevotionalSeries } from "@/lib/queries/content";
import { buildPathStages } from "@/lib/formationPath";
import { PressableScale } from "@/components/PressableScale";
import { colors } from "@/theme/colors";

export default function PathScreen() {
  const router = useRouter();
  const { data: series, isLoading } = useDevotionalSeries();
  const stages = buildPathStages(series);

  return (
    <View className="flex-1 bg-parchment">
      <SafeAreaView edges={["top"]}>
        <View className="flex-row items-center gap-1 px-3 pb-1 pt-1">
          <PressableScale
            onPress={() => router.back()}
            className="h-11 w-11 items-center justify-center rounded-full"
            accessibilityLabel="Go back"
          >
            <ChevronLeft color={colors.ink} size={24} />
          </PressableScale>
        </View>
      </SafeAreaView>

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-6 pb-16"
        showsVerticalScrollIndicator={false}
      >
        {/* Intro */}
        <Text
          className="font-sans-medium text-[11px] uppercase text-copper-deep"
          style={{ letterSpacing: 1.9 }}
        >
          The way
        </Text>
        <Text className="mt-2 font-display text-[30px] leading-[36px] text-ink">
          A path, from first steps to a sent life
        </Text>
        <Text className="mt-2.5 text-[14px] leading-[21px] text-ink-mute">
          Walk it at your own pace. Begin where you are — there is no rush and no
          comparison, only the next faithful step.
        </Text>

        {isLoading ? (
          <ActivityIndicator className="mt-12 self-center" color={colors.copper} />
        ) : (
          <View className="mt-8">
            {stages.map((stage, i) => {
              const last = i === stages.length - 1;
              return (
                <Animated.View
                  key={stage.key}
                  entering={FadeInDown.delay(80 + i * 90).duration(520)}
                  className="flex-row"
                >
                  {/* Journey rail: number + connector */}
                  <View className="items-center" style={{ width: 38 }}>
                    <View
                      className={`h-9 w-9 items-center justify-center rounded-full ${
                        stage.index === 1 ? "bg-copper" : "border border-rule bg-paper"
                      }`}
                    >
                      <Text
                        className={`font-display text-[16px] ${
                          stage.index === 1 ? "text-parchment" : "text-ink-mute"
                        }`}
                      >
                        {stage.index}
                      </Text>
                    </View>
                    {!last ? <View className="mt-1 w-px flex-1 bg-rule" /> : null}
                  </View>

                  {/* Stage card */}
                  <View className="flex-1 pb-8 pl-3.5">
                    <View className="flex-row items-center gap-2.5">
                      <Text className="font-display text-[22px] text-ink">
                        {stage.name}
                      </Text>
                      {stage.index === 1 ? (
                        <View className="rounded-full bg-copper/10 px-2.5 py-1">
                          <Text className="font-sans-semibold text-[10.5px] uppercase text-copper-deep" style={{ letterSpacing: 0.8 }}>
                            Start here
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text className="mt-1 text-[13px] leading-[19px] text-ink-mute">
                      {stage.intent}
                    </Text>

                    <View className="mt-3.5 gap-2">
                      {stage.series.length === 0 ? (
                        <Text className="text-[13px] italic text-ink-mute">
                          Coming soon.
                        </Text>
                      ) : (
                        stage.series.map((s) => (
                          <PressableScale
                            key={s.id}
                            haptic="light"
                            scaleTo={0.99}
                            onPress={() => router.push(`/series/${s.id}`)}
                            className="flex-row items-center gap-3 rounded-2xl border border-rule bg-paper px-4 py-3.5"
                          >
                            <View className="h-9 w-9 items-center justify-center rounded-full bg-surface2">
                              <BookOpen color={colors.copperDeep} size={16} strokeWidth={1.8} />
                            </View>
                            <View className="flex-1">
                              <Text className="font-sans-medium text-[14.5px] text-ink" numberOfLines={2}>
                                {s.title}
                              </Text>
                              {s.total_days ? (
                                <Text className="mt-0.5 text-[12px] text-ink-mute">
                                  {s.total_days} days
                                </Text>
                              ) : null}
                            </View>
                            <ChevronRight color={colors.inkMute} size={17} strokeWidth={1.6} />
                          </PressableScale>
                        ))
                      )}
                    </View>
                  </View>
                </Animated.View>
              );
            })}
          </View>
        )}

        <Text className="mt-4 px-3 text-center font-display-italic text-[14px] leading-[21px] text-ink-mute">
          "Teaching them to observe all things." The goal was never a finish line,
          but a life that follows.
        </Text>
      </ScrollView>
    </View>
  );
}
