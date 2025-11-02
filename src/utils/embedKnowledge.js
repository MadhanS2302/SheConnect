import { searchKnowledge } from './searchKnowledge.js';

const testSearch = async () => {
  const results = await searchKnowledge('How do I register on the platform?');
  console.log('Top Matches:', results);
};

testSearch();
