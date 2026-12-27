import type { Scenario } from "@/lib/types";
import { arrestA } from "./arrest-a";
import { kycGenuine } from "./kyc-genuine";

/** Every playable scenario. Add new ones here. */
export const scenarios: Scenario[] = [arrestA, kycGenuine];

export function getScenario(id: string): Scenario | undefined {
  return scenarios.find((s) => s.id === id);
}
