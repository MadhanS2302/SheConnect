import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { createEmbedding } from './embedContent.js';
dotenv.config();

const supabase = createClient(
  process.env.REACT_APP_SUPABASE_URL,
  process.env.REACT_APP_SUPABASE_KEY
);

export async function storeContent(text) {
  try {
    const embedding = await createEmbedding(text);

    const { data, error } = await supabase
      .from('website_docs')
      .insert([{ content: text, embedding }]);

    if (error) {
      console.error('Supabase insert error:', error);
      return null;
    }

    return data;
  } catch (err) {
    console.error('Error storing content:', err);
  }
}
