import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Compass,
  HelpCircle,
  RefreshCw,
  Send,
  ShieldCheck,
  Train,
  Trash2,
  X,
} from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';
import {
  checkRailSewakAvailability,
  RailSewakAvailability,
  sendRailSewakMessage,
} from '../services/railSewakService';
import { useFogModeStore } from '../store/useFogModeStore';
import { evaluateConnection } from '../utils/connectionEngine';
import { StatusBadge } from './StatusBadge';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  dataBasis?: 'LIVE_AND_APP_CONTEXT' | 'APP_CONTEXT_AND_GENERAL' | 'GENERAL_KNOWLEDGE';
  isError?: boolean;
}

const SUGGESTED_QUESTIONS = [
  { text: 'Will I catch my next train?', icon: ShieldCheck, color: 'text-[#16865D]' },
  { text: 'Show me next trains (Plan B).', icon: Train, color: 'text-[#1B5698]' },
  { text: 'Why is my connection risky?', icon: Compass, color: 'text-[#D98218]' },
  { text: 'What if my train is delayed?', icon: HelpCircle, color: 'text-[#C62828]' },
];

const GREETING_MESSAGE: ChatMessage = {
  id: 'rs-greeting',
  role: 'assistant',
  content:
    "Namaste! I'm Rail Sewak. Ask me in simple English or Hindi about your trains, delays, next trains (Plan B), or ticket refunds.",
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
};

/** Tasteful railway conductor / locomotive crest icon (no generic sparkles or dots) */
const RailSewakCrestIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
    <path
      d="M7 9.5C7 6.8 9.2 5 14 5C18.8 5 21 6.8 21 9.5V17.5C21 19.2 19.7 20.5 18 20.5H10C8.3 20.5 7 19.2 7 17.5V9.5Z"
      stroke="currentColor"
      strokeWidth="1.8"
    />
    <path d="M7.5 12.5H20.5" stroke="currentColor" strokeWidth="1.6" />
    <path d="M10.5 8H17.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M10.5 16.5H13" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    <path d="M15 16.5H17.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    <path
      d="M10 20.5L7.5 24M18 20.5L20.5 24M8.5 22.8H19.5"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
  </svg>
);

export const RailSewakWidget: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { journeys, activeJourneyId } = useFogModeStore();
  const { lang } = useTranslation();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING_MESSAGE]);
  const [loading, setLoading] = useState(false);
  const [availability, setAvailability] = useState<RailSewakAvailability | null>(null);

  const listEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const activeJourney = useMemo(
    () => journeys.find((j) => j.id === activeJourneyId) ?? journeys[0] ?? null,
    [journeys, activeJourneyId]
  );

  const activeEval = useMemo(
    () => (activeJourney ? evaluateConnection(activeJourney) : null),
    [activeJourney]
  );

  useEffect(() => {
    if (!open) return;
    void checkRailSewakAvailability().then(setAvailability);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, open]);

  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [open]);

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || loading) return;

    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: nowTime,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!overrideText) setInput('');
    setLoading(true);

    try {
      const apiMessages = nextHistory
        .filter((m) => !m.isError && m.id !== 'rs-greeting')
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await sendRailSewakMessage({
        messages: apiMessages,
        journeys,
        activeJourneyId,
        currentRoute: location.pathname,
        lang,
      });

      setAvailability({ available: true });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          dataBasis: res.dataBasis,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err: any) {
      const raw = String(err?.message || '');
      const isNotConfigured = raw.includes('AI_NOT_CONFIGURED') || raw.includes('503');
      if (isNotConfigured) {
        setAvailability({
          available: false,
          reason:
            'Rail Sewak chat is offline right now. Please check back shortly or check your trip status directly.',
        });
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          isError: true,
          content: isNotConfigured
            ? 'Rail Sewak chat is currently unavailable. You can still check your connection, Plan B, and refund rules directly in the app.'
            : 'Could not reach Rail Sewak right now. Please try again in a moment.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setMessages([
      {
        ...GREETING_MESSAGE,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  const basisBadge = (basis?: ChatMessage['dataBasis']) => {
    if (basis === 'LIVE_AND_APP_CONTEXT') {
      return {
        label: 'Live Train Info',
        cls: 'bg-[#16865D]/10 border-[#16865D]/25 text-[#106646]',
      };
    }
    if (basis === 'APP_CONTEXT_AND_GENERAL') {
      return {
        label: 'Your Journey Info',
        cls: 'bg-[#1B5698]/10 border-[#1B5698]/25 text-[#1B5698]',
      };
    }
    if (basis === 'GENERAL_KNOWLEDGE') {
      return {
        label: 'Railway Help',
        cls: 'bg-[#D98218]/12 border-[#D98218]/30 text-[#9E5B08]',
      };
    }
    return null;
  };

  return (
    <>
      {/* Attractive Circular Floating Rail Sewak Launcher Button */}
      {!open && (
        <div className="fixed bottom-20 right-4 md:bottom-7 md:right-7 z-40 group">
          <span
            role="tooltip"
            className="pointer-events-none hidden md:inline-flex items-center px-3 py-1.5 rounded-xl bg-[#14231D] text-white text-xs font-semibold whitespace-nowrap shadow-lg absolute right-full mr-3 top-1/2 -translate-y-1/2 opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-focus-within:opacity-100 group-focus-within:translate-x-0 transition-all duration-150"
          >
            Ask Rail Sewak
          </span>

          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Ask Rail Sewak"
            title="Ask Rail Sewak"
            className="relative w-16 h-16 rounded-full bg-gradient-to-br from-[#176B52] via-[#125441] to-[#1B5698] hover:scale-105 active:scale-[0.97] text-white shadow-[0_12px_28px_rgba(16,76,59,0.34)] ring-4 ring-white/90 flex flex-col items-center justify-center gap-0.5 px-1 transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176B52]"
          >
            <RailSewakCrestIcon className="w-5 h-5 shrink-0 drop-shadow-sm" />
            <span className="text-[9.5px] font-extrabold leading-none tracking-tight text-center">
              Rail Sewak
            </span>
          </button>
        </div>
      )}

      {/* Attractive Rail Sewak AI Chat Window */}
      {open && (
        <section
          role="dialog"
          aria-label="Rail Sewak Assistant"
          className="fixed inset-0 md:inset-auto md:bottom-6 md:right-6 z-50 md:w-[440px] md:max-w-[calc(100vw-2rem)] md:h-[640px] md:max-h-[calc(100vh-3rem)] bg-[var(--fm-surface)] md:rounded-2xl md:border md:border-[var(--fm-border)] md:shadow-[0_24px_60px_rgba(20,35,29,0.24)] flex flex-col overflow-hidden fm-animate-page"
        >
          {/* Multi-color Indian Railways accent top rail */}
          <div className="h-[3.5px] w-full flex shrink-0" aria-hidden="true">
            <span className="flex-1 bg-[#176B52]" />
            <span className="flex-1 bg-[#1B5698]" />
            <span className="flex-1 bg-[#C62828]" />
          </div>

          {/* Rich Forest-to-Blue AI Concierge Header */}
          <header className="px-4 py-3.5 bg-gradient-to-r from-[#0F4737] via-[#176B52] to-[#1B5698] text-white flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-white/15 border border-white/25 shadow-inner flex items-center justify-center shrink-0">
                <RailSewakCrestIcon className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-extrabold tracking-wide uppercase">RAIL SEWAK</h2>
                  <span className="px-1.5 py-0.5 rounded bg-white/15 text-[10px] font-semibold tracking-wide">
                    Travel Helper
                  </span>
                </div>
                <p className="text-[11px] text-white/85 truncate">
                  Your simple railway travel helper
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear conversation"
                title="Clear conversation"
                className="p-2 rounded-xl text-white/85 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Rail Sewak"
                title="Close"
                className="p-2 rounded-xl text-white/85 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Active Journey Context Bar */}
          <div className="px-4 py-2.5 bg-[var(--fm-surface-subtle)] border-b border-[var(--fm-border)] flex items-center justify-between gap-2 text-xs shrink-0">
            {activeJourney && activeEval ? (
              <>
                <div className="min-w-0 flex items-center gap-2">
                  <Train className="w-3.5 h-3.5 text-[#176B52] shrink-0" />
                  <span className="truncate font-medium text-[var(--fm-text)] font-mono-tabular">
                    <span className="text-[#C62828] font-bold">
                      {activeJourney.trainA.trainNumber || activeJourney.trainA.trainNumberOrName}
                    </span>{' '}
                    →{' '}
                    <span className="text-[#1B5698] font-bold">
                      {activeJourney.trainB.trainNumber || activeJourney.trainB.trainNumberOrName}
                    </span>
                  </span>
                </div>
                <StatusBadge status={activeEval.status} lang={lang} size="sm" />
              </>
            ) : (
              <>
                <span className="text-[var(--fm-text-secondary)]">
                  No trip saved yet
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    navigate('/add-connection');
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-[#176B52] hover:underline cursor-pointer shrink-0"
                >
                  <span>Plan Journey</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>

          {/* Honest Unavailable State when Backend AI Key is Missing */}
          {availability && !availability.available && (
            <div className="mx-3 mt-3 p-3 rounded-xl bg-[#D98218]/10 border border-[#D98218]/30 flex items-start gap-2.5 text-xs text-[var(--fm-text)] shrink-0">
              <AlertCircle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
              <div className="space-y-1 flex-1">
                <p className="font-bold text-[#9E5B08]">Rail Sewak is Offline</p>
                <p className="text-[11px] text-[var(--fm-text-secondary)] leading-relaxed">
                  {availability.reason}
                </p>
                <button
                  type="button"
                  onClick={() => void checkRailSewakAvailability().then(setAvailability)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#176B52] hover:underline cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Recheck status</span>
                </button>
              </div>
            </div>
          )}

          {/* Conversation History */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-[var(--fm-bg)]/45">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const tag = basisBadge(msg.dataBasis);
              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div
                      className="w-7 h-7 rounded-full bg-[#176B52]/12 border border-[#176B52]/25 text-[#176B52] flex items-center justify-center shrink-0 mb-5"
                      aria-hidden="true"
                    >
                      <RailSewakCrestIcon className="w-3.5 h-3.5" />
                    </div>
                  )}

                  <div className={`flex flex-col max-w-[82%] ${isUser ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`rounded-2xl px-4 py-3 text-xs sm:text-[13.5px] leading-[1.55] whitespace-pre-wrap shadow-xs ${
                        isUser
                          ? 'bg-[#176B52] text-white rounded-br-sm'
                          : msg.isError
                            ? 'bg-[#C62828]/8 border border-[#C62828]/25 text-[#C62828] rounded-bl-sm'
                            : 'bg-[var(--fm-surface)] border border-[var(--fm-border)] text-[var(--fm-text)] rounded-bl-sm'
                      }`}
                    >
                      {tag && !isUser && (
                        <span
                          className={`inline-block mb-2 px-2 py-0.5 rounded-md border text-[10px] font-bold ${tag.cls}`}
                        >
                          {tag.label}
                        </span>
                      )}
                      <p>{msg.content}</p>
                    </div>
                    <span className="text-[10px] text-[var(--fm-text-secondary)] mt-1 px-1 font-mono-tabular">
                      {msg.timestamp}
                    </span>
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex items-end gap-2">
                <div className="w-7 h-7 rounded-full bg-[#176B52]/12 border border-[#176B52]/25 text-[#176B52] flex items-center justify-center shrink-0">
                  <RailSewakCrestIcon className="w-3.5 h-3.5" />
                </div>
                <div className="rounded-2xl rounded-bl-sm bg-[var(--fm-surface)] border border-[var(--fm-border)] px-4 py-3 inline-flex items-center gap-1.5 shadow-xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#176B52] animate-bounce" />
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[#1B5698] animate-bounce"
                    style={{ animationDelay: '120ms' }}
                  />
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[#C62828] animate-bounce"
                    style={{ animationDelay: '240ms' }}
                  />
                </div>
              </div>
            )}

            {/* Attractive Suggested Prompt Cards */}
            {messages.length <= 2 && !loading && (
              <div className="pt-2 space-y-2.5">
                <p className="text-[11px] font-semibold text-[var(--fm-text-secondary)] uppercase tracking-wider">
                  Quick questions
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SUGGESTED_QUESTIONS.map((q) => {
                    const QIcon = q.icon;
                    return (
                      <button
                        key={q.text}
                        type="button"
                        onClick={() => void handleSend(q.text)}
                        className="px-3 py-2.5 rounded-xl border border-[var(--fm-border)] bg-[var(--fm-surface)] hover:border-[#176B52]/50 hover:shadow-xs text-xs font-medium text-[var(--fm-text)] transition-all cursor-pointer text-left flex items-center gap-2"
                      >
                        <QIcon className={`w-3.5 h-3.5 shrink-0 ${q.color}`} />
                        <span className="leading-snug">{q.text}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          {/* Sleek Input Composer Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="p-3.5 border-t border-[var(--fm-border)] bg-[var(--fm-surface)] pb-safe shrink-0"
          >
            <div className="flex items-end gap-2 p-1.5 rounded-2xl bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] focus-within:border-[#176B52] focus-within:ring-2 focus-within:ring-[#176B52]/15 transition-all">
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSend();
                  }
                }}
                placeholder="Ask in English or Hindi about your train or Plan B..."
                aria-label="Message Rail Sewak"
                className="flex-1 resize-none max-h-28 px-2.5 py-2 text-xs sm:text-sm bg-transparent text-[var(--fm-text)] placeholder:text-[var(--fm-text-secondary)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="w-9 h-9 rounded-xl bg-[#176B52] hover:bg-[#104C3B] disabled:opacity-40 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[10px] text-[var(--fm-text-secondary)] mt-1.5 px-1">
              Enter to send · Shift + Enter for new line
            </p>
          </form>
        </section>
      )}
    </>
  );
};
