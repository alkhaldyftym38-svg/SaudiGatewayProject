import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import {
  MessageSquare, Mail, Phone, Headphones, Send,
  CheckCircle, Clock, Users, ArrowRight
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabaseClient';
import { PageHeroLight, LightHeroBadge } from '../components/layout/PageHeroLight';

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};
const stagger = { visible: { transition: { staggerChildren: 0.1 } } };

export default function Support() {
  const { t } = useTranslation();
  const { isRTL, language, sessionUser } = useApp();
  const lang = language;
  const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSendError('');
    setSending(true);
    const { error } = await supabase.from('support_messages').insert({
      name: formData.name,
      email: formData.email,
      subject: formData.subject || null,
      message: formData.message,
      user_id: sessionUser?.id ?? null,
    });
    setSending(false);
    if (error) {
      setSendError(lang === 'ar' ? 'حدث خطأ، حاول مرة أخرى' : 'Something went wrong, please try again.');
      return;
    }
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-surface" dir={isRTL ? 'rtl' : 'ltr'}>
      <PageHeroLight
        badge={
          <motion.span
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="inline-block"
          >
            <LightHeroBadge icon={Headphones}>{t('nav.support')}</LightHeroBadge>
          </motion.span>
        }
        title={t('support.title')}
        subtitle={t('support.subtitle')}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="grid lg:grid-cols-3 gap-10">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={stagger}
            className="space-y-4"
          >
            {[
              {
                icon: MessageSquare, title: t('support.chat'), color: '#C9A84C',
                desc: lang === 'ar' ? 'تحدث مع فريق الدعم مباشرة الآن' : 'Chat with our support team right now',
                action: lang === 'ar' ? 'ابدأ المحادثة' : 'Start Chat', available: true
              },
              {
                icon: Phone, title: t('support.phone'), color: '#006C35',
                desc: lang === 'ar' ? '+966 11 000 0000' : '+966 11 000 0000',
                action: lang === 'ar' ? 'اتصل الآن' : 'Call Now', available: true
              },
              {
                icon: Mail, title: t('support.email'), color: '#2563EB',
                desc: 'support@saudigateway.sa',
                action: lang === 'ar' ? 'أرسل بريد' : 'Send Email', available: true
              },
            ].map((opt, i) => (
              <motion.div key={i} variants={fadeUp} className="bg-surface-container-lowest rounded-2xl border border-outline-variant/10 p-5 flex items-center gap-4 shadow-card hover:shadow-majlis transition-all duration-300 cursor-pointer group">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform"
                  style={{ background: `${opt.color}15` }}
                >
                  <opt.icon className="w-6 h-6" style={{ color: opt.color }} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-0.5">
                    <h3 className="font-bold text-on-surface">{opt.title}</h3>
                    {opt.available && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-primary-container/15 text-primary">
                        {t('support.hours')}
                      </span>
                    )}
                  </div>
                  <p className="text-on-surface-variant text-sm">{opt.desc}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-on-surface-variant group-hover:text-gold transition-colors" />
              </motion.div>
            ))}
            <motion.div variants={fadeUp} className="bg-surface-container-lowest rounded-2xl border border-outline-variant/10 p-5 mt-6 shadow-card">
              <h3 className="font-bold text-on-surface mb-4">
                {lang === 'ar' ? 'إحصائيات الدعم' : 'Support Stats'}
              </h3>
              {[
                { icon: Clock, label: lang === 'ar' ? 'متوسط وقت الرد' : 'Avg. Response Time', value: '< 2 min' },
                { icon: CheckCircle, label: lang === 'ar' ? 'مشكلات محلولة' : 'Issues Resolved', value: '98.5%' },
                { icon: Users, label: lang === 'ar' ? 'عملاء سعداء' : 'Happy Customers', value: '1M+' },
              ].map((s, i) => (
                <div key={i} className="flex items-center gap-3 py-2.5 border-b border-outline-variant/15 last:border-0">
                  <s.icon className="w-4 h-4 text-gold" />
                  <span className="text-on-surface-variant text-sm flex-1">{s.label}</span>
                  <span className="font-bold text-on-surface text-sm tabular-nums">{s.value}</span>
                </div>
              ))}
            </motion.div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: isRTL ? -30 : 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="lg:col-span-2"
          >
            {submitted ? (
              <div className="bg-surface-container-lowest rounded-3xl border border-outline-variant/10 p-12 text-center h-full flex flex-col items-center justify-center shadow-card">
                <div className="w-20 h-20 rounded-full bg-primary-container/15 flex items-center justify-center mx-auto mb-6">
                  <CheckCircle className="w-10 h-10 text-primary-container" />
                </div>
                <h3 className="text-2xl font-bold text-on-surface mb-3">
                  {lang === 'ar' ? 'تم إرسال رسالتك!' : 'Message Sent!'}
                </h3>
                <p className="text-on-surface-variant mb-8 max-w-sm">
                  {lang === 'ar'
                    ? 'سيتواصل معك فريق الدعم خلال ساعتين'
                    : 'Our support team will get back to you within 2 hours'}
                </p>
                <button
                  onClick={() => setSubmitted(false)}
                  className="btn-primary"
                >
                  {lang === 'ar' ? 'إرسال رسالة أخرى' : 'Send Another Message'}
                </button>
              </div>
            ) : (
              <div className="bg-surface-container-lowest rounded-3xl border border-outline-variant/10 p-8 shadow-card">
                <h2 className="text-2xl font-bold text-on-surface mb-6">
                  {lang === 'ar' ? 'أرسل رسالة' : 'Send a Message'}
                </h2>
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-medium text-on-surface mb-1.5">
                        {lang === 'ar' ? 'الاسم' : 'Full Name'}
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={e => setFormData({ ...formData, name: e.target.value })}
                        className="input-field"
                        placeholder={lang === 'ar' ? 'محمد العتيبي' : 'John Doe'}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-on-surface mb-1.5">
                        {lang === 'ar' ? 'البريد الإلكتروني' : 'Email'}
                      </label>
                      <input
                        type="email"
                        required
                        value={formData.email}
                        onChange={e => setFormData({ ...formData, email: e.target.value })}
                        className="input-field"
                        placeholder="you@example.com"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-on-surface mb-1.5">
                      {lang === 'ar' ? 'الموضوع' : 'Subject'}
                    </label>
                    <select
                      value={formData.subject}
                      onChange={e => setFormData({ ...formData, subject: e.target.value })}
                      className="input-field"
                    >
                      <option value="">{lang === 'ar' ? 'اختر موضوعاً' : 'Select a topic'}</option>
                      <option>{lang === 'ar' ? 'الخدمات الحكومية' : 'Government Services'}</option>
                      <option>{lang === 'ar' ? 'السياحة والتأشيرة' : 'Tourism & Visa'}</option>
                      <option>{lang === 'ar' ? 'الاستثمار' : 'Investment'}</option>
                      <option>{lang === 'ar' ? 'التراث' : 'Heritage'}</option>
                      <option>{lang === 'ar' ? 'مشكلة تقنية' : 'Technical Issue'}</option>
                      <option>{lang === 'ar' ? 'أخرى' : 'Other'}</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-on-surface mb-1.5">
                      {lang === 'ar' ? 'الرسالة' : 'Message'}
                    </label>
                    <textarea
                      rows={5}
                      required
                      value={formData.message}
                      onChange={e => setFormData({ ...formData, message: e.target.value })}
                      className="input-field resize-none"
                      placeholder={lang === 'ar' ? 'اكتب رسالتك هنا...' : 'Write your message here...'}
                    />
                  </div>

                  {sendError && (
                    <p className="text-sm text-red-600 bg-red-500/10 rounded-xl px-3 py-2">{sendError}</p>
                  )}
                  <button type="submit" disabled={sending} className="btn-primary w-full justify-center disabled:opacity-60">
                    <Send className="w-4 h-4" />
                    {sending
                      ? (lang === 'ar' ? 'جارٍ الإرسال...' : 'Sending...')
                      : (lang === 'ar' ? 'إرسال الرسالة' : 'Send Message')}
                  </button>
                </form>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
