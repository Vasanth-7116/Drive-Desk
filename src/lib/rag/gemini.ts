import { GoogleGenAI, type Content } from "@google/genai";

export const GEMINI_CHAT_MODEL = "gemini-3.5-flash-lite";
const GEMINI_FALLBACK_MODELS = [
  "gemini-flash-latest",
  "gemini-3.5-flash",
];
export const GEMINI_EMBED_MODEL = "gemini-embedding-001";
export const EMBEDDING_DIMENSIONS = 768;

let cachedClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Add it to .env to enable AI RAG features."
    );
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({ apiKey });
  }
  return cachedClient;
}

export async function embedTexts(
  texts: string[],
  taskType: "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY"
): Promise<number[][]> {
  if (texts.length === 0) return [];
  const ai = getGeminiClient();
  const vectors: number[][] = [];
  const batchSize = 20;

  for (let i = 0; i < texts.length; i += batchSize) {
    const slice = texts.slice(i, i + batchSize);
    const response = await ai.models.embedContent({
      model: GEMINI_EMBED_MODEL,
      contents: slice,
      config: {
        outputDimensionality: EMBEDDING_DIMENSIONS,
        taskType,
      },
    });

    const embeddings = response.embeddings ?? [];
    if (embeddings.length !== slice.length) {
      throw new Error(
        `Unexpected embedding count: expected ${slice.length}, got ${embeddings.length}`
      );
    }

    for (const emb of embeddings) {
      if (!emb.values || emb.values.length !== EMBEDDING_DIMENSIONS) {
        throw new Error("Invalid embedding dimensions returned by Gemini.");
      }
      vectors.push(emb.values);
    }
  }

  return vectors;
}

export async function embedQuery(query: string): Promise<number[]> {
  const [vec] = await embedTexts([query], "RETRIEVAL_QUERY");
  if (!vec) {
    throw new Error("Failed to generate query embedding.");
  }
  return vec;
}

export async function generateChatCompletion(params: {
  systemInstruction: string;
  contents: Content[];
  temperature?: number;
}): Promise<string> {
  const ai = getGeminiClient();
  const candidates = [GEMINI_CHAT_MODEL, ...GEMINI_FALLBACK_MODELS];
  let lastError: unknown;

  for (const model of candidates) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: params.contents,
        config: {
          systemInstruction: params.systemInstruction,
          temperature: params.temperature ?? 0.3,
        },
      });

      const text = response.text?.trim();
      if (!text) {
        throw new Error(`Gemini (${model}) returned an empty response.`);
      }
      return text;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isFallbackTrigger =
        msg.includes("404") ||
        msg.includes("NOT_FOUND") ||
        msg.includes("no longer available") ||
        msg.includes("503") ||
        msg.includes("UNAVAILABLE") ||
        msg.includes("high demand");
      if (!isFallbackTrigger) {
        throw err;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Failed to generate Gemini response.");
}

