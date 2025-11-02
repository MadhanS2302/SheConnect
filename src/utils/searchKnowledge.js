import fs from 'fs';
import path from 'path';
import { generateEmbedding } from './embedContent.js';

// Helper function: calculate cosine similarity manually
const cosineSimilarity = (vecA, vecB) => {
  const dotProduct = vecA.reduce((sum, val, i) => sum + val * vecB[i], 0);
  const magnitudeA = Math.sqrt(vecA.reduce((sum, val) => sum + val * val, 0));
  const magnitudeB = Math.sqrt(vecB.reduce((sum, val) => sum + val * val, 0));
  return dotProduct / (magnitudeA * magnitudeB);
};

const embeddingsPath = path.resolve('./embeddings.json');

// Load all embeddings from file
const loadEmbeddings = () => {
  if (!fs.existsSync(embeddingsPath)) {
    throw new Error('Embeddings file not found! Run embedKnowledge.js first.');
  }
  return JSON.parse(fs.readFileSync(embeddingsPath, 'utf-8'));
};

// Find the best match for a query
export const searchKnowledge = async (query, topK = 3) => {
  console.log(`🔍 Searching for: "${query}"`);
  const queryEmbedding = await generateEmbedding(query);
  console.log('🧠 Generated query embedding...');

  const data = loadEmbeddings();
  console.log(`📂 Loaded ${data.length} embeddings from file.`);

  // Calculate cosine similarity manually
  const results = data
    .map(item => ({
      filename: item.filename,
      content: item.content,
      score: cosineSimilarity(queryEmbedding, item.embedding)
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  return results;
};

// Test function to run directly
// Test function to run directly
const testSearch = async () => {
  try {
    console.log('🚀 Running test search...');
    const results = await searchKnowledge('How do I register on the platform?');

    if (!results || results.length === 0) {
      console.log('⚠️ No matching results found. Check if embeddings.json has data.');
    } else {
      console.log('✅ Search Results:');
      results.forEach((r, idx) => {
        console.log(`${idx + 1}. [Score: ${r.score.toFixed(4)}] ${r.filename}`);
        console.log(`   Content: ${r.content.substring(0, 100)}...\n`);
      });
    }
  } catch (err) {
    console.error('❌ Error during search:', err);
  }
};

if (import.meta.main) {
  testSearch();
}

