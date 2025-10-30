import { Queue } from "bullmq";
import { redis } from "../config/redis";

export const cvProcessingQueue = new Queue("cv-processing", {
  connection: redis,
  defaultJobOptions: {
    attempts: 2,
    backoff: { type: "exponential", delay: 2000 },
    removeOnComplete: true,
  },
});
