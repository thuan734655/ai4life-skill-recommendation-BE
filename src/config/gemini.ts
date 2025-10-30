import { GoogleGenerativeAI } from "@google/generative-ai";
import { config } from "dotenv";

config();
const genAI = new GoogleGenerativeAI(
  process.env.GEMINI_API_KEY ||
export const geminiModel = genAI.getGenerativeModel({
  model: "gemini-2.0-flash",
});
export const embeddingModel = genAI.getGenerativeModel({
  model: "text-embedding-004",
});
