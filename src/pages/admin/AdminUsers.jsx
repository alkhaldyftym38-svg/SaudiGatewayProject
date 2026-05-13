import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { MessageSquare, Loader2, Mail, Clock, CheckCircle2 } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useApp } from '../../context/AppContext';

export default function AdminUsers() {
  const { language } = useApp();
  const ar = language === 'ar';
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const { data: m } = await supabase
        .from('support_messages')
        .select('*')
        .order('created_at', { ascending: false });
      if (m) setMessages(m);
      setLoading(false);
    };
    load();
  }, []);

  const fmt = (d) => d ? new Date(d).toLocaleDateString(ar ? 'ar-SA' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—';

  return (
    <div className="min-h-screen bg-surface pt-24 pb-16 px-4 sm:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <MessageSquare className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold text-on-surface">
            {ar ? 'رسائل الدعم' : 'Support Messages'}
          </h1>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-gold" /></div>
        ) : (
          <div className="space-y-4">
            {messages.length === 0 && (
              <p className="text-center text-on-surface-variant py-12">{ar ? 'لا توجد رسائل' : 'No messages yet'}</p>
            )}
            {messages.map(msg => (
              <motion.div key={msg.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                className="bg-surface-container-lowest rounded-2xl border border-outline-variant/10 shadow-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-0.5">
                      <p className="font-bold text-on-surface">{msg.name}</p>
                      {msg.subject && (
                        <span className="px-2 py-0.5 rounded-full bg-surface-container text-xs text-on-surface-variant">{msg.subject}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-on-surface-variant">
                      <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{msg.email}</span>
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{fmt(msg.created_at)}</span>
                    </div>
                  </div>
                  <CheckCircle2 className="w-5 h-5 text-outline-variant" />
                </div>
                <p className="text-on-surface-variant text-sm leading-relaxed bg-surface rounded-xl px-4 py-3">
                  {msg.message}
                </p>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
