import type { Scenario } from "@/lib/types";
import { arrestA } from "./arrest-a";
import { arrestB } from "./arrest-b";
import { cardGenuine } from "./card-genuine";
import { kycA } from "./kyc-a";
import { kycB } from "./kyc-b";
import { kycGenuine } from "./kyc-genuine";
import { transferA } from "./transfer-a";
import { transferB } from "./transfer-b";

/** Every playable scenario. Add new ones here. */
export const scenarios: Scenario[] = [
  arrestA,
  arrestB,
  cardGenuine,
  kycA,
  kycB,
  kycGenuine,
  transferA,
  transferB,
];

export function getScenario(id: string): Scenario | undefined {
  return scenarios.find((s) => s.id === id);
}
