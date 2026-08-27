// Vision provider abstraction. Each provider takes { apiKey, model }, a system
// prompt, and images, and returns the model's raw text response.

export const PROVIDERS = {
  anthropic: { label: "Claude (Anthropic)", defaultModel: "claude-sonnet-5", vision: true },
  openai: { label: "OpenAI", defaultModel: "gpt-4o", vision: true },
  deepseek: {
    label: "DeepSeek",
    defaultModel: "deepseek-chat",
    vision: false,
    note: "DeepSeek's chat API is text-only; image analysis may be rejected until a vision model is available.",
  },
};

const ANALYZE_INSTRUCTION =
  "Analyze this person using the 22 Palette System methodology. Respond with ONLY the JSON object described in your instructions.";

const STREAM_INSTRUCTION =
  "Analyze this person using the 22 Palette System methodology. First, briefly narrate what you observe (skin, hair, eyes, contrast, undertone) in 3-5 short sentences. Then, on a new line, output the final JSON object exactly as described in your instructions.";

export async function runProvider(provider, { apiKey, model }, system, images) {
  if (!PROVIDERS[provider]) throw new Error(`Unknown provider: ${provider}`);
  if (!apiKey) throw new Error("No API key configured for the active provider.");
  const chosenModel = model || PROVIDERS[provider].defaultModel;
  switch (provider) {
    case "anthropic":
      return anthropic(apiKey, chosenModel, system, images);
    case "openai":
      return openaiCompatible("https://api.openai.com/v1/chat/completions", apiKey, chosenModel, system, images);
    case "deepseek":
      return openaiCompatible("https://api.deepseek.com/v1/chat/completions", apiKey, chosenModel, system, images);
    default:
      throw new Error(`Unsupported provider: ${provider}`);
  }
}

async function anthropic(apiKey, model, system, images) {
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  const client = new Anthropic({ apiKey });
  const content = [
    ...images.map((img) => ({
      type: "image",
      source: { type: "base64", media_type: img.mediaType, data: img.base64 },
    })),
    { type: "text", text: ANALYZE_INSTRUCTION },
  ];
  const resp = await client.messages.create({ model, max_tokens: 1500, system, messages: [{ role: "user", content }] });
  return resp.content.filter((b) => b.type === "text").map((b) => b.text).join("");
}

async function openaiCompatible(url, apiKey, model, system, images) {
  const content = [
    { type: "text", text: ANALYZE_INSTRUCTION },
    ...images.map((img) => ({
      type: "image_url",
      image_url: { url: `data:${img.mediaType};base64,${img.base64}` },
    })),
  ];
  const resp = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      max_tokens: 1500,
      messages: [
        { role: "system", content: system },
        { role: "user", content },
      ],
    }),
  });
  if (!resp.ok) {
    const text = await resp.text().catch(() => "");
    throw new Error(`Provider error ${resp.status}: ${text.slice(0, 300)}`);
  }
  const data = await resp.json();
  return data.choices?.[0]?.message?.content || "";
}

// ─── Streaming variants (emit text deltas via onDelta, return full text) ───
export async function runProviderStream(provider, { apiKey, model }, system, images, onDelta) {
  if (!PROVIDERS[provider]) throw new Error(`Unknown provider: ${provider}`);
  if (!apiKey) throw new Error("No API key configured for the active provider.");
  const chosenModel = model || PROVIDERS[provider].defaultModel;
  if (provider === "anthropic") return anthropicStream(apiKey, chosenModel, system, images, onDelta);
  const url =
    provider === "openai"
      ? "https://api.openai.com/v1/chat/completions"
      : "https://api.deepseek.com/v1/chat/completions";
  return openaiStream(url, apiKey, chosenModel, system, images, onDelta);
}

async function anthropicStream(apiKey, model, system, images, onDelta) {
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  const client = new Anthropic({ apiKey });
  const content = [
    ...images.map((img) => ({ type: "image", source: { type: "base64", media_type: img.mediaType, data: img.base64 } })),
    { type: "text", text: STREAM_INSTRUCTION },
  ];
  let full = "";
  const stream = await client.messages.create({ model, max_tokens: 1500, system, messages: [{ role: "user", content }], stream: true });
  for await (const event of stream) {
    if (event.type === "content_block_delta" && event.delta?.type === "text_delta") {
      full += event.delta.text;
      onDelta(event.delta.text);
    }
  }
  return full;
}

async function openaiStream(url, apiKey, model, system, images, onDelta) {
  const content = [
    { type: "text", text: STREAM_INSTRUCTION },
    ...images.map((img) => ({ type: "image_url", image_url: { url: `data:${img.mediaType};base64,${img.base64}` } })),
  ];
  const resp = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model, max_tokens: 1500, stream: true, messages: [{ role: "system", content: system }, { role: "user", content }] }),
  });
  if (!resp.ok || !resp.body) {
    const text = await resp.text().catch(() => "");
    throw new Error(`Provider error ${resp.status}: ${text.slice(0, 200)}`);
  }
  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buf = "", full = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop() || "";
    for (const line of lines) {
      const s = line.trim();
      if (!s.startsWith("data:")) continue;
      const payload = s.slice(5).trim();
      if (payload === "[DONE]") continue;
      try {
        const delta = JSON.parse(payload).choices?.[0]?.delta?.content;
        if (delta) { full += delta; onDelta(delta); }
      } catch {
        /* ignore keepalive / partial */
      }
    }
  }
  return full;
}

// Lightweight credential check (cheap call) for the admin "Test" button.
export async function testProvider(provider, { apiKey, model }) {
  if (!PROVIDERS[provider]) throw new Error(`Unknown provider: ${provider}`);
  const chosenModel = model || PROVIDERS[provider].defaultModel;
  if (provider === "anthropic") {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    const client = new Anthropic({ apiKey });
    await client.messages.create({ model: chosenModel, max_tokens: 8, messages: [{ role: "user", content: "ping" }] });
    return true;
  }
  const url =
    provider === "openai"
      ? "https://api.openai.com/v1/chat/completions"
      : "https://api.deepseek.com/v1/chat/completions";
  const resp = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model: chosenModel, max_tokens: 8, messages: [{ role: "user", content: "ping" }] }),
  });
  if (!resp.ok) {
    const text = await resp.text().catch(() => "");
    throw new Error(`Provider error ${resp.status}: ${text.slice(0, 200)}`);
  }
  return true;
}
