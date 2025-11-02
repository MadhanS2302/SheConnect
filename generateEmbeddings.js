import fs from "fs";
import path from "path";
import { pipeline } from "@xenova/transformers";

const knowledgeDir = "./src/knowledge";
const outputFile = "embeddings.json";



(async () => {
  const extractor = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2");

  const files = fs.readdirSync(knowledgeDir).filter(f => f.endsWith(".txt"));
  let docs = [];

  for (let file of files) {
    const filePath = path.join(knowledgeDir, file);
    const content = fs.readFileSync(filePath, "utf-8").trim();
    if (!content) continue;

    const embedding = await extractor(content, { pooling: "mean", normalize: true });

    docs.push({
      filename: file,
      content,
      embedding: Array.from(embedding.data || embedding)
    });
  }
  

  fs.writeFileSync(outputFile, JSON.stringify(docs, null, 2));
  console.log(`✅ Saved ${docs.length} embeddings to ${outputFile}`);
})();
