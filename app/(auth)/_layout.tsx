import { Stack } from "expo-router";
import { AuthGate } from "@/components/AuthGate";
import { PushManager } from "@/components/PushManager";
import { BadgeCelebrationHost } from "@/components/BadgeCelebrationHost";

export default function AuthedLayout() {
  return (
    <AuthGate>
      <PushManager />
      <BadgeCelebrationHost />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="studio" options={{ presentation: "modal" }} />
      </Stack>
    </AuthGate>
  );
}
