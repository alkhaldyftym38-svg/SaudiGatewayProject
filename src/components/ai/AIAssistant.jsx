import { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import {
  Send, Mic, MicOff, Bookmark, ThumbsUp, ThumbsDown,
  ExternalLink, Sparkles, RotateCcw, Headphones, Bot,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { aiResponses, quickSuggestions } from '../../data/aiResponses';
import { invokeAiChat, canUseAiEdge } from '../../lib/aiChat';

let msgCounter = 0;
const genId = () => `msg_${++msgCounter}_${Date.now()}`;

function getAIResponse(query, lang) {
  const q = query.toLowerCase();
  if (q.includes('tech') || q.includes('company') || q.includes('startup') || q.includes('شركة') || q.includes('تقنية')) {
    return aiResponses['tech company'][lang];
  }
  if (q.includes('visa') || q.includes('tourist') || q.includes('تأشيرة') || q.includes('سياحة')) {
    return aiResponses['visa'][lang];
  }
  if (q.includes('heritage') || q.includes('permit') || q.includes('تراث') || q.includes('تصريح')) {
    return aiResponses['heritage permit'][lang];
  }
  return {
    answer: lang === 'ar'
      ? 'شكراً لسؤالك! سأحيلك إلى فريق الدعم البشري للحصول على إجابة أكثر دقة لاستفسارك المحدد. يمكنك أيضاً تصفح صفحات التراث والاستثمار والفعاليات للحصول على معلومات مفصلة.'
      : 'Thank you for your question! I\'ll redirect you to our human support team for a more precise answer to your specific query. You can also browse our Heritage, Investment, and Events pages for detailed information.',
    links: [],
    showHumanSupport: true,
  };
}

function TypingIndicator() {
  return (
    <div className="flex gap-1 items-center px-4 py-3">
      {[0, 1, 2].map(i => (
        <span key={i} className={`typing-dot w-2 h-2 bg-gray-400 rounded-full animation-delay-${i * 100}`} />
      ))}
    </div>
  );
}

function MessageBubble({ msg, onSave, onRate, lang, t, variant = 'default' }) {
  const [rated, setRated] = useState(null);
  const [saved, setSaved] = useState(false);
  const { saveAnswer } = useApp();
  const stitch = variant === 'stitch';

  const handleSave = () => {
    saveAnswer({ id: msg.id, question: msg.question, answer: msg.content, links: msg.links });
    setSaved(true);
  };

  const handleRate = (rating) => {
    setRated(rating);
    onRate?.(msg.id, rating);
  };

  if (msg.role === 'user') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10, x: lang === 'ar' ? -20 : 20 }}
        animate={{ opacity: 1, y: 0, x: 0 }}
        className={`flex ${lang === 'ar' ? 'justify-start' : 'justify-end'}`}
      >
        <div
          className={`max-w-[85%] px-3 sm:px-4 py-3 rounded-2xl text-sm leading-relaxed ${
            stitch
              ? 'bg-primary-container text-on-primary rounded-br-sm rtl:rounded-br-none rtl:rounded-bl-sm ml-4 rtl:ml-0 rtl:mr-4'
              : 'rounded-br-sm bg-gold text-white shadow-sm'
          }`}
        >
          {msg.content}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, x: lang === 'ar' ? 20 : -20 }}
      animate={{ opacity: 1, y: 0, x: 0 }}
      className={`flex ${lang === 'ar' ? 'justify-end' : 'justify-start'} gap-2`}
    >
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
          stitch ? 'bg-primary-container' : 'bg-gold-gradient shadow-gold'
        } ${lang === 'ar' ? 'order-last' : ''}`}
      >
        {stitch ? <Bot className="w-4 h-4 text-on-primary" /> : <Sparkles className="w-4 h-4 text-white" />}
      </div>

      <div className="max-w-[85%] space-y-2">
        <div
          className={`px-3 sm:px-4 py-3 rounded-2xl shadow-sm ${
            stitch
              ? 'bg-surface-container text-on-surface rounded-tr-none mr-4 rtl:mr-0 rtl:ml-4'
              : 'rounded-bl-sm bg-gray-100 text-gray-800'
          }`}
        >
          <div className="text-sm leading-relaxed whitespace-pre-wrap prose prose-sm max-w-none">
            {msg.content.split('\n').map((line, i) => {
              if (line.startsWith('**') && line.endsWith('**')) {
                return <p key={i} className={`font-bold mt-2 mb-1 ${stitch ? 'text-on-surface' : 'text-gray-900'}`}>{line.replace(/\*\*/g, '')}</p>;
              }
              if (line.startsWith('- ') || line.match(/^[•·]/)) {
                return <p key={i} className="ml-2 flex gap-2"><span className="text-primary">•</span>{line.replace(/^[-•·]\s*/, '')}</p>;
              }
              if (line.match(/^\*\*\d+\./)) {
                return <p key={i} className={`font-semibold mt-1 ${stitch ? 'text-on-surface' : 'text-gray-800'}`}>{line.replace(/\*\*/g, '')}</p>;
              }
              return line ? <p key={i}>{line}</p> : <br key={i} />;
            })}
          </div>
          {msg.links && msg.links.length > 0 && (
            <div className={`mt-3 pt-3 flex flex-wrap gap-2 border-t ${stitch ? 'border-outline-variant/20' : 'border-gray-200'}`}>
              {msg.links.map((link, i) => (
                <a
                  key={i}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={
                    stitch
                      ? 'inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold hover:bg-surface-container-highest transition-colors border border-outline-variant/15'
                      : 'inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-gold/10 text-gold-dark text-xs font-medium hover:bg-gold/20 transition-colors duration-200 border border-gold/20'
                  }
                >
                  {link.label}
                  <ExternalLink className="w-3 h-3" />
                </a>
              ))}
            </div>
          )}
          {msg.showHumanSupport && (
            <div className={`mt-3 pt-3 border-t ${stitch ? 'border-outline-variant/20' : 'border-gray-200'}`}>
              <Link
                to="/support"
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                  stitch
                    ? 'bg-surface-container text-primary hover:bg-surface-container-highest'
                    : 'bg-saudiGreen text-white hover:bg-saudiGreen-dark'
                }`}
              >
                <Headphones className="w-3.5 h-3.5" />
                {t('ai.humanSupport')}
              </Link>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 px-1 flex-wrap">
          <button
            type="button"
            onClick={handleSave}
            className={`flex items-center gap-1 text-xs px-2 py-1 rounded-lg transition-colors duration-200 ${
              saved
                ? 'text-primary bg-primary/10'
                : stitch
                  ? 'text-on-surface-variant hover:text-primary hover:bg-surface-container'
                  : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Bookmark className="w-3 h-3" />
            {saved ? t('common.saved') : t('ai.saveAnswer')}
          </button>
          <div className="flex items-center gap-1 ml-auto">
            <span className={`text-xs ${stitch ? 'text-on-surface-variant' : 'text-gray-400'}`}>{t('ai.helpful')}</span>
            <button
              onClick={() => handleRate('up')}
              className={`p-1 rounded-lg transition-colors ${rated === 'up' ? 'text-green-600 bg-green-50' : 'text-gray-400 hover:text-green-600 hover:bg-green-50'}`}
            >
              <ThumbsUp className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => handleRate('down')}
              className={`p-1 rounded-lg transition-colors ${rated === 'down' ? 'text-red-500 bg-red-50' : 'text-gray-400 hover:text-red-500 hover:bg-red-50'}`}
            >
              <ThumbsDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function AIAssistant({ compact = false, variant = 'default' }) {
  const { t } = useTranslation();
  const { language } = useApp();
  const lang = language;
  const [messages, setMessages] = useState([
    {
      id: genId(),
      role: 'ai',
      content: t('ai.greeting'),
      links: [],
    }
  ]);
  const [input, setInput] = useState('');
  const [aiNotice, setAiNotice] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [recognition, setRecognition] = useState(null);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      const rec = new SR();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = lang === 'ar' ? 'ar-SA' : 'en-US';
      rec.onresult = (e) => {
        const transcript = e.results[0][0].transcript;
        setInput(transcript);
        setIsListening(false);
      };
      rec.onend = () => setIsListening(false);
      setRecognition(rec);
    }
  }, [lang]);

  const toggleVoice = () => {
    if (!recognition) return;
    if (isListening) {
      recognition.stop();
      setIsListening(false);
    } else {
      recognition.lang = lang === 'ar' ? 'ar-SA' : 'en-US';
      recognition.start();
      setIsListening(true);
    }
  };

  const sendMessage = useCallback(async (text) => {
    const query = (text || input).trim();
    if (!query) return;

    const userMsg = { id: genId(), role: 'user', content: query };
    const thread = [...messages, userMsg];
    setMessages(thread);
    setInput('');
    setAiNotice('');
    setIsTyping(true);

    const apiHistory = thread
      .filter((m) => m.role === 'user' || m.role === 'ai')
      .map((m) => ({
        role: m.role === 'ai' ? 'assistant' : 'user',
        content: m.content || '',
      }));

    let response;
    if (canUseAiEdge()) {
      try {
        response = await invokeAiChat({ history: apiHistory, lang });
      } catch {
        setAiNotice(t('ai.fallbackNotice'));
        response = getAIResponse(query, lang);
      }
    } else {
      await new Promise((r) => setTimeout(r, 500));
      response = getAIResponse(query, lang);
    }

    const aiMsg = {
      id: genId(),
      role: 'ai',
      question: query,
      content: response.answer,
      links: response.links || [],
      showHumanSupport: response.showHumanSupport,
    };

    setIsTyping(false);
    setMessages([...thread, aiMsg]);
  }, [input, lang, messages, t]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    setAiNotice('');
    setMessages([{
      id: genId(),
      role: 'ai',
      content: t('ai.greeting'),
      links: [],
    }]);
  };

  const suggestions = quickSuggestions[lang] || quickSuggestions.en;
  const stitch = variant === 'stitch';

  const shellClass = stitch
    ? compact
      ? 'flex flex-col min-h-[480px] max-h-[78vh] bg-surface-container-lowest rounded-3xl shadow-card border border-outline-variant/15 overflow-hidden'
      : 'flex flex-col flex-1 min-h-0 h-full overflow-hidden'
    : `flex flex-col bg-white rounded-2xl shadow-card-hover border border-gray-100 overflow-hidden ${compact ? 'h-[500px]' : 'h-[620px]'}`;

  return (
    <div className={shellClass}>
      {stitch ? (
        <div className="flex items-center justify-between mb-4 px-1 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-primary-container flex items-center justify-center shadow-sm">
              <Bot className="w-6 h-6 text-on-primary" />
            </div>
            <div>
              <h3 className="font-bold text-gold text-base leading-tight">{t('ai.title')}</h3>
              <p className="text-xs text-on-surface-variant">{t('ai.mahaTagline')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={clearChat}
            className="text-on-surface-variant hover:text-primary p-2 rounded-xl hover:bg-surface-container transition-colors"
            title="Clear chat"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gradient-to-r from-gray-950 to-gray-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-gold-gradient flex items-center justify-center shadow-gold animate-pulse-slow">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-white font-semibold text-sm">{t('ai.title')}</p>
              <div className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
                <span className="text-green-400 text-[10px]">Online</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={clearChat}
            className="text-white/60 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors duration-200"
            title="Clear chat"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      )}
      <div className={`flex-1 overflow-y-auto space-y-4 min-h-0 ${stitch ? 'px-1' : 'p-4'}`}>
        {aiNotice && (
          <p className={`text-xs rounded-xl px-3 py-2 ${stitch ? 'bg-amber-500/10 text-amber-900 border border-amber-500/20' : 'bg-amber-50 text-amber-900 border border-amber-100'}`}>
            {aiNotice}
          </p>
        )}
        {messages.map((msg) => (
          <MessageBubble key={msg.id} msg={msg} lang={lang} t={t} variant={variant} />
        ))}

        {isTyping && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2"
          >
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${stitch ? 'bg-primary-container' : 'bg-gold-gradient shadow-gold'}`}>
              {stitch ? <Bot className="w-4 h-4 text-on-primary" /> : <Sparkles className="w-4 h-4 text-white" />}
            </div>
            <div className={`rounded-2xl rounded-bl-sm ${stitch ? 'bg-surface-container' : 'bg-gray-100'}`}>
              <TypingIndicator />
            </div>
          </motion.div>
        )}

        <div ref={bottomRef} />
      </div>
      {messages.length <= 1 && (
        <div className={`px-1 pb-2 shrink-0 ${stitch ? '' : 'px-4'}`}>
          <p className={`text-xs mb-2 ${stitch ? 'text-on-surface-variant' : 'text-gray-400'}`}>{t('ai.suggestions')}</p>
          <div className="flex flex-wrap gap-2">
            {suggestions.slice(0, 3).map((s, i) => (
              <button
                type="button"
                key={i}
                onClick={() => sendMessage(s)}
                className={
                  stitch
                    ? 'px-3 py-1.5 rounded-full bg-surface-container text-[10px] font-bold text-primary hover:bg-surface-container-highest transition-colors border border-outline-variant/10 text-start'
                    : 'px-3 py-1.5 rounded-lg bg-gold/10 text-gold-dark text-xs font-medium hover:bg-gold/20 transition-colors duration-200 border border-gold/20 text-start'
                }
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className={`py-3 shrink-0 ${stitch ? '' : 'px-4 border-t border-gray-100'}`}>
        <div
          className={`flex items-end gap-2 rounded-xl transition-all duration-200 px-3 py-2 ${
            stitch
              ? 'bg-surface-container border-none focus-within:ring-2 focus-within:ring-primary/20'
              : 'bg-gray-50 border border-gray-200 focus-within:border-gold focus-within:ring-2 focus-within:ring-gold/20'
          }`}
        >
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('ai.placeholder')}
            rows={1}
            dir={lang === 'ar' ? 'rtl' : 'ltr'}
            className={`flex-1 bg-transparent resize-none outline-none text-sm max-h-24 leading-relaxed ${
              stitch ? 'text-on-surface placeholder-on-surface-variant/60' : 'text-gray-800 placeholder-gray-400'
            }`}
            style={{ height: 'auto', minHeight: '24px' }}
            onInput={e => {
              e.target.style.height = 'auto';
              e.target.style.height = `${Math.min(e.target.scrollHeight, 96)}px`;
            }}
          />
          <div className="flex items-center gap-1 shrink-0 pb-0.5">
            <button
              type="button"
              onClick={toggleVoice}
              className={`p-1.5 rounded-lg transition-all duration-200 ${
                isListening
                  ? 'bg-gold text-white pulse-ring'
                  : stitch
                    ? 'text-primary hover:bg-surface-container-highest'
                    : 'text-gray-400 hover:text-gold hover:bg-gold/10'
              }`}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => sendMessage()}
              disabled={!input.trim() || isTyping}
              className={`p-1.5 rounded-lg text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors ${
                stitch ? 'bg-primary hover:bg-primary-container' : 'bg-gold hover:bg-gold-dark'
              }`}
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
        {stitch && (
          <Link
            to="/support"
            className="mt-3 block w-full py-3 bg-surface-container text-primary font-bold rounded-xl text-xs text-center hover:bg-surface-container-highest transition-colors"
          >
            {t('stitch.connectHuman')}
          </Link>
        )}
      </div>
    </div>
  );
}
