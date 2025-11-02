import { useEffect, useState, useRef } from "react";
import { supabase } from "../supabase.js";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import { Bell } from "lucide-react";
import "react-toastify/dist/ReactToastify.css";

// -------------------------
// Conversation List
// -------------------------
const ConversationList = () => {
  const [conversations, setConversations] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const getConversations = async () => {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (!user || authError) {
        setLoading(false);
        navigate("/login");
        return;
      }

      setUser(user);

      const { data, error } = await supabase
        .from("conversations")
        .select(`
          id,
          participant_one_id,
          participant_two_id,
          participant_one:profiles!conversations_participant_one_id_fkey(id, full_name, profile_picture),
          participant_two:profiles!conversations_participant_two_id_fkey(id, full_name, profile_picture)
        `)
        .or(`participant_one_id.eq.${user.id},participant_two_id.eq.${user.id}`);

      if (error) {
        console.error("Error fetching conversations:", error);
        toast.error("Failed to load conversations.");
      } else {
        setConversations(data);
      }
      setLoading(false);
    };
    getConversations();

    const channel = supabase
      .channel("conversations_updates")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "conversations" },
        (payload) => {
          if (
            payload.new.participant_one_id === user?.id ||
            payload.new.participant_two_id === user?.id
          ) {
            setConversations((prev) => [...prev, payload.new]);
            toast.info("💬 New conversation started!");
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, navigate]);

  if (loading) {
    return <p className="p-4 text-center">Loading conversations...</p>;
  }

  return (
    <div className="p-4 h-full overflow-y-auto">
      <h2 className="text-2xl font-bold text-pink-700 mb-4">
        Your Conversations
      </h2>
      {conversations.length > 0 ? (
        <div className="space-y-2">
          {conversations.map((convo) => {
            const otherPerson =
              convo.participant_one_id === user.id
                ? convo.participant_two
                : convo.participant_one;
            if (!otherPerson) return null;

            return (
              <Link
                to={`/livechat/${convo.id}`}
                key={convo.id}
                className="flex items-center p-3 bg-gray-100 rounded-lg hover:bg-pink-100 transition-colors"
              >
                <img
                  src={
                    otherPerson.profile_picture ||
                    "https://placehold.co/40x40/fbcfe8/db2777?text=SheC"
                  }
                  alt={`${otherPerson.full_name}'s avatar`}
                  className="w-10 h-10 rounded-full mr-3"
                />
                <span className="font-semibold">{otherPerson.full_name}</span>
              </Link>
            );
          })}
        </div>
      ) : (
        <p className="text-gray-500">
          No conversations yet. Start one from a profile!
        </p>
      )}
    </div>
  );
};

// -------------------------
// Chat Window
// -------------------------
const ChatWindow = ({ conversationId }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [user, setUser] = useState(null);
  const messagesEndRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchMessages = async () => {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (!user || authError) {
        navigate("/login");
        return;
      }

      setUser(user);

      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true })
        .limit(50);

      if (error) {
        console.error("Error fetching messages:", error);
        toast.error("Failed to load messages.");
      } else {
        setMessages(data);
      }
    };
    fetchMessages();
  }, [conversationId, navigate]);

  useEffect(() => {
    if (!conversationId) return;

    const channel = supabase
      .channel(`chat_${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !user) return;

    // Insert message
    const { data: insertedMessage, error } = await supabase
      .from("messages")
      .insert([
        {
          content: newMessage,
          sender_id: user.id,
          conversation_id: conversationId,
        },
      ])
      .select()
      .single();

    if (error) {
      console.error("Error sending message:", error.message);
      toast.error("Failed to send message.");
      return;
    }

    setNewMessage("");

    // Find recipient (other participant)
    const { data: convo } = await supabase
      .from("conversations")
      .select("participant_one_id, participant_two_id")
      .eq("id", conversationId)
      .single();

    if (!convo) return;

    const recipientId =
      convo.participant_one_id === user.id
        ? convo.participant_two_id
        : convo.participant_one_id;

    // Get sender name
    const { data: senderProfile } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .single();

    const senderName = senderProfile?.full_name || "Unknown";

    // Insert notification for recipient
    await supabase.from("notifications").insert([
      {
        recipient_id: recipientId,
        sender_name: senderName,
        message_content: insertedMessage.content,
        conversation_id: conversationId,
        is_read: false,
      },
    ]);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex-grow p-4 overflow-y-auto space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${
              msg.sender_id === user?.id ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`p-3 rounded-lg max-w-md ${
                msg.sender_id === user?.id
                  ? "bg-pink-500 text-white"
                  : "bg-gray-200"
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      <form onSubmit={handleSendMessage} className="p-4 border-t flex gap-2">
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          className="flex-grow border rounded p-2 focus:outline-pink-500"
          placeholder="Type a message..."
        />
        <button
          type="submit"
          className="bg-pink-600 text-white px-6 py-2 rounded-lg hover:bg-pink-700"
        >
          Send
        </button>
      </form>
    </div>
  );
};

// -------------------------
// LiveChat Container
// -------------------------
const LiveChat = () => {
  const { conversationId } = useParams();
  const [notifications, setNotifications] = useState([]);
  const [showPanel, setShowPanel] = useState(false);

  useEffect(() => {
    const setupNotifications = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      // Fetch unread notifications initially
      const { data: unread } = await supabase
        .from("notifications")
        .select("*")
        .eq("recipient_id", user.id)
        .eq("is_read", false)
        .order("created_at", { ascending: false });

      setNotifications(unread || []);

      // Subscribe only to notifications for this user
      const channel = supabase
        .channel(`notifications_${user.id}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "notifications",
            filter: `recipient_id=eq.${user.id}`,
          },
          (payload) => {
            setNotifications((prev) => [payload.new, ...prev]);
            toast.info(
              `📩 ${payload.new.sender_name}: ${payload.new.message_content}`,
              { position: "top-right", autoClose: 3000 }
            );
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    };

    setupNotifications();
  }, []);

  return (
    <div className="max-w-4xl mx-auto mt-10 border rounded-lg shadow-lg bg-white h-[70vh] flex relative">
      <button
        onClick={() => setShowPanel((prev) => !prev)}
        className="absolute top-2 right-16 flex items-center bg-pink-100 hover:bg-pink-200 p-2 rounded-full shadow"
      >
        <Bell className="w-6 h-6 text-pink-600" />
        {notifications.length > 0 && (
          <span className="ml-1 text-xs bg-pink-600 text-white rounded-full px-2">
            {notifications.length}
          </span>
        )}
      </button>

      {showPanel && (
        <div className="absolute top-12 right-4 w-64 bg-white border shadow-lg rounded-lg p-3 max-h-80 overflow-y-auto z-50">
          <h3 className="font-semibold mb-2">Notifications</h3>
          {notifications.length > 0 ? (
            notifications.map((note, idx) => (
              <div
                key={idx}
                className="p-2 mb-1 rounded bg-pink-50 text-sm text-gray-800"
              >
                <strong>{note.sender_name || "Unknown"}:</strong>{" "}
                {note.message_content}
              </div>
            ))
          ) : (
            <p className="text-gray-500 text-sm">No new notifications</p>
          )}
        </div>
      )}

      {conversationId ? (
        <div className="flex-1">
          <ChatWindow conversationId={conversationId} />
        </div>
      ) : (
        <div className="flex-1">
          <ConversationList />
        </div>
      )}

      <ToastContainer />
    </div>
  );
};

export default LiveChat;
