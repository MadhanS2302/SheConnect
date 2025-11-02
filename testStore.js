// src/pages/testStore.js
import React, { useEffect, useState } from 'react';
import { getSimilarity } from '../utils/embedContent';

export default function TestStore() {
  const [similarities, setSimilarities] = useState([]);

  useEffect(() => {
    async function fetchSimilarity() {
      const result = await getSimilarity(
        "I love coding",
        ["I enjoy programming", "I hate bugs"]
      );
      if (result) {
        setSimilarities(result);
      }
    }
    fetchSimilarity();
  }, []);

  return (
    <div className="p-4">
      <h1 className="text-xl font-bold mb-2">Similarity Results</h1>
      {similarities.length > 0 ? (
        similarities.map((score, index) => (
          <p key={index}>Sentence {index + 1}: {score.toFixed(4)}</p>
        ))
      ) : (
        <p>Loading...</p>
      )}
    </div>
  );
}
