import React, { useState } from 'react';
import { Bot, Send, X, Sparkles } from 'lucide-react';
import api from '../services/api';

export default function AiAssistantDrawer({ open, onClose }) {
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: 'Hello! I am the UniCare Support Assistant. Ask me how to submit a case, what case statuses mean, or which department handles your concern. (Note: For privacy, I do not read private student case records.)',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const sendMessage = async (e) => {
    e.preventDefault();
    const q = input.trim();
    if (!q || loading) return;

    setMessages((prev) => [...prev, { sender: 'user', text: q }]);
    setInput('');
    setLoading(true);

    try {
      const { data } = await api.post('/ai/assistant', { question: q });
      setMessages((prev) => [
        ...prev,
        {
          sender: 'bot',
          text: data.reply,
          meta: data.suggestedDepartment ? `Recommended: ${data.suggestedDepartment}` : data.matchedTopic,
          provider: data.provider,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { sender: 'bot', text: 'Sorry, the support assistant could not respond right now.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-white shadow-2xl border-l border-slate-200 flex flex-col">
      <div className="bg-navy-900 text-white px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-emerald-600">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-sm">UniCare AI Support Assistant</h3>
            <p className="text-xs text-navy-200">Instant guidance & department routing</p>
          </div>
        </div>
        <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-navy-800 text-navy-200">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
        {messages.map((m, idx) => (
          <div key={idx} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm shadow-sm ${
                m.sender === 'user'
                  ? 'bg-navy-900 text-white'
                  : 'bg-white text-slate-800 border border-slate-200'
              }`}
            >
              <p className="whitespace-pre-line">{m.text}</p>
              {m.meta && (
                <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-emerald-700 font-medium">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> {m.meta}
                  </span>
                  {m.provider && <span className="text-slate-400">{m.provider}</span>}
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && <div className="text-xs text-slate-500 italic">Thinking...</div>}
      </div>

      <div className="p-3 bg-white border-t border-slate-200">
        <div className="flex flex-wrap gap-1.5 mb-2">
          {['How to submit a case?', 'What do statuses mean?', 'Attendance condonation'].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setInput(q)}
              className="text-xs px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700"
            >
              {q}
            </button>
          ))}
        </div>
        <form onSubmit={sendMessage} className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a support question..."
            className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-900"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1 text-sm font-medium disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
