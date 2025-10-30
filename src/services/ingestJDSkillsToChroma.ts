// scripts/ingestJDSkillsToChroma.ts
import { db } from "../config/database";
import { getEmbedding } from "../services/embeddingService";
import { chromaCollection, initChroma } from "../utils/chromaClient"; // 👈 Thêm import initChroma

async function ingestJDSkills() {
  console.log("🔍 Đang lấy danh sách kỹ năng JD từ MySQL...");

  const [rows] = await db.query(`
    SELECT DISTINCT skill, category 
    FROM jd_skills 
    WHERE skill IS NOT NULL AND skill != ''
  `);

  const skills = rows as { skill: string; category: string }[];
  console.log(`✅ Tìm thấy ${skills.length} kỹ năng. Đang tạo embedding...`);

  const ids: string[] = [];
  const embeddings: number[][] = [];
  const documents: string[] = [];
  const metadatas: { skill: string; category: string; type: string }[] = [];

  for (const { skill, category } of skills) {
    try {
      const embedding = await getEmbedding(skill);
      ids.push(`jd_${Date.now()}_${ids.length}`);
      embeddings.push(embedding);
      documents.push(skill);
      metadatas.push({ skill, category, type: "jd_skill" });
    } catch (error) {
      console.warn(
        `⚠️ Lỗi embedding kỹ năng "${skill}":`,
        (error as Error).message
      );
    }
  }

  console.log("📤 Đang lưu vào Chroma...");
  await chromaCollection.add({
    ids,
    embeddings,
    documents,
    metadatas,
  });

  console.log(`✅ Đã lưu ${ids.length} kỹ năng vào Chroma.`);
}

(async () => {
  await initChroma(); 
  await ingestJDSkills();
  process.exit(0);
})();
