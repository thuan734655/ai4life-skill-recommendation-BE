import express from "express";
import cvRoutes from "./routes/cvRoutes";
import { initChroma } from "./utils/chromaClient";

const app = express();
app.use(express.json());
app.use("/api", cvRoutes);

// Khởi tạo Chroma
initChroma().then(() => {
  app.listen(3000, () => console.log("🚀 Server running on port 3000"));
});
