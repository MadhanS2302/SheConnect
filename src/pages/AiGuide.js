// src/pages/AiGuide.js
import React, { useState } from "react";

function AiGuide({ onClose, hideHeader }) {
  const [messages, setMessages] = useState([
    {
      role: "ai",
      content:
        "👋 Hi there! I’m your AI Guide. How can I assist you today?",
    },
  ]);
  const [input, setInput] = useState("");

  const sendMessage = async () => {
    if (!input.trim()) return;

    // Add user message
    const newMessages = [...messages, { role: "user", content: input }];
    setMessages(newMessages);
    setInput("");

    try {
      const res = await fetch("http://localhost:5800/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: input,
          history: newMessages,
        }),
      });

      const data = await res.json();
      setMessages([...newMessages, { role: "ai", content: data.reply }]);
    } catch (err) {
      console.error(err);
      setMessages([
        ...newMessages,
        {
          role: "ai",
          content: "⚠️ Sorry, I couldn’t connect to the AI service.",
        },
      ]);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Show blue header only if hideHeader is false */}
      {!hideHeader && (
        <div className="bg-blue-600 text-white p-2 flex justify-between items-center rounded-t-lg">
          <span className="font-semibold">Helper Bot</span>
          <button
            onClick={onClose}
            className="text-white hover:text-gray-200"
          >
            ✕
          </button>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 border-x border-b p-3 overflow-y-auto bg-gray-50">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`mb-2 ${msg.role === "user" ? "text-right" : "text-left"}`}
          >
            <span
              className={`inline-block px-3 py-2 rounded-lg ${
                msg.role === "user"
                  ? "bg-blue-500 text-white"
                  : "bg-gray-200"
              }`}
            >
              {msg.content}
            </span>
          </div>
        ))}
      </div>

      {/* Input */}
      <div className="flex border-t">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          placeholder="Type your question..."
          className="flex-1 px-3 py-2 outline-none"
        />
        <button onClick={sendMessage} className="bg-blue-600 text-white px-4">
          Send
        </button>
      </div>
    </div>
  );
}

export default AiGuide;
