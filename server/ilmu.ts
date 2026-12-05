// Client for the ILMU AI API (chat completions). The key comes from the
// environment (ILMU_API_KEY); it never reaches the browser.

export type IlmuConfig = {
  baseUrl: string; // e.g. https://api.ilmu.ai/v1
  apiKey: string;
  model: string;
  visionModel: string; // reads receipt photos
  temperature: number;
  timeoutMs: number;
};

export function ilmuConfigFromEnv(): IlmuConfig | null {
  const apiKey = process.env.ILMU_API_KEY;
  if (!apiKey) return null;
  return {
    baseUrl: process.env.ILMU_BASE_URL ?? "https://api.ilmu.ai/v1",
    apiKey,
    model: process.env.ILMU_MODEL ?? "ilmu-mini-v3.3",
    visionModel: process.env.ILMU_VISION_MODEL ?? "ilmu-vision-v1.3",
    temperature: 0,
    timeoutMs: 30_000, // a 40-name list takes ILMU several seconds to write back
  };
}

// One chat completion. Resolves with the assistant's text; rejects on HTTP
// errors, timeouts or a missing key (so the caller can fall back to rules).
export async function ilmuChat(config: IlmuConfig, prompt: string): Promise<string> {
  const res = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      temperature: config.temperature,
      messages: [
        { role: "system", content: "You return only valid JSON." },
        { role: "user", content: prompt },
      ],
    }),
    signal: AbortSignal.timeout(config.timeoutMs),
  });
  if (!res.ok) throw new Error(`ILMU answered ${res.status}`);
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = data.choices?.[0]?.message?.content;
  if (typeof text !== "string") throw new Error("ILMU returned no text");
  return text;
}

// One vision chat completion for a receipt photo. `dataUrl` is the
// "data:image/jpeg;base64,..." string the browser sent; the key stays server-side.
export async function ilmuVision(config: IlmuConfig, prompt: string, dataUrl: string): Promise<string> {
  const res = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.visionModel,
      temperature: config.temperature,
      messages: [
        { role: "system", content: "You return only valid JSON." },
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            { type: "image_url", image_url: { url: dataUrl } },
          ],
        },
      ],
    }),
    signal: AbortSignal.timeout(config.timeoutMs),
  });
  if (!res.ok) throw new Error(`ILMU vision answered ${res.status}`);
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = data.choices?.[0]?.message?.content;
  if (typeof text !== "string") throw new Error("ILMU vision returned no text");
  return text;
}
