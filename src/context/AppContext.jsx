import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, testSupabaseConnection } from '../lib/supabaseClient';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const { i18n } = useTranslation();
  const [language, setLanguage] = useState('en');
  const [darkMode, setDarkMode] = useState(false);
  const [sessionUser, setSessionUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [favorites, setFavorites] = useState([]);
  const [savedAnswers, setSavedAnswers] = useState([]);
  const [userRatings, setUserRatings] = useState({});

  const [supabaseStatus, setSupabaseStatus] = useState('idle');

  const isRTL = language === 'ar';
  useEffect(() => {
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
    i18n.changeLanguage(language);
  }, [language, isRTL, i18n]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setSupabaseStatus('checking');
      const result = await testSupabaseConnection();
      if (!cancelled) setSupabaseStatus(result.ok ? 'connected' : 'disconnected');
    })();
    return () => { cancelled = true; };
  }, []);
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) loadSessionUser(session.user);
      setAuthLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) {
        loadSessionUser(session.user);
      } else {
        setSessionUser(null);
        setFavorites([]);
        setSavedAnswers([]);
        setUserRatings({});
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadSessionUser = (user) => {
    const meta = user.user_metadata ?? {};
    setSessionUser({
      id: user.id,
      email: user.email,
      name: meta.name ?? user.email.split('@')[0],
      role: meta.role === 'admin' ? 'admin' : 'visitor',
    });
  };
  useEffect(() => {
    if (!sessionUser) return;
    loadFavorites();
    loadSavedAnswers();
    loadUserRatings();
  }, [sessionUser?.id]);
  const loadFavorites = async () => {
    const { data } = await supabase
      .from('favorites')
      .select('*')
      .eq('user_id', sessionUser.id);
    if (data) {
      setFavorites(data.map(row => ({
        id: row.item_id,
        type: row.item_type,
        name: row.title,
        title: row.title,
        image: row.image,
      })));
    }
  };

  const toggleFavorite = useCallback(async (item) => {
    if (!sessionUser) {
      setFavorites(prev => {
        const exists = prev.find(f => f.id === item.id);
        return exists ? prev.filter(f => f.id !== item.id) : [...prev, item];
      });
      return;
    }

    const exists = favorites.find(f => f.id === item.id);
    if (exists) {
      await supabase
        .from('favorites')
        .delete()
        .eq('user_id', sessionUser.id)
        .eq('item_id', item.id);
      setFavorites(prev => prev.filter(f => f.id !== item.id));
    } else {
      await supabase.from('favorites').upsert({
        user_id: sessionUser.id,
        item_id: item.id,
        item_type: item.type,
        title: item.name ?? item.title,
        image: item.image ?? null,
      });
      setFavorites(prev => [...prev, item]);
    }
  }, [sessionUser, favorites]);

  const isFavorite = useCallback((id) => favorites.some(f => f.id === id), [favorites]);
  const loadSavedAnswers = async () => {
    const { data } = await supabase
      .from('saved_answers')
      .select('*')
      .eq('user_id', sessionUser.id)
      .order('saved_at', { ascending: false });
    if (data) setSavedAnswers(data.map(row => ({
      id: row.id,
      question: row.question,
      answer: row.answer,
      links: row.links ?? [],
      savedAt: row.saved_at,
    })));
  };

  const saveAnswer = useCallback(async (answer) => {
    if (!sessionUser) {
      setSavedAnswers(prev => prev.find(a => a.id === answer.id) ? prev : [{ ...answer, savedAt: new Date().toISOString() }, ...prev]);
      return;
    }
    const { data, error } = await supabase.from('saved_answers').insert({
      user_id: sessionUser.id,
      question: answer.question,
      answer: answer.answer,
      links: answer.links ?? [],
    }).select().single();
    if (!error && data) {
      setSavedAnswers(prev => [{ id: data.id, question: data.question, answer: data.answer, links: data.links, savedAt: data.saved_at }, ...prev]);
    }
  }, [sessionUser]);

  const removeSavedAnswer = useCallback(async (id) => {
    if (sessionUser) {
      await supabase.from('saved_answers').delete().eq('id', id).eq('user_id', sessionUser.id);
    }
    setSavedAnswers(prev => prev.filter(a => a.id !== id));
  }, [sessionUser]);
  const loadUserRatings = async () => {
    const { data } = await supabase
      .from('heritage_ratings')
      .select('site_id, rating')
      .eq('user_id', sessionUser.id);
    if (data) {
      const map = {};
      data.forEach(r => { map[r.site_id] = r.rating; });
      setUserRatings(map);
    }
  };

  const rateHeritageSite = useCallback(async (siteId, rating) => {
    setUserRatings(prev => ({ ...prev, [siteId]: rating }));
    if (!sessionUser) return;
    await supabase.from('heritage_ratings').upsert({
      user_id: sessionUser.id,
      site_id: siteId,
      rating,
    }, { onConflict: 'user_id,site_id' });
  }, [sessionUser]);
  const registerUser = async ({ name, email, password }) => {
    const normalizedEmail = email.trim().toLowerCase();
    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email: normalizedEmail,
      password,
      options: { data: { name: name.trim() } },
    });
    if (signUpError) {
      if (signUpError.message?.toLowerCase().includes('already')) return { ok: false, error: 'exists' };
      return { ok: false, error: signUpError.message };
    }
    if (!signUpData.session) {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });
      if (signInError) {
        return { ok: true, needsConfirmation: true };
      }
    }

    return { ok: true };
  };

  const loginUser = async ({ email, password }) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) {
      const msg = error.message?.toLowerCase() ?? '';
      if (msg.includes('email not confirmed')) return { ok: false, error: 'unconfirmed' };
      if (msg.includes('invalid login') || msg.includes('invalid credentials') || msg.includes('wrong password')) {
        return { ok: false, error: 'invalid' };
      }
      return { ok: false, error: 'invalid', raw: error.message };
    }
    return { ok: true };
  };

  const logoutUser = () => {
    setSessionUser(null);
    setFavorites([]);
    setSavedAnswers([]);
    setUserRatings({});
    supabase.auth.signOut({ scope: 'local' }).catch(() => {});
  };

  const toggleLanguage = () => setLanguage(prev => prev === 'en' ? 'ar' : 'en');
  const toggleDarkMode = () => setDarkMode(prev => !prev);

  return (
    <AppContext.Provider value={{
      language, setLanguage, toggleLanguage, isRTL,
      darkMode, toggleDarkMode,
      favorites, toggleFavorite, isFavorite,
      savedAnswers, saveAnswer, removeSavedAnswer,
      userRatings, rateHeritageSite,
      sessionUser, authLoading, supabaseStatus,
      registerUser, loginUser, logoutUser,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
