import type { DevotionalSeries } from "@/lib/database.types";

// The discipleship path. Each stage pulls in one or more of the parish's
// existing devotional series, matched by a distinctive lowercase fragment of
// the series title (so odd casing/punctuation in the data still matches). To
// reorder the journey or move a series between stages, edit only this list.
export type PathStageDef = {
  key: string;
  name: string;
  intent: string;
  seriesMatch: string[];
};

export const FORMATION_PATH: PathStageDef[] = [
  {
    key: "first_steps",
    name: "First steps",
    intent: "Who you are in Christ, and the first daily habit of meeting Him.",
    seriesMatch: ["in him"],
  },
  {
    key: "rooted",
    name: "Rooted",
    intent: "Reading the Word for yourself, and learning to pray.",
    seriesMatch: ["school of the word", "school of prayer"],
  },
  {
    key: "growing",
    name: "Growing",
    intent: "Faith, the Spirit's power, and the culture of the Kingdom.",
    seriesMatch: [
      "school of faith",
      "power of the holy spirit",
      "kingdom culture",
    ],
  },
  {
    key: "multiplying",
    name: "Multiplying",
    intent: "Living sent — an ambassador who brings others to Christ.",
    seriesMatch: ["sent"],
  },
];

export type PathStage = PathStageDef & {
  index: number;
  series: DevotionalSeries[];
};

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

// Groups the parish's series into the configured stages. A series that matches
// no stage (e.g. an empty or mistitled one) is simply left out of the path and
// stays reachable through the ordinary devotionals browser.
export function buildPathStages(all: DevotionalSeries[] | undefined): PathStage[] {
  const series = all ?? [];
  return FORMATION_PATH.map((stage, i) => {
    const matched: DevotionalSeries[] = [];
    for (const fragment of stage.seriesMatch) {
      const found = series.find(
        (s) => norm(s.title).includes(fragment) && !matched.includes(s)
      );
      if (found) matched.push(found);
    }
    return { ...stage, index: i + 1, series: matched };
  });
}
