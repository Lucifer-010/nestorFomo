import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, X, Send, User, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api';
import { LiveChatMessage } from '../../types';

export const LiveChatWidget: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<LiveChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const [visitorName, setVisitorName] = useState('');
  const [visitorEmail, setVisitorEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchMessages = async (markRead = false) => {
    if (!isAuthenticated) return;
    try {
      const url = `/api/chat/messages/${markRead ? '?read=1' : ''}`;
      const data = await apiRequest<{
        session_id: number | null;
        unread: number;
        messages: LiveChatMessage[];
      }>(url);
      setMessages(data.messages || []);
      setUnreadCount(markRead ? 0 : data.unread || 0);
    } catch {
      // Ignored for guest or offline
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchMessages();
      const interval = setInterval(() => fetchMessages(isOpen), 8000);
      return () => clearInterval(interval);
    }
  }, [isAuthenticated, isOpen]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleOpen = () => {
    setIsOpen(!isOpen);
    if (!isOpen) {
      fetchMessages(true);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const text = inputText.trim();
    setInputText('');
    setLoading(true);

    try {
      const payload: any = { message: text };
      if (!isAuthenticated) {
        payload.name = visitorName || 'Visitor';
        payload.email = visitorEmail || '';
      }
      const data = await apiRequest<{ ok: boolean; message: LiveChatMessage }>('/api/chat/send/', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (data.ok && data.message) {
        setMessages((prev) => [...prev, data.message]);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to send message. Please log in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Floating launcher button */}
      {!isOpen && (
        <button
          onClick={handleOpen}
          className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-500 text-white shadow-xl shadow-emerald-500/25 hover:scale-105 hover:shadow-emerald-500/40 active:scale-95 transition-all"
          aria-label="Open Live Chat"
        >
          <MessageSquare className="h-6 w-6" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-xs font-bold text-white shadow-md animate-bounce">
              {unreadCount}
            </span>
          )}
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div className="flex h-[520px] w-[360px] sm:w-[400px] flex-col rounded-2xl border border-slate-800 bg-dark-900 shadow-2xl backdrop-blur-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-6 duration-200">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-800 bg-gradient-to-r from-dark-850 to-dark-800 p-4">
            <div className="flex items-center gap-3">
              <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
                <ShieldCheck className="h-5 w-5" />
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-dark-900"></span>
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">NovaVest Support</h3>
                <p className="text-[11px] text-emerald-400 font-medium">Online · Direct Institutional Desk</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Messages Container */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-dark-950/50">
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-3 text-xs text-slate-300">
              Welcome to NovaVest Safe Capital. Our live trading advisors and technical support desk are active 24/7. Ask questions regarding accounts, funding, or copy trading.
            </div>

            {messages.map((m) => {
              const isAdmin = m.sender_type === 'admin';
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isAdmin ? 'items-start' : 'items-end'}`}
                >
                  <span className="text-[10px] text-slate-500 mb-1 px-1">
                    {m.sender_name} · {m.created_at}
                  </span>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs shadow-md ${
                      isAdmin
                        ? 'rounded-tl-sm bg-slate-800 text-slate-100 border border-slate-700/60'
                        : 'rounded-tr-sm bg-emerald-600 text-white font-medium'
                    }`}
                  >
                    {m.body}
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Footer */}
          <form onSubmit={handleSend} className="border-t border-slate-800 bg-dark-900 p-3">
            <div className="relative flex items-center">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Type your message..."
                disabled={loading}
                className="w-full rounded-xl border border-slate-800 bg-dark-850 px-3.5 py-2.5 pr-11 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || loading}
                className="absolute right-1.5 flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500 text-white transition-all disabled:opacity-30 disabled:hover:bg-emerald-500 hover:bg-emerald-400"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
