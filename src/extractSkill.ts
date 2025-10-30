// scripts/setup.ts
import { initChroma } from "./utils/chromaClient";
import { execSync } from "child_process";

async function main() {
  console.log("1. Khởi tạo Chroma...");
  await initChroma();

  console.log("2. Trích kỹ năng từ JD...");
  execSync("npx ts-node src/services/extractSkillsFromJDs.ts", { stdio: "inherit" });

  console.log("3. Cập nhật độ phổ biến...");
  execSync("npx ts-node src/services/updateSkillPopularity.ts", {
    stdio: "inherit",
  });

  console.log("4. Nhập embedding vào Chroma...");
  execSync("npx ts-node src/services/ingestJDSkillsToChroma.ts", {
    stdio: "inherit",
  });

  console.log("✅ Setup hoàn tất!");
}

main().catch(console.error);
