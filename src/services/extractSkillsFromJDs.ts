import { db } from "../config/database";
import { geminiModel } from "../config/gemini";

import skillReference from "../data/skillReference.json";

const SKILL_PROMPT = `Bạn là chuyên gia tuyển dụng. Hãy trích xuất danh sách kỹ năng kỹ thuật từ mô tả công việc sau. Chỉ trả về JSON: { "skills": ["skill1", "skill2"] }. Không giải thích. Chỉ sử dụng các kỹ năng trong danh sách sau:
${skillReference.skills.join(", ")}`;

async function extractSkills() {
  const [jds] = await db.query(
    "SELECT id, description, category FROM job_descriptions limit 10"
  );

  for (const jd of jds as {
    id: number;
    description: string;
    category: string;
  }[]) {
    try {
      const prompt = `${SKILL_PROMPT}\n\nMô tả: ${jd.description}`;
      const result = await geminiModel.generateContent(prompt);
      const response = result.response.text();

      const match = response.match(/```json\s*({.*?})\s*```/s) || response;
      const jsonStr = typeof match === "string" ? match : match[1];
      const data = JSON.parse(jsonStr.replace(/```json|```/g, ""));
      const skills: string[] = data.skills || [];

      // Lưu vào jd_skills
      for (const skill of skills) {
        await db.query(
          "INSERT IGNORE INTO jd_skills (jd_id, skill) VALUES (?, ?)",
          [jd.id, skill]
        );
      }

      console.log(`JD ${jd.id} (${jd.category}): ${skills.join(", ")}`);
    } catch (error) {
      if (error instanceof Error) {
        console.error("Lỗi:", error.message);
      } else {
        console.error("Lỗi không xác định:", error);
      }
    }
  }
}

extractSkills().then(() => process.exit(0));
