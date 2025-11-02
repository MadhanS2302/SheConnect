import React, { useEffect, useState } from 'react';
import { Routes, Route, Link, Navigate } from 'react-router-dom';
import { supabase } from './supabase.js';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { Bot} from 'lucide-react'; // Import Bot + Close icon

// --- Page Imports ---
import Home from './pages/home.js';
import Entrepreneurs from './pages/Entrepreneurs.js';
import InvestorPortal from './pages/InvestorPortal.js';
import LiveChat from './pages/LiveChat.js';
import AiGuide from './pages/AiGuide.js';
import AboutUs from './pages/AboutUs.js';
import Register from './pages/Register.js';
import Login from './pages/Login.js';
import Verify from './pages/verify.js';
import NotificationBell from './component/NotificationBell.js';

function App() {
  const [session, setSession] = useState(null);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [showAiGuide, setShowAiGuide] = useState(false); // State to toggle AI Guide

  // --- Session Handling ---
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setLoadingInitial(false);
    });
    return () => subscription.unsubscribe();
  }, []);
  
  // --- Real-Time Notification Listener ---
  useEffect(() => {
    let notificationChannel;

    const fetchInitialNotifications = async (userId) => {
        const { data } = await supabase
            .from('notifications')
            .select('*')
            .eq('recipient_id', userId)
            .eq('is_read', false)
            .order('created_at', { ascending: false });
        if (data) setNotifications(data);
    };

    if (session?.user) {
      fetchInitialNotifications(session.user.id);

      notificationChannel = supabase
        .channel(`notifications_for_${session.user.id}`)
        .on(
          'postgres_changes',
          { 
            event: 'INSERT', 
            schema: 'public', 
            table: 'notifications',
            filter: `recipient_id=eq.${session.user.id}`
          },
          (payload) => {
            setNotifications(prev => [payload.new, ...prev]);
            toast.info(`💬 New message from ${payload.new.sender_name}`);
          }
        )
        .subscribe();
    } else {
        setNotifications([]); // Clear notifications on logout
    }

    return () => {
      if (notificationChannel) {
        supabase.removeChannel(notificationChannel);
      }
    };
  }, [session]);

  const clearNotifications = async () => {
      if (!session?.user || notifications.length === 0) return;
      const notificationIds = notifications.map(n => n.id);
      
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .in('id', notificationIds);
      
      if (!error) {
          setNotifications([]);
      }
  };

  if (loadingInitial) {
    return <div>Loading...</div>;
  }

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <ToastContainer position="top-right" />
      <nav className="bg-white shadow-md py-4 px-8 flex justify-between items-center">
        <div className="flex items-center space-x-8">
            <h1 className="text-2xl font-bold text-pink-600">Idea to Impact</h1>
            <ul className="flex space-x-6 text-lg font-medium">
                <li><Link to="/" className="hover:text-pink-600">Home</Link></li>
                <li><Link to="/entrepreneurs" className="hover:text-pink-600">Entrepreneurs</Link></li>
                <li><Link to="/investors" className="hover:text-pink-600">Investor Portal</Link></li>
                <li><Link to="/about" className="hover:text-pink-600">About Us</Link></li>
            </ul>
        </div>
        <div className="flex items-center space-x-4">
          {session ? (
            <>
              <NotificationBell notifications={notifications} onClear={clearNotifications} />
              
              {/* --- Helper Bot Button --- */}
              <button
                onClick={() => setShowAiGuide(prev => !prev)}
                className="flex items-center space-x-2 bg-pink-600 text-white px-4 py-2 rounded-full shadow-md hover:bg-pink-700 transition-all"
              >
                <Bot className="w-5 h-5" />
                <span>Helper Bot</span>
              </button>

              <button onClick={() => supabase.auth.signOut()} className="text-pink-600 hover:underline">Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-pink-600 font-semibold hover:underline">Login</Link>
              <Link to="/register" className="bg-pink-600 text-white px-4 py-2 rounded hover:bg-pink-700">Register</Link>
            </>
          )}
        </div>
      </nav>

      {showAiGuide && (
  <div className="fixed top-20 right-6 w-96 h-[500px] bg-white shadow-2xl border rounded-2xl overflow-hidden z-50 flex flex-col">
    <div className="flex justify-between items-center bg-pink-600 text-white px-4 py-2">
      <span className="font-semibold">Helper Bot</span>
      <button onClick={() => setShowAiGuide(false)}>✕</button>
    </div>
    <div className="flex-grow overflow-y-auto">
      {/* Hide AiGuide's own header */}
      <AiGuide hideHeader />
    </div>
  </div>
)}

      
      <div className="flex-grow">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/entrepreneurs" element={<Entrepreneurs />} />
          <Route path="/investors" element={<InvestorPortal />} />
          <Route path="/livechat/:conversationId?" element={<LiveChat />} />
          <Route path="/about" element={<AboutUs />} />
          <Route path="/verify" element={<Verify />} />
          <Route path="/login" element={!session ? <Login /> : <Navigate to="/" />} />
          <Route path="/register" element={!session ? <Register /> : <Navigate to="/" />} />
        </Routes>
      </div>
      <footer className="bg-white text-center py-4 text-sm text-pink-600 font-medium shadow-inner">
        &copy; {new Date().getFullYear()} Empowering Women Entrepreneurs: Idea to Impact
      </footer>
    </div>
  );
}

export default App;
