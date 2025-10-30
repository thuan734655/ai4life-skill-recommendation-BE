// Đơn giản hóa: dùng regex (thay vì Presidio nếu chưa deploy)
export function anonymizeText(text: string): string {
  return text
    .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, "[EMAIL]")
    .replace(
      /(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g,
      "[PHONE]"
    )
    .replace(/\b\d{9,12}\b/g, "[PHONE]");
}
