import { useState, useCallback, useRef } from 'react';
import { Message } from '../types';
import { askGemini } from '../gemini';
import { fetchAmsContext } from '../amsData';
import { useScope } from '../../../../app/scope/ScopeProvider';

const STORAGE_KEY = 'ams_copilot_history';
const MAX_STORED = 40;

function loadHistory(): Message[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return (JSON.parse(raw) as Message[]).map((m) => ({ ...m, timestamp: new Date(m.timestamp) }));
  } catch { return []; }
}

function saveHistory(messages: Message[]) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.filter((m) => !m.isLoading).slice(-MAX_STORED)));
  } catch { /* ignore */ }
}

const WELCOME: Message = {
  id: 'welcome',
  role: 'assistant',
  content: `## 👋 Welcome to AMS Copilot

I have **live access** to your society's data. Ask me anything:

- 🏠 *"Who lives in unit HIBISCUS-201?"*
- 📋 *"List all tenants as a table"*
- 💰 *"Show overdue invoices"*
- 📊 *"Complaint summary by block"*
- 👥 *"List all staff members"*

Chat history is saved for this session.`,
  timestamp: new Date(),
};

export function useCopilot() {
  const { selectedSocietyId, society } = useScope();
  const existing = loadHistory();
  const [messages, setMessages] = useState<Message[]>(existing.length > 0 ? existing : [WELCOME]);
  const [isLoading, setIsLoading] = useState(false);
  const [input, setInput] = useState('');

  // Cache keyed by societyId so switching societies busts the cache
  const contextCacheRef = useRef<{ data: string; ts: number; sid: number } | null>(null);

  const getContext = useCallback(async () => {
    const sid  = selectedSocietyId ?? 1;
    const sName = society?.society_name ?? society?.name ?? `Society ${sid}`;
    const now  = Date.now();
    if (contextCacheRef.current && contextCacheRef.current.sid === sid && now - contextCacheRef.current.ts < 60_000) {
      return contextCacheRef.current.data;
    }
    const data = await fetchAmsContext(sid, sName);
    contextCacheRef.current = { data, ts: now, sid };
    return data;
  }, [selectedSocietyId, society]);

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: text.trim(), timestamp: new Date() };
    const loadingMsg: Message = { id: 'loading', role: 'assistant', content: '', timestamp: new Date(), isLoading: true };

    setMessages((prev) => [...prev, userMsg, loadingMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const context = await getContext();
      const history = messages
        .filter((m) => !m.isLoading && m.id !== 'welcome')
        .slice(-6)
        .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
        .join('\n');

      const societyName = society?.society_name ?? society?.name ?? `Society ${selectedSocietyId ?? 1}`;
      const answer = await askGemini(text.trim(), context, history, societyName);

      setMessages((prev) => {
        const next = [...prev.filter((m) => m.id !== 'loading'), { id: `${Date.now()}_ans`, role: 'assistant' as const, content: answer, timestamp: new Date() }];
        saveHistory(next);
        return next;
      });
    } catch {
      setMessages((prev) => {
        const next = [...prev.filter((m) => m.id !== 'loading'), { id: `${Date.now()}_err`, role: 'assistant' as const, content: '⚠️ Something went wrong. Please try again.', timestamp: new Date() }];
        saveHistory(next);
        return next;
      });
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, messages, getContext, society, selectedSocietyId]);

  const clearChat = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY);
    setMessages([WELCOME]);
  }, []);

  return { messages, isLoading, input, setInput, sendMessage, clearChat };
}
