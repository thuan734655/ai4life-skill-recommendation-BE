import fs from "fs";
import pdf from "pdf-parse";
import mammoth from "mammoth";

export async function parseFile(
  filePath: string,
  mimeType: string
): Promise<string> {
  if (mimeType.includes("pdf")) {
    const data = await fs.promises.readFile(filePath);
    const pdfData = await pdf(data);
    return pdfData.text;
  } else if (mimeType.includes("word")) {
    const buffer = await fs.promises.readFile(filePath);
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  } else {
    return await fs.promises.readFile(filePath, "utf-8");
  }
}
