import express from "express";
import fs from "fs";
import cors from "cors";
import bodyParser from "body-parser";
import { pipeline } from "@xenova/transformers";

const app = express();
const PORT = 5800;

app.use(cors());
app.use(bodyParser.json());

// --------------------
// Globals
// --------------------
let extractor = null;
let generator = null;
let knowledge = [];

// --------------------
// Load knowledge base
// --------------------
function loadKnowledgeBase() {
  try {
    const data = fs.readFileSync("knowledge.json", "utf8");
    knowledge = JSON.parse(data);
    console.log("✅ Knowledge base loaded with", knowledge.length, "files.");
  } catch (err) {
    console.error("⚠️ Error loading knowledge base:", err);
  }
}
loadKnowledgeBase();

// --------------------
// AI Models Init
// --------------------
async function initModels() {
  extractor = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2");
  generator = await pipeline("text2text-generation", "Xenova/flan-t5-base");
  console.log("✅ Models loaded.");
}
initModels();

// --------------------
// Utility: Similarity
// --------------------
function cosineSimilarity(vecA, vecB) {
  const dot = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
  const magA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
  const magB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
  return dot / (magA * magB);
}

// --------------------
// Utility: Clean reply
// --------------------
function cleanReply(text) {
  let reply = text.trim();
  reply = reply.replace(/^answer\s*:\s*[a-z]\s*/i, "").trim();
  return reply;
}

// --------------------
// Chat endpoint
// --------------------
app.post("/chat", async (req, res) => {
  try {
    const { message } = req.body;
    console.log("Received message:", message);

    if (!message) {
      return res.status(400).json({ error: "Missing 'message' in request body" });
    }

    const lowerMsg = message.toLowerCase().trim();

    // 1️⃣ Greeting handler
    const greetings = ["hi", "hello", "hey", "good morning", "good evening", "thanks", "hii"];
    if (greetings.includes(lowerMsg)) {
      return res.json({
        reply: "Hi there! 👋 I’m your SheConnect AI Guide. How can I assist you today?",
      });
    }

    // 2️⃣ Direct file match (priority check for all 9 knowledge files)
    const keywordToFile = {
      "register as an entrepreneur": "entrepreneur",
      "entrepreneur": "entrepreneur",
      "register as an investor": "investor",
      "investor": "investor",
      "livechat": "livechat",
      "live chat": "livechat",
      "about": "about",
      "home": "home",
      "login": "login",
      "register": "register",
      "ai guide": "aiguide",
    };

    for (const [keyword, filename] of Object.entries(keywordToFile)) {
      if (lowerMsg.includes(keyword)) {
        const doc = knowledge.find((k) =>
          k.filename.toLowerCase().includes(filename)
        );
        if (doc) {
          return res.json({ reply: doc.content });
        }
      }
    }

    // 3️⃣ Website guidance fallback
    const websiteTopics = ["about", "entrepreneurs", "investors", "home", "login", "register", "live chat", "ai guide"];
    const isWebsiteQuery = websiteTopics.some((topic) => lowerMsg.includes(topic));

    if (isWebsiteQuery && generator) {
      const guidanceContext = `
        SheConnect is your hub for connecting with opportunities. 
        - About Us: Learn about our mission and team.
        - Entrepreneurs: Discover resources and support for entrepreneurs.
        - Investors: Explore details on the Investor Portal.
        - Home: Overview of SheConnect.
        - Login/Register: Sign in or create an account.
        - Live Chat: Connect with others in real time.
        - AI Guide: Ask me questions to navigate the platform.
      `;

      const prompt = `You are SheConnect AI Guide. 
Respond in a natural, friendly, and step-by-step way. 
Always provide practical guidance to help the user.

Context:
${guidanceContext}

User: ${message}
AI (step-by-step answer):`;

      const output = await generator(prompt, { max_new_tokens: 200 });
      const reply = output[0]?.generated_text || "I’d love to guide you! Just ask about any page or feature.";
      return res.json({ reply });
    }

    // 4️⃣ Knowledge base retrieval (semantic search)
    if (!knowledge || knowledge.length === 0) {
      return res.json({
        reply:
          "Sorry, I don’t have any knowledge base yet. You can still ask me about SheConnect’s pages and features!",
      });
    }

    if (!generator) {
      return res.json({
        reply: "Sorry, my AI models aren’t loaded yet. Try a simple query or check back later!",
      });
    }

    const emb = await extractor(message, { pooling: "mean", normalize: true });
    const q = Array.from(emb);

    const scored = knowledge.map((item) => ({
      filename: item.filename,
      content: item.content,
      score: cosineSimilarity(q, item.embedding),
    }));

    const top = scored.sort((a, b) => b.score - a.score).slice(0, 3);
    const context = top.map((t) => t.content).join("\n");

    const prompt = `You are SheConnect AI Guide. 
Always answer in a friendly, natural tone. 
Give **clear, step-by-step guidance** using the context below if it’s relevant.
If the context isn’t relevant, politely explain what the user can do.

Context:
${context}

User: ${message}
AI (step-by-step answer):`;

    const output = await generator(prompt, { max_new_tokens: 200 });
    let reply =
      output[0]?.generated_text ||
      "Sorry, I couldn’t find a good match for your query. Try asking something else!";
    reply = cleanReply(reply);

    res.json({ reply, sources: top });
  } catch (err) {
    console.error("❌ Server error details:", err.stack);
    res.status(500).json({ error: err.message || String(err) });
  }
});

// --------------------
// Start Server
// --------------------
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
