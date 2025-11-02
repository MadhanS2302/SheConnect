import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../supabase.js';
import { useNavigate } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import { motion } from 'framer-motion';
import 'react-toastify/dist/ReactToastify.css';

const ChatWindow = ({ conversationId, onClose }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [user, setUser] = useState(null);
  const [recipientName, setRecipientName] = useState('');
  const messagesEndRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchMessages = async () => {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (!user || authError) {
        toast.error('You must be logged in to chat.');
        navigate('/login');
        return;
      }
      setUser(user);

      const { data: conversation } = await supabase
        .from('conversations')
        .select('participant_one_id, participant_two_id')
        .eq('id', conversationId)
        .single();

      const recipientId =
        conversation.participant_one_id === user.id
          ? conversation.participant_two_id
          : conversation.participant_one_id;

      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', recipientId)
        .maybeSingle();

      setRecipientName(profile?.full_name || 'Unknown');

      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

      setMessages(data || []);
    };

    fetchMessages();
  }, [conversationId, navigate]);

  useEffect(() => {
    if (!conversationId || !user) return;

    const channel = supabase
      .channel(`chat_${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        async (payload) => {
          setMessages((prev) => [...prev, payload.new]);

          if (payload.new.sender_id !== user.id) {
            const { data: senderProfile } = await supabase
              .from('profiles')
              .select('full_name')
              .eq('id', payload.new.sender_id)
              .single();

            const senderName = senderProfile?.full_name || 'Unknown';
            toast.info(`📩 ${senderName}: ${payload.new.content}`);
          }
        }
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [conversationId, user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !user) return;

    await supabase.from('messages').insert([
      {
        content: newMessage,
        sender_id: user.id,
        conversation_id: conversationId,
      },
    ]);
    setNewMessage('');
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
      <div className="bg-white rounded-lg w-full max-w-lg h-[80vh] flex flex-col">
        <div className="flex justify-between items-center p-4 border-b">
          <h3 className="text-lg font-semibold text-pink-700">
            Chat with {recipientName}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            ✕
          </button>
        </div>
        <div className="flex flex-col flex-grow">
          <div className="flex-grow p-4 overflow-y-auto space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.sender_id === user?.id ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`p-3 rounded-lg max-w-md ${
                    msg.sender_id === user?.id
                      ? 'bg-pink-500 text-white'
                      : 'bg-gray-200'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
          <form
            onSubmit={handleSendMessage}
            className="p-4 border-t flex gap-2"
          >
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
      </div>
    </div>
  );
};

const InvestorPortal = () => {
  const [investors, setInvestors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedConversationId, setSelectedConversationId] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchInvestors = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select(
          'id, full_name, profile_picture, company, bio, linkedin'
        )
        .eq('role', 'investor');

      if (error) {
        toast.error('Failed to load investors.');
      } else {
        setInvestors(data);
      }
      setLoading(false);
    };

    fetchInvestors();
  }, []);

  const startChat = async (investorId) => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      toast.error('You must be logged in to start a chat.');
      navigate('/login');
      return;
    }

    const { data: existing } = await supabase
      .from('conversations')
      .select('id')
      .or(
        `and(participant_one_id.eq.${user.id},participant_two_id.eq.${investorId}),and(participant_one_id.eq.${investorId},participant_two_id.eq.${user.id})`
      )
      .maybeSingle();

    if (existing) {
      setSelectedConversationId(existing.id);
    } else {
      const { data: newConvo } = await supabase
        .from('conversations')
        .insert({
          participant_one_id: user.id,
          participant_two_id: investorId,
        })
        .select()
        .single();

      if (newConvo) setSelectedConversationId(newConvo.id);
    }
  };

  if (loading) {
    return (
      <p className="text-center text-pink-600 text-xl mt-10">
        Loading Investor Profiles...
      </p>
    );
  }

  return (
    <div className="p-8 bg-pink-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        {/* Animated Gradient Title */}
        <motion.h1
          className="text-5xl font-extrabold mb-4 text-center bg-gradient-to-r from-pink-500 via-purple-500 to-yellow-400 bg-clip-text text-transparent"
          initial={{ opacity: 0, y: -40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }}
        >
          Meet Our Investors
        </motion.h1>

        <p className="text-lg text-gray-600 text-center mb-10">
          Connect with experienced investors dedicated to supporting women-led
          startups.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {investors.map((investor) => (
            <motion.div
              key={investor.id}
              className="bg-white rounded-xl shadow-lg overflow-hidden transform hover:-translate-y-2 transition-transform duration-300 p-6"
              whileHover={{ scale: 1.05 }}
            >
              <div className="flex flex-col items-center text-center">
                <img
                  src={
                    investor.profile_picture ||
                    'https://placehold.co/128x128/fbcfe8/db2777?text=SheC'
                  }
                  alt={investor.full_name || 'Investor profile'}
                  className="w-32 h-32 rounded-full object-cover mb-4 border-4 border-pink-200"
                />
                <h3 className="text-2xl font-bold text-pink-800">
                  {investor.full_name}
                </h3>
                <p className="text-md font-semibold text-gray-700 mt-1">
                  {investor.company || 'Venture Capital'}
                </p>
                <p className="text-gray-600 mt-3 text-base">
                  {investor.bio || 'Passionate about funding innovative ideas.'}
                </p>
                {investor.linkedin && (
                  <a
                    href={investor.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 bg-pink-600 text-white font-semibold py-2 px-5 rounded-lg hover:bg-pink-700 transition-colors"
                  >
                    View LinkedIn
                  </a>
                )}
                <button
                  onClick={() => startChat(investor.id)}
                  className="bg-pink-500 text-white px-4 py-2 rounded mt-4 hover:bg-pink-600 transition-colors"
                >
                  Start Chat
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
      {selectedConversationId && (
        <ChatWindow
          conversationId={selectedConversationId}
          onClose={() => setSelectedConversationId(null)}
        />
      )}
      <ToastContainer />
    </div>
  );
};

export default InvestorPortal;
