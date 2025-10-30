import { db } from "../config/database";
import { getEmbedding } from "./embeddingService";
import { extractSkillsFromText } from "./skillExtractionService";
import { parseFile } from "./fileParsingService";
import { anonymizeText } from "./piiService";
import { chromaCollection } from "../utils/chromaClient";
import { geminiModel } from "../config/gemini";
import { findStandardSkill } from "./skillRagService";

export async function processCV(data: { filePath: string; category: string }) {
  // 1. Parse & PII
  const rawText = await parseFile(data.filePath, "application/pdf");
  const cleanText = anonymizeText(rawText);

  // 2. Trích kỹ năng CV
  const userSkills = await extractSkillsFromText(cleanText);
  if (userSkills.length === 0) throw new Error("No skills extracted");

  // 3. Xử lý category an toàn

  const inputCategory = data.category || "all";
  const dbCategoryForLike = inputCategory === "all" ? "%" : inputCategory;

  // 4. Lấy danh sách kỹ năng JD theo ngành
  const [jdSkillRows] = await db.query(
    `SELECT DISTINCT skill, FROM skill_popularity_by_category WHERE category LIKE ?`,
    [dbCategoryForLike]
  );
  const allJDSkills = (jdSkillRows as { skill: string }[]).map((r) => r.skill);

  // 5. Tìm kỹ năng thiếu bằng Chroma
  const missingSkills = await findMissingSkills(userSkills, allJDSkills);

  console.log("fagagas missingSKill", missingSkills);

  // 6. Lấy % phổ biến — chỉ truy vấn nếu có kỹ năng thiếu
  const skillPopularity: Record<string, number> = {};
  if (missingSkills.length > 0) {
    const [popularityRows] = await db.query(
      `SELECT skill, popularity_percent FROM skill_popularity_by_category 
       WHERE skill IN (?)`,
      [missingSkills]
    );
    console.log("popularity", popularityRows);
    const typedRows = popularityRows as {
      skill: string;
      popularity_percent: number | string;
    }[];

    for (const row of typedRows) {
      let percentValue = row.popularity_percent;
      if (typeof percentValue === "string") {
        percentValue = parseFloat(percentValue);
      }
      const safePercent = isNaN(percentValue) ? 0 : percentValue;
      skillPopularity[row.skill] = parseFloat(safePercent.toFixed(1));
    }
  }

  // 7. Sắp xếp theo % giảm dần
  const sortedMissing = missingSkills
    .map((skill) => ({ skill, popularity: skillPopularity[skill] || 0 }))
    .sort((a, b) => b.popularity - a.popularity);

  // 8. Chuẩn hóa kỹ năng bằng RAG
  const standardizedMissing = await Promise.all(
    sortedMissing.map(async (item) => ({
      skill: await findStandardSkill(item.skill),
      popularity: item.popularity,
    }))
  );

  // 9. Sinh gợi ý tự nhiên — CẬP NHẬT MỚI: nêu rõ %
  const recommendationText = await generateNaturalRecommendation(
    standardizedMissing
  );

  return {
    userSkills,
    missingSkills: sortedMissing,
    recommendation: recommendationText,
  };
}

async function findMissingSkills(
  userSkills: string[],
  allJDSkills: string[]
): Promise<string[]> {
  if (allJDSkills.length === 0) return [];

  const userEmbeddings = await Promise.all(
    userSkills.map((s) => getEmbedding(s))
  );

  const results = await chromaCollection.query({
    queryEmbeddings: userEmbeddings,
    nResults: 10,
    where: { type: "jd_skill" },
  });

  const matched = new Set<string>();
  for (const docs of results.documents) {
    for (const doc of docs) {
      if (typeof doc === "string") matched.add(doc);
    }
  }

  return allJDSkills.filter((skill) => !matched.has(skill));
}

// ✅ HÀM CẬP NHẬT: Đưa ra % cơ hội việc làm rõ ràng
async function generateNaturalRecommendation(
  missingSkills: { skill: string; popularity: number }[],
  category: string = "công nghệ"
): Promise<string> {
  if (missingSkills.length === 0) {
    return "Bạn đã có đầy đủ kỹ năng cho các vị trí này! 🎉";
  }

  // Giới hạn top  kỹ năng để tránh vượt token
  const topSkills = missingSkills.slice(0, 5);

  // Định dạng dữ liệu rõ ràng cho LLM
  const skillTable = topSkills
    .map((s) => `- ${s.skill}: ${Math.round(s.popularity)}%`)
    .join("\n");

  console.log("skillTable", skillTable);

  const prompt = `Bạn là chuyên gia tư vấn nghề nghiệp trong lĩnh vực ${category}.
Dựa trên phân tích thị trường việc làm, đây là tỷ lệ các vị trí tuyển dụng phù hợp nếu ứng viên học thêm các kỹ năng sau:

${skillTable}

Hãy viết **một đoạn văn ngắn (2–3 câu)** bằng tiếng Việt, mang tính **gợi ý và động lực**, với các yêu cầu sau:
- **BẮT BUỘC phải nêu rõ con số %** cho từng kỹ năng quan trọng.
- Nhấn mạnh rằng việc học kỹ năng này sẽ **tăng cơ hội phù hợp với bao nhiêu % công việc**.
- Viết tự nhiên, như lời khuyên từ con người, không dùng bullet point.
- Không thêm thông tin ngoài dữ liệu đã cung cấp.
- Trả về **chỉ văn bản thuần**, không markdown, không trích dẫn.

Ví dụ tốt:
"Học Next.js có thể giúp bạn phù hợp với 80% các vị trí frontend hiện nay. Đây là bước đi chiến lược nếu bạn muốn gia nhập các công ty công nghệ hàng đầu."`;

  const result = await geminiModel.generateContent(prompt);
  let text = result.response.text().trim();
  // Loại bỏ markdown thừa (nếu có)
  text = text.replace(/\*\*/g, "").trim();
  return text;
}
