/**
 * Per-server in-memory rate limits for AI replies.
 * First line of defence only (multi-instance deployments do not share memory);
 * pair with a spending cap in Google AI Studio / Google Cloud.
 */

export const VISITOR_LIMIT = 20;
export const VISITOR_WINDOW_MS = 10 * 60_000;
export const DEFAULT_DAILY_LIMIT = 500;

export interface RateLimiterOptions {
  perVisitorMax?: number;
  windowMs?: number;
  dailyMax?: number;
  now?: () => number;
}

export interface RateLimiter {
  allow(visitorId: string): boolean;
  reset(): void;
}

function utcDay(timestampMs: number): string {
  return new Date(timestampMs).toISOString().slice(0, 10);
}

function readDailyLimitFromEnv(): number {
  const raw = Number(process.env.AI_DAILY_LIMIT);
  return Number.isInteger(raw) && raw > 0 ? raw : DEFAULT_DAILY_LIMIT;
}

export function createRateLimiter(options: RateLimiterOptions = {}): RateLimiter {
  const perVisitorMax = options.perVisitorMax ?? VISITOR_LIMIT;
  const windowMs = options.windowMs ?? VISITOR_WINDOW_MS;
  const now = options.now ?? Date.now;

  const visitorHits = new Map<string, number[]>();
  let day = utcDay(now());
  let dailyCount = 0;

  return {
    allow(visitorId: string): boolean {
      const currentTime = now();
      const today = utcDay(currentTime);
      if (today !== day) {
        day = today;
        dailyCount = 0;
        visitorHits.clear();
      }

      const dailyMax = options.dailyMax ?? readDailyLimitFromEnv();
      if (dailyCount >= dailyMax) return false;

      const cutoff = currentTime - windowMs;
      const key = visitorId.trim() || "local";
      const recent = (visitorHits.get(key) ?? []).filter((t) => t > cutoff);
      if (recent.length >= perVisitorMax) {
        visitorHits.set(key, recent);
        return false;
      }

      recent.push(currentTime);
      visitorHits.set(key, recent);
      dailyCount += 1;
      return true;
    },

    reset(): void {
      visitorHits.clear();
      day = utcDay(now());
      dailyCount = 0;
    },
  };
}

const defaultLimiter = createRateLimiter();

/** Returns true if this visitor and today's total are still within the AI reply limits. */
export function allowAiRequest(visitorId: string): boolean {
  return defaultLimiter.allow(visitorId);
}
