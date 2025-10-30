// scripts/ingestSkillReference.ts
import { chromaCollection } from "../utils/chromaClient";
import { getEmbedding } from "../services/embeddingService";
import skillReference from "../data/skillReference.json";

async function ingestSkillReference() {
  console.log("📥 Đang nhập kỹ năng chuẩn vào Chroma...");

  const skills = skillReference.skills;
  const ids: string[] = [];
  const embeddings: number[][] = [];
  const documents: string[] = [];
  const metadatas: { type: string; source: string }[] = [];

  for (const skill of skills) {
    const embedding = await getEmbedding(skill);
    ids.push(`ref_${skill.replace(/\s+/g, "_").toLowerCase()}`);
    embeddings.push(embedding);
    documents.push(skill);
    metadatas.push({ type: "standard_skill", source: "skill_reference" });
  }

  await chromaCollection.add({
    ids,
    embeddings,
    documents,
    metadatas,
  });

  console.log(`✅ Đã nhập ${skills.length} kỹ năng chuẩn vào Chroma.`);
  process.exit(0);
}

// Khởi tạo Chroma và chạy
(async () => {
  await ingestSkillReference();
})();
