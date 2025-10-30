import { Worker, Job } from "bullmq";
import { redis } from "../config/redis";
import { processCV } from "../services/recommendationService";
import { saveResultToCache } from "../utils/cache";
import { initChroma } from "../utils/chromaClient";

interface CVJobData {
  filePath: string;
  category: string;
}

initChroma()
  .then(() => {
    new Worker<CVJobData>(
      "cv-processing",
      async (job: Job<CVJobData>) => {
        console.log(`[Worker] Đang xử lý CV job: ${job.id}`);
        try {
          const result = await processCV(job.data);

          console.log("tinh toan xong: ", result);
          console.log("tinh toan xong data: ", job.data);
          await saveResultToCache(job.id ?? "", result, 3600);
          return result;
        } catch (error) {
          console.error(`[Worker] Lỗi xử lý job ${job.id}:`, error);
          throw error;
        }
      },
      {
        connection: redis,
        concurrency: 2,
      }
    );
    console.log("✅ CV Worker started");
  })
  .catch((err) => {
    console.error("❌ Không thể khởi tạo Chroma:", err);
    process.exit(1);
  });
