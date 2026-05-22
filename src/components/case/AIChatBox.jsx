import { useState, useRef, useEffect } from 'react';
import api from '../../api';

/**
 * Reusable AI Chat Assistant Component.
 * @param {string} caseId - Optional Case ID
 * @param {string} role - Current user role (judge/lawyer/client)
 * @param {string} contextType - plaint_analysis, framework, evidence_analysis, written_statement_draft, client_query
 * @param {string} contextData - The raw content or summary to feed to the AI system context
 * @param {string} initialAiOutput - The initial summary/framework text generated
 * @param {string} targetLanguage - Current language selected (for translation client queries)
 */
export default function AIChatBox({ caseId, role, contextType, contextData, initialAiOutput, targetLanguage = 'en' }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: initialAiOutput || 'Hello! I am LexFlow AI. I have analyzed this context. How can I help you understand this case today?'
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // If the initial AI output changes, update the welcome message
  useEffect(() => {
    if (initialAiOutput) {
      setMessages([
        {
          role: 'assistant',
          content: initialAiOutput
        }
      ]);
    }
  }, [initialAiOutput]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await api.post('/ai/chat', {
        case_id: caseId ? parseInt(caseId) : null,
        role: role,
        context_type: contextType,
        context_data: contextData || initialAiOutput || '',
        messages: [...messages, userMessage].map(m => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: m.content
        })),
        target_language: targetLanguage
      });

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: response.data.response
      }]);
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Sorry, I encountered an error while processing your request. Please try again.'
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col border border-border bg-surface rounded-lg shadow-sm h-[450px]">
      <div className="px-4 py-3 bg-secondary text-white rounded-t-lg flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-lg">🤖</span>
          <span className="text-sm font-semibold tracking-wide">LexFlow AI Assistant</span>
        </div>
        <span className="text-xs bg-secondary-light px-2 py-0.5 rounded capitalize">{role} Hub</span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAFAF8]">
        {messages.map((m, idx) => (
          <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-lg px-3 py-2 text-sm shadow-sm ${
              m.role === 'user'
                ? 'bg-primary text-text-primary rounded-br-none'
                : 'bg-secondary text-white rounded-bl-none'
            }`}>
              <p className={`text-[10px] uppercase font-semibold mb-0.5 tracking-wider ${
                m.role === 'user' ? 'text-secondary/70' : 'text-primary/90'
              }`}>
                {m.role === 'user' ? 'You' : 'LexFlow AI'}
              </p>
              <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-secondary text-white rounded-lg rounded-bl-none px-3 py-2 text-sm shadow-sm flex items-center gap-2">
              <span className="inline-block w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="inline-block w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="inline-block w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      <form onSubmit={handleSend} className="p-3 border-t border-border bg-surface flex gap-2 rounded-b-lg">
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Ask a legal query or raise specific doubts..."
          className="flex-1 border border-border bg-[#FAFAF8] rounded px-3 py-1.5 text-sm focus:outline-none focus:border-primary-dark transition-all text-text-primary"
          disabled={loading}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="bg-primary text-text-on-primary text-sm font-semibold px-4 py-1.5 rounded hover:bg-primary-dark transition-all disabled:opacity-50 flex items-center gap-1 shadow-sm"
        >
          <span>Send</span>
          <span>→</span>
        </button>
      </form>
    </div>
  );
}
