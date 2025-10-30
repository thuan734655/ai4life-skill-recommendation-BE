// src/services/skillRagService.ts
import { getEmbedding } from "./embeddingService";
import { chromaCollection } from "../utils/chromaClient";

/**
 * Dùng RAG để ánh xạ input (có thể sai chính tả/biến thể)
 * → kỹ năng chuẩn trong cơ sở tri thức.
 */
export async function findStandardSkill(input: string): Promise<string> {
  try {
    const embedding = await getEmbedding(input);
    const results = await chromaCollection.query({
      queryEmbeddings: [embedding],
      nResults: 1,
      where: { type: "standard_skill" },
    });

    const matchedSkill = results.documents?.[0]?.[0] ?? null;
    const distance = results.distances?.[0]?.[0] ?? null;

    if (matchedSkill && distance !== null && distance < 0.3) {
      return matchedSkill;
    }

    return input;
  } catch (error) {
    console.warn(`⚠️ RAG fallback cho kỹ năng: "${input}"`);
    return input;
  }
}
