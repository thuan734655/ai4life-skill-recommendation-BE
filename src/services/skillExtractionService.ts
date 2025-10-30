import { geminiModel } from "../config/gemini";

const SKILL_CONTEXT = `Danh sách kỹ năng chuẩn: JavaScript, TypeScript, React, Node.js, Python, MySQL, PostgreSQL, Docker, Kubernetes, Next.js, ...`;

export async function extractSkillsFromText(text: string): Promise<string[]> {
  const prompt = `
    Trích xuất kỹ năng từ văn bản sau. Chuẩn hóa tên (JS → JavaScript, ts → TypeScript).
    Chỉ trả về JSON: { "skills": ["skill1", "skill2"] }
    Văn bản: """${text}"""
    Ngữ cảnh kỹ năng: ${SKILL_CONTEXT}
  `;
  const result = await geminiModel.generateContent(prompt);
  const response = result.response.text();
  try {
    return JSON.parse(response.replace(/```json|```/g, "")).skills || [];
  } catch (e) {
    console.error("LLM parse error", response);
    return [];
  }
}
