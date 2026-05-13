import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar, MapPin, Tag, ExternalLink,
  Heart, Ticket, ArrowRight, Loader2
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabaseClient';
import Badge from '../components/ui/Badge';
import { PageHeroLight, LightHeroBadge } from '../components/layout/PageHeroLight';

const ALL_EVENT_CATEGORIES = ['all', 'entertainment', 'cultural', 'food', 'environment', 'sports'];

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};
const stagger = { visible: { transition: { staggerChildren: 0.1 } } };

const statusColors = {
  ongoing: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200', dot: 'bg-green-500' },
  upcoming: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', dot: 'bg-blue-500' },
  past: { bg: 'bg-gray-100', text: 'text-gray-600', border: 'border-gray-200', dot: 'bg-gray-400' },
};

function EventCard({ event, lang, t }) {
  const { isFavorite, toggleFavorite } = useApp();
  const fav = isFavorite(event.id);

  const title = lang === 'ar' ? event.title_ar : event.title_en;
  const location = lang === 'ar' ? event.location_ar : event.location_en;
  const desc = lang === 'ar' ? event.desc_ar : event.desc_en;
  const status = statusColors[event.status];

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US', {
      month: 'short', day: 'numeric', year: 'numeric'
    });
  };

  return (
    <motion.div variants={fadeUp} layout className="card card-hover group overflow-hidden flex flex-col">
      <div className="relative h-48 overflow-hidden">
        <img
          src={event.image}
          alt={title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <div className="absolute top-3 left-3">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${status.bg} ${status.text} border ${status.border}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${status.dot} ${event.status === 'ongoing' ? 'animate-pulse' : ''}`} />
            {event.status === 'ongoing'
              ? (lang === 'ar' ? 'جارٍ' : 'Ongoing')
              : event.status === 'upcoming'
                ? (lang === 'ar' ? 'قادم' : 'Upcoming')
                : (lang === 'ar' ? 'انتهى' : 'Past')}
          </span>
        </div>
        <div className="absolute top-3 right-3 flex gap-1.5">
          <Badge variant={event.isFree ? 'free' : 'gray'}>
            <Ticket className="w-3 h-3" />
            {event.isFree ? t('events.free') : t('events.paid')}
          </Badge>
          <button
            onClick={() => toggleFavorite({ id: event.id, type: 'event', title, image: event.image })}
            className="w-7 h-7 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-sm hover:scale-110 transition-transform duration-200"
          >
            <Heart className={`w-3.5 h-3.5 ${fav ? 'fill-red-500 text-red-500' : 'text-gray-400'}`} />
          </button>
        </div>
        <div
          className="absolute bottom-0 left-0 right-0 h-1"
          style={{ background: event.color }}
        />
      </div>
      <div className="p-5 flex flex-col flex-1">
        <div className="flex-1">
          <h3 className="font-bold text-gray-900 text-lg mb-1 line-clamp-1">{title}</h3>

          <div className="flex flex-wrap gap-3 text-sm text-gray-500 mb-3">
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-gold" />
              {location}
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-gold" />
              {formatDate(event.date)}
            </span>
          </div>

          <p className="text-gray-600 text-sm leading-relaxed mb-4 line-clamp-2">{desc}</p>
          <div className="flex flex-wrap gap-1.5 mb-4">
            {event.tags.map(tag => (
              <span key={tag} className="px-2 py-0.5 rounded-md text-[11px] font-medium" style={{ background: `${event.color}15`, color: event.color }}>
                {tag}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-gray-500 bg-gray-50 px-3 py-2 rounded-lg">
            <Tag className="w-3 h-3 text-gold" />
            {event.organizer}
          </div>
        </div>
        <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100">
          {event.status !== 'past' && (
            <a
              href={event.website || '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 text-center py-2.5 rounded-xl text-sm font-semibold text-white transition-all duration-200 hover:opacity-90 flex items-center justify-center gap-1.5"
              style={{ background: event.color }}
            >
              {event.status === 'ongoing' ? t('events.learnMore') : t('events.register')}
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          )}
          <a
            href={event.website || '#'}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-500 hover:border-gold hover:text-gold transition-all duration-200"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </motion.div>
  );
}

export default function Events() {
  const { t } = useTranslation();
  const { isRTL, language } = useApp();
  const lang = language;
  const [activeStatus, setActiveStatus] = useState('all');
  const [activeCategory, setActiveCategory] = useState('all');
  const [allEvents, setAllEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from('events').select('*').order('date')
      .then(({ data }) => { if (data) setAllEvents(data); setLoading(false); });
  }, []);

  const filtered = allEvents.filter(e => {
    const statusMatch = activeStatus === 'all' || e.status === activeStatus;
    const catMatch = activeCategory === 'all' || e.category === activeCategory;
    return statusMatch && catMatch;
  });

  const statusTabs = [
    { id: 'all', label: lang === 'ar' ? 'الكل' : 'All' },
    { id: 'ongoing', label: t('events.ongoing') },
    { id: 'upcoming', label: t('events.upcoming') },
    { id: 'past', label: t('events.past') },
  ];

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
            <LightHeroBadge icon={Calendar}>
              {lang === 'ar' ? 'الفعاليات والمهرجانات' : 'Events & Festivals'}
            </LightHeroBadge>
          </motion.span>
        }
        title={t('events.title')}
        subtitle={t('events.subtitle')}
      />
      <div className="sticky top-16 md:top-20 z-30 bg-surface-container-low/95 backdrop-blur-md border-b border-outline-variant/15 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex gap-1 overflow-x-auto no-scrollbar py-3 border-b border-outline-variant/15">
            {statusTabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveStatus(tab.id)}
                className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all duration-200 ${
                  activeStatus === tab.id
                    ? 'bg-primary-container text-on-primary shadow-md'
                    : 'text-on-surface-variant hover:text-primary hover:bg-surface-container'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar py-3">
            {ALL_EVENT_CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize whitespace-nowrap transition-all duration-200 ${
                  activeCategory === cat
                    ? 'bg-on-surface text-surface'
                    : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                }`}
              >
                {cat === 'all' ? (lang === 'ar' ? 'الكل' : 'All') : cat}
              </button>
            ))}
          </div>
        </div>
      </div>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <p className="text-on-surface-variant text-sm mb-8">
          {filtered.length} {lang === 'ar' ? 'فعالية' : 'events found'}
        </p>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-10 h-10 animate-spin text-gold" />
          </div>
        ) : (
          <>
            <motion.div layout initial="hidden" animate="visible" variants={stagger}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <AnimatePresence>
                {filtered.map(event => (
                  <EventCard key={event.id} event={event} lang={lang} t={t} />
                ))}
              </AnimatePresence>
            </motion.div>

            {filtered.length === 0 && (
              <div className="text-center py-20">
                <Calendar className="w-12 h-12 text-outline-variant mx-auto mb-4" />
                <p className="text-on-surface-variant">{lang === 'ar' ? 'لا توجد فعاليات' : 'No events found'}</p>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
