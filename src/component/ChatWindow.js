// src/component/ChatWindow.js
import React, { useEffect, useRef, useState } from "react";
import { supabase } from "../supabase.js";

export default function ChatWindow({ conversationId, onClose, title = "Chat" }) {
  const [messages, setMessages] = useState([]);
  const [userId, setUserId] = useState(null);
  const [input, setInput] = useState("");
  const [recipientId, setRecipientId] = useState(null);
  const [profile, setProfile] = useState(null); // store current user profile
  const bottomRef = useRef(null);

  // ✅ Get logged-in user's ID and profile once
  useEffect(() => {
    const getUser = async () => {
      const { data } = await supabase.auth.getUser();
      const id = data?.user?.id || null;
      setUserId(id);

      if (id) {
        const { data: prof } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("id", id)
          .single();
        setProfile(prof);
      }
    };
    getUser();
  }, []);

  // ✅ Load conversation details and messages
  useEffect(() => {
    if (!conversationId || !userId) return;

    const fetchConversationAndMessages = async () => {
      // Find the recipient (other participant in conversation)
      const { data: convo, error: convoError } = await supabase
        .from("conversations")
        .select("participant_one_id, participant_two_id")
        .eq("id", conversationId)
        .single();

      if (convoError) {
        console.error("Error fetching conversation:", convoError);
        return;
      }

      if (convo) {
        const otherParticipant =
          convo.participant_one_id === userId
            ? convo.participant_two_id
            : convo.participant_one_id;
        setRecipientId(otherParticipant);
      }

      // Fetch all messages for this conversation
      const { data: msgs, error: msgsError } = await supabase
        .from("messages")
        .select("id, created_at, content, sender_id")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });

      if (msgsError) {
        console.error("Error fetching messages:", msgsError);
      } else {
        setMessages(msgs || []);
      }
    };

    fetchConversationAndMessages();

    // Subscribe to new messages in this conversation
    const channel = supabase
      .channel(`messages_convo_${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          setMessages((prevMessages) => [...prevMessages, payload.new]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, userId]);

  // ✅ Auto-scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ✅ Handle sending a message + creating notification
  const sendMessage = async (e) => {
    e?.preventDefault?.();
    if (!input.trim() || !userId || !conversationId || !recipientId) {
      if (!recipientId) console.error("Cannot send message: Recipient ID is unknown.");
      return;
    }

    const content = input.trim();

    // Insert into messages
    const { error: messageError } = await supabase.from("messages").insert({
      content,
      sender_id: userId,
      conversation_id: conversationId,
    });

    if (messageError) {
      console.error("Error sending message:", messageError);
      return;
    }

    // Insert into notifications
    const { error: notifError } = await supabase.from("notifications").insert({
      recipient_id: recipientId,
      sender_name: profile?.full_name || "Someone",
      message_content: content.length > 30 ? `${content.substring(0, 30)}...` : content,
      conversation_id: conversationId,
      is_read: false,
    });

    if (notifError) {
      console.error("Error inserting notification:", notifError);
    } else {
      console.log("✅ Notification created for recipient:", recipientId);
    }

    setInput("");
  };

  // ✅ JSX return
  return (
    <div className="relative flex flex-col w-full h-full max-h-[70vh] rounded-2xl overflow-hidden shadow-2xl border">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-pink-600 text-white shadow-md">
        <h3 className="font-bold text-lg">{title}</h3>
        <button
          onClick={onClose}
          className="rounded-full w-8 h-8 flex items-center justify-center text-xl font-bold hover:bg-white/20 transition-colors"
          aria-label="Close chat"
          title="Close"
        >
          &times;
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 bg-pink-50">
        {messages.length === 0 && (
          <div className="text-center text-gray-500 text-sm mt-4">
            Say hello and start the conversation! 👋
          </div>
        )}
        {messages.map((m) => {
          const isMine = m.sender_id === userId;
          return (
            <div
              key={m.id}
              className={`flex w-full my-2 ${isMine ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] px-4 py-2 rounded-2xl text-sm shadow-sm ${
                  isMine
                    ? "bg-pink-600 text-white rounded-br-lg"
                    : "bg-white text-gray-800 border rounded-bl-lg"
                }`}
              >
                <div className="whitespace-pre-wrap break-words">{m.content}</div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input Form */}
      <form onSubmit={sendMessage} className="p-3 bg-white border-t flex items-center gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a message…"
          className="flex-1 bg-gray-100 border-transparent rounded-full px-4 py-2 outline-none focus:ring-2 focus:ring-pink-400"
        />
        <button
          type="submit"
          disabled={!input.trim()}
          className="bg-pink-600 text-white w-10 h-10 rounded-full flex items-center justify-center hover:bg-pink-700 disabled:bg-gray-300 transition-transform transform active:scale-95"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="22" y1="2" x2="11" y2="13"></line>
            <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
          </svg>
        </button>
      </form>
    </div>
  );
}
