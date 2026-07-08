import React, { useRef, useEffect } from 'react';
import { useCopilot } from './hooks/useCopilot';
import { useVoiceInput } from './hooks/useVoiceInput';
import { CopilotMessage } from './CopilotMessage';

interface Props {
  onClose: () => void;
}

const QUICK_QUESTIONS = [
  'Complaints summary by block',
  'List all overdue invoices as table',
  'How many owners vs tenants?',
  'List all staff as table',
  'Who has SLA breached complaints?',
  'Visitors checked in today',
];

export function CopilotChat({ onClose }: Props) {
  const { messages, isLoading, input, setInput, sendMessage, clearChat } =
    useCopilot();

  const { isListening, startListening } = useVoiceInput((text) =>
    sendMessage(text),
  );

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <div
      className="flex flex-col bg-gray-50 rounded-2xl overflow-hidden shadow-2xl border border-gray-200"
      style={{ width: '420px', height: '560px' }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 bg-white border-b border-gray-200 flex-shrink-0">
        <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center">
          <span className="text-white text-xs font-medium">AI</span>
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-800">AMS Copilot</p>
          <p className="text-xs text-green-600 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />
            Online
          </p>
        </div>
        <button
          onClick={clearChat}
          className="text-gray-400 hover:text-gray-600 text-xs px-2 py-1 rounded border border-gray-200 hover:bg-gray-50"
        >
          Clear
        </button>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100"
        >
          ✕
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3">
        {messages.map((msg) => (
          <CopilotMessage key={msg.id} message={msg} />
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Quick questions */}
      {messages.length <= 1 && (
        <div className="px-3 pb-2 flex flex-wrap gap-1.5 flex-shrink-0">
          {QUICK_QUESTIONS.map((q) => (
            <button
              key={q}
              onClick={() => sendMessage(q)}
              className="text-xs px-2.5 py-1 rounded-full border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 hover:border-gray-300 transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="flex items-center gap-2 px-3 py-3 bg-white border-t border-gray-200 flex-shrink-0">
        <button
          onClick={startListening}
          className={`w-8 h-8 rounded-lg border flex items-center justify-center flex-shrink-0 transition-colors text-sm ${
            isListening
              ? 'bg-red-50 border-red-300 text-red-600 animate-pulse'
              : 'border-gray-200 text-gray-500 hover:bg-gray-50'
          }`}
          title="Voice command"
        >
          🎤
        </button>
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              sendMessage(input);
            }
          }}
          placeholder={
            isListening
              ? 'Listening...'
              : isLoading
                ? 'Fetching AMS data...'
                : 'Ask anything about your society...'
          }
          disabled={isLoading || isListening}
          className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-1.5 outline-none focus:border-blue-400 bg-white disabled:bg-gray-50 text-gray-800 placeholder:text-gray-400"
        />
        <button
          onClick={() => sendMessage(input)}
          disabled={!input.trim() || isLoading}
          className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center flex-shrink-0 text-white text-sm hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          ↑
        </button>
      </div>
    </div>
  );
}
