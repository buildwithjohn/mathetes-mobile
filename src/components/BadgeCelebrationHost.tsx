import { useEffect, useRef, useState } from "react";
import { useMyFormationBadges, type EarnedFormationBadge } from "@/lib/queries/formation";
import { BadgeCelebration } from "@/components/BadgeCelebration";

// Watches the earned-badge list app-wide and celebrates any badge that appears
// after the first successful load. The initial set is taken as the baseline and
// never celebrated, so opening the app with existing badges stays calm — only
// a badge earned during this session (e.g. right after reading the Word) gets a
// moment. Several earned at once are shown one after another.
export function BadgeCelebrationHost() {
  const { data: badges } = useMyFormationBadges();
  const seen = useRef<Set<string> | null>(null);
  const [queue, setQueue] = useState<EarnedFormationBadge[]>([]);

  useEffect(() => {
    if (!badges) return;
    if (seen.current === null) {
      seen.current = new Set(badges.map((b) => b.key));
      return;
    }
    const fresh = badges.filter((b) => !seen.current!.has(b.key));
    if (fresh.length === 0) return;
    fresh.forEach((b) => seen.current!.add(b.key));
    setQueue((q) => [...q, ...fresh]);
  }, [badges]);

  return (
    <BadgeCelebration
      badge={queue[0] ?? null}
      onDismiss={() => setQueue((q) => q.slice(1))}
    />
  );
}
