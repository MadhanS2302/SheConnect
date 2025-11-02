import React, { useEffect, useState, useRef, useCallback } from "react";
import { supabase } from "../supabase.js";
import { Bell, CheckCheck } from "lucide-react";

export default function NotificationBell() {
  const [userId, setUserId] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const channelRef = useRef(null);

  // Fetch unread notifications
  const fetchUnread = useCallback(async (uid) => {
    if (!uid) return;
    setIsLoading(true);
    const { data, error } = await supabase
      .from("notifications")
      .select("id, sender_name, message_content")
      .eq("recipient_id", uid)
      .eq("is_read", false)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("NotificationBell: Error fetching:", error);
    } else {
      setNotifications(data || []);
    }
    setIsLoading(false);
  }, []);

  // Get logged in user
  useEffect(() => {
    const getCurrentUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserId(user.id);
      } else {
        setIsLoading(false);
      }
    };
    getCurrentUser();
  }, []);

  // Fetch initial unread notifications
  useEffect(() => {
    if (userId) {
      fetchUnread(userId);
    }
  }, [userId, fetchUnread]);

  // Subscribe to real-time notifications
  useEffect(() => {
    if (!userId || channelRef.current) return;

    const channel = supabase
      .channel(`notifications_for_${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `recipient_id=eq.${userId}`,
        },
        (payload) => {
          setNotifications((current) => [payload.new, ...current]);
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [userId]);

  const handleBellClick = () => {
    setIsOpen((prev) => !prev);
    if (!isOpen) fetchUnread(userId);
  };

  const markAllAsRead = async () => {
    if (!userId || notifications.length === 0) return;
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("recipient_id", userId)
      .eq("is_read", false);
    setNotifications([]);
    setIsOpen(false);
  };

  const unreadCount = notifications.length;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleBellClick}
        className="relative p-2 rounded-full bg-white shadow-md hover:bg-gray-100 transition-colors"
      >
        <Bell className="h-6 w-6 text-pink-700" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-5 h-5 flex items-center justify-center rounded-full border-2 border-white font-bold">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white border rounded-lg shadow-xl z-50 animate-fade-in-down">
          <div className="flex justify-between items-center px-4 py-2 border-b">
            <h3 className="font-semibold text-gray-800">Notifications</h3>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="text-sm font-medium text-pink-600 hover:underline focus:outline-none"
              >
                Mark all as read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {isLoading ? (
              <p className="p-4 text-sm text-center text-gray-500">Loading...</p>
            ) : unreadCount > 0 ? (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className="px-4 py-3 text-sm border-b last:border-b-0 hover:bg-gray-50"
                >
                  <p className="text-gray-800">
                    <span className="font-bold">{n.sender_name}</span>:{" "}
                    {n.message_content}
                  </p>
                </div>
              ))
            ) : (
              <div className="p-4 text-center text-gray-500">
                <CheckCheck className="mx-auto h-8 w-8 text-green-500 mb-2" />
                <p className="font-semibold">You're all caught up!</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
