import type { TurnRequest, TurnResponse } from "@/lib/types";

/** Sends one reply to the server. Rejects on network or server errors. */
export async function sendTurn(request: TurnRequest): Promise<TurnResponse> {
  const response = await fetch("/api/turn", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(request),
  });
  if (!response.ok) throw new Error(`Turn failed: ${response.status}`);
  return (await response.json()) as TurnResponse;
}
