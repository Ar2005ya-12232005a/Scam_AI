import { GoogleGenAI, ThinkingLevel } from "@google/genai";

const DEFAULT_MODEL = "gemini-3.1-flash-lite";
const SECOND_MODEL = "gemini-3.5-flash-lite";
const TIMEOUT_MS = 6_000;
const CAREFUL_TIMEOUT_MS = 10_000;
/** Requests sometimes stall. After each of these waits, or a failure, we ask again, and the first answer wins. */
const RETRY_AFTER_MS = [1_000, 2_500];

interface Question { system: string; prompt: string; schema: object; /** Think for longer, for an answer that nobody is waiting on the line for. */ careful?: boolean }

/** Asks Gemini for JSON. Returns the raw text, or null, and never throws, on a missing key, timeout or failure. */
export async function askGemini({ system, prompt, schema, careful = false }: Question): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const controller = new AbortController();
  const timers: ReturnType<typeof setTimeout>[] = [];

  try {
    const ai = new GoogleGenAI({ apiKey });
    const ask = async (model: string) => ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: system,
        responseMimeType: "application/json",
        thinkingConfig: { thinkingLevel: careful ? ThinkingLevel.LOW : ThinkingLevel.MINIMAL },
        // Standard JSON Schema: type names are lowercase, unlike the SDK's `Type` enum.
        responseJsonSchema: schema,
        abortSignal: controller.signal,
      },
    });

    const response = await new Promise<Awaited<ReturnType<typeof ask>>>((resolve, reject) => {
      let waiting = [model, model === DEFAULT_MODEL ? SECOND_MODEL : DEFAULT_MODEL, model];
      let open = 0;
      const attempt = () => {
        const [next, ...rest] = waiting;
        if (!next) return;
        waiting = rest;
        open += 1;
        ask(next).then(resolve, (error) => {
          open -= 1;
          if (waiting.length > 0) attempt();
          else if (open === 0) reject(error);
        });
      };
      attempt();
      timers.push(
        ...RETRY_AFTER_MS.map((ms) => setTimeout(attempt, careful ? ms * 3 : ms)),
        setTimeout(() => { controller.abort(); reject(new Error("AI timeout")); }, careful ? CAREFUL_TIMEOUT_MS : TIMEOUT_MS),
      );
    });
    return response.text || null;
  } catch (error) {
    // Only the kind of problem: never what the user said.
    const { name, status } = error as { name?: string; status?: number };
    console.warn("AI reply skipped:", controller.signal.aborted ? "timeout" : (status ?? name));
    return null;
  } finally {
    timers.forEach(clearTimeout);
    controller.abort();
  }
}
