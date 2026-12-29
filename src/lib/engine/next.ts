import type { RoundResult, Scenario, Tactic } from "@/lib/types";

const WEAKNESS_WINDOW = 10;
const COMPASS_WINDOW = 5;
/** A genuine contact turns up at least once in every run of this many rounds, plus one. */
const GENUINE_WINDOW = 2;
/** A genuine twin played this recently gives way to another genuine contact. */
const TWIN_WINDOW = 5;

/**
 * The tactic missed in the largest share of recent rounds that used it, or null.
 * Ties go to the one missed most recently, then the one missed more often.
 */
export function weakestTactic(history: RoundResult[]): Tactic | null {
  const stats = new Map<Tactic, { seen: number; missed: number; lastMissed: number }>();
  history.slice(-WEAKNESS_WINDOW).forEach((round, index) => {
    for (const tactic of round.seen) {
      const s = stats.get(tactic) ?? { seen: 0, missed: 0, lastMissed: -1 };
      s.seen += 1;
      if (round.missed.includes(tactic)) {
        s.missed += 1;
        s.lastMissed = index;
      }
      stats.set(tactic, s);
    }
  });
  const [worst] = [...stats]
    .filter(([, s]) => s.missed > 0)
    .sort(([, a], [, b]) =>
      b.missed / b.seen - a.missed / a.seen || b.lastMissed - a.lastMissed || b.missed - a.missed,
    );
  return worst?.[0] ?? null;
}

const usesTactic = (scenario: Scenario, tactic: Tactic) =>
  Object.values(scenario.steps).some((s) => s.signal === "clear" && s.tactics.includes(tactic));

/**
 * Chooses the next round: genuine contacts regularly, otherwise the weakest spot.
 * Calls and chats take turns, except that a scam's genuine twin may follow it.
 */
export function pickNextScenario(history: RoundResult[], scenarios: Scenario[]): Scenario {
  if (scenarios.length === 0) throw new Error("There are no scenarios to play");

  const last = history.at(-1);
  if (!last) {
    return scenarios.find((s) => s.id === "arrest-a") ?? scenarios.find((s) => s.truth === "scam") ?? scenarios[0];
  }

  // Never repeat the round just played, unless there is nothing else.
  const others = scenarios.filter((s) => s.id !== last.scenarioId);
  const pool = others.length > 0 ? others : scenarios;
  /** Narrows the options, but never down to nothing. */
  const prefer = (options: Scenario[], test: (s: Scenario) => boolean) => {
    const matching = options.filter(test);
    return matching.length > 0 ? matching : options;
  };

  const previous = scenarios.find((s) => s.id === last.scenarioId);
  const changesChannel = (s: Scenario) => s.channel !== previous?.channel;

  let options: Scenario[];
  if (!history.slice(-GENUINE_WINDOW).some((r) => r.truth === "genuine")) {
    const genuine = prefer(pool, (s) => s.truth === "genuine");
    const recent = new Set(history.slice(-TWIN_WINDOW).map((r) => r.scenarioId));
    const twins = genuine.filter((s) => s.family === previous?.family && !recent.has(s.id));
    options = twins.length > 0 ? twins : prefer(genuine, changesChannel);
  } else {
    const weakest = weakestTactic(history);
    options = prefer(prefer(pool, (s) => s.truth === "scam"), changesChannel);
    if (weakest) options = prefer(options, (s) => usesTactic(s, weakest));
  }

  const lastPlayed = (s: Scenario) => history.findLastIndex((r) => r.scenarioId === s.id);
  return options.reduce((oldest, s) => (lastPlayed(s) < lastPlayed(oldest) ? s : oldest));
}

/**
 * Compass needle over the last few rounds: -1 = blind trust, 0 = calibrated,
 * 1 = no trust. Points to the more common mistake, and to the latest one on a
 * tie. Opposite mistakes never cancel out to look calibrated.
 */
export function trustPosition(history: RoundResult[]): number {
  const recent = history.slice(-COMPASS_WINDOW).map((r) => r.trust);
  const blind = recent.filter((t) => t === "blind").length;
  const noTrust = recent.filter((t) => t === "no_trust").length;
  if (blind + noTrust === 0) return 0;
  const leansBlind =
    blind === noTrust ? recent.findLast((t) => t !== "calibrated") === "blind" : blind > noTrust;
  return leansBlind ? -blind / recent.length : noTrust / recent.length;
}
