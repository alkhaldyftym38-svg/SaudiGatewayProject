import { supabase, isSupabaseConfigured } from './supabaseClient';

export function canUseAiEdge() {
  return isSupabaseConfigured();
}

export async function invokeAiChat({ history, lang }) {
  if (!canUseAiEdge()) {
    throw new Error('Supabase is not configured');
  }
  const { data, error } = await supabase.functions.invoke('ai-chat', {
    body: { history, lang },
  });
  if (error) {
    throw new Error(error.message || 'Edge function failed');
  }
  if (data && typeof data.error === 'string') {
    throw new Error(data.error);
  }
  const answer = typeof data?.answer === 'string' ? data.answer : '';
  const links = Array.isArray(data?.links) ? data.links : [];
  const suggestHumanSupport = Boolean(data?.suggestHumanSupport);
  return { answer, links, suggestHumanSupport };
}
