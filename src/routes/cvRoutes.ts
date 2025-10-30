import { Router } from "express";
import multer from "multer";
import { v4 as uuidv4 } from "uuid";
import { cvProcessingQueue } from "../queues/cvProcessingQueue";
import { getResultFromCache } from "../utils/cache";

const router = Router();
const upload = multer({ dest: "uploads/" });

// Upload CV
router.post("/upload", upload.single("cv"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Missing CV file" });

  const jobId = `cv_${uuidv4()}`;
  await cvProcessingQueue.add(
    "process-cv",
    {
      filePath: req.file.path,
      originalName: req.file.originalname,
      category: req.body.category || "all", // optional
    },
    { jobId }
  );

  res.status(202).json({ jobId, message: "Processing started" });
});

// Lấy kết quả
router.get("/result/:jobId", async (req, res) => {
  const result = await getResultFromCache(req.params.jobId);
  if (!result) return res.status(404).json({ status: "processing" });
  res.json(result);
});

export default router;
