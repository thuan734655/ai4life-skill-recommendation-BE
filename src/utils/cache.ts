import { redis } from "../config/redis";

// Định nghĩa kiểu cho kết quả CV (tùy chỉnh theo nhu cầu)
export interface CVResult {
  userSkills: string[];
  missingSkills: { skill: string; popularity: number }[];
  processedAt?: string;
  [key: string]: any; // linh hoạt cho các trường mở rộng
}

/**
 * Lưu kết quả xử lý CV vào Redis
 */
export async function saveResultToCache(
  jobId: string,
  data: CVResult,
  ttl: number
): Promise<void> {
  await redis.setex(`cv_result:${jobId}`, ttl, JSON.stringify(data));
}

export async function getResultFromCache(
  jobId: string
): Promise<CVResult | null> {
  const data = await redis.get(`cv_result:${jobId}`);
  return data ? JSON.parse(data) : null;
}
