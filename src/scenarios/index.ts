import type { Scenario } from "@/lib/types";
import { arrestA } from "./arrest-a";
import { arrestB } from "./arrest-b";
import { kycA } from "./kyc-a";
import { kycGenuine } from "./kyc-genuine";
import { transferA } from "./transfer-a";

/** Every playable scenario. Add new ones here. */
export const scenarios: Scenario[] = [arrestA, arrestB, kycA, kycGenuine, transferA];

export function getScenario(id: string): Scenario | undefined {
  return scenarios.find((s) => s.id === id);
}
