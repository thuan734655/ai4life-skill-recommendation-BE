import { embeddingModel } from "../config/gemini";
import { redis } from "../config/redis";

const EMBEDDING_CACHE_PREFIX = "emb:";

export async function getEmbedding(text: string): Promise<number[]> {
  const cacheKey = EMBEDDING_CACHE_PREFIX + text;
  console.log("embedding: " + cacheKey);
  const cached = await redis.get(cacheKey);
  if (cached) return JSON.parse(cached);

  const result = await embeddingModel.embedContent(text);
  const embedding = result.embedding.values;
  await redis.setex(cacheKey, 86400, JSON.stringify(embedding)); // cache 24h
  return embedding;
}
