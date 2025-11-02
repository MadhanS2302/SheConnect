// testHF.js
import { generateEmbedding } from './src/utils/embedContent.js';

const run = async () => {
  const text = 'This is a test sentence for embedding.';
  const vector = await generateEmbedding(text);
  console.log('Embedding length:', vector.length); // should print 384
  console.log('First 10 numbers:', vector.slice(0, 10)); // just a preview
};

run().catch(console.error);
