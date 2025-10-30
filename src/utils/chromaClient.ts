import { ChromaClient, Collection } from "chromadb";

const client = new ChromaClient({
  host: "localhost",
  port: 8000,
});

export let chromaCollection: Collection;

export async function initChroma() {
  chromaCollection = await client.getOrCreateCollection({
    name: "jd_skills",
    metadata: { "hnsw:space": "cosine" },
    embeddingFunction: null,
  });
  console.log("✅ Chroma client kết nối thành công tới Docker");
}
