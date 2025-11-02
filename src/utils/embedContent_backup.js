import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import fetch from "node-fetch";

dotenv.config();

const KNOWLEDGE_DIR = path.resolve("./knowledge");
const OUTPUT_DIR = path.resolve("./src/data");
const OUTPUT_FILE = path.join(OUTPUT_DIR, "embeddings.json");
const HF_API_KEY = process.env.HF_API_KEY;

// Create output directory if it doesn't exist
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

async function generateEmbedding(text) {
  try {
    const response = await fetch(
"https://api-inference.huggingface.co/pipeline/feature-extraction/sentence-transformers/all-MiniLM-L6-v2"
,      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${HF_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          inputs: [text] // ✅ use the function parameter correctly
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${await response.text()}`);
    }

    return await response.json();
  } catch (error) {
    console.error("❌ Error generating embedding:", error.message);
    return null;
  }
}

async function main() {
  const files = fs.readdirSync(KNOWLEDGE_DIR).filter(file => file.endsWith(".txt"));
  const embeddings = {};

  for (const file of files) {
    const filePath = path.join(KNOWLEDGE_DIR, file);
    const content = fs.readFileSync(filePath, "utf-8").trim();

    console.log(`🔄 Generating embedding for ${file}...`);
    const embedding = await generateEmbedding(content);

    if (embedding) {
      embeddings[file.replace(".txt", "")] = embedding;
      console.log(`✅ Embedding generated for ${file}`);
    } else {
      console.error(`❌ Failed to generate embedding for ${file}`);
    }
  }

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(embeddings, null, 2));
  console.log(`\n🎉 All embeddings saved to ${OUTPUT_FILE}`);
}

main();
