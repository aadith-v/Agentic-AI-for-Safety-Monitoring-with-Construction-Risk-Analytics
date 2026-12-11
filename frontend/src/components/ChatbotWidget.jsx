import { useState, useEffect, useRef } from 'react';
import { Send, X, RotateCcw } from 'lucide-react';
import './ChatbotWidget.css';

const API_BASE_URL = 'http://localhost:5000';

const INITIAL_MESSAGES = [
  {
    id: 1,
    sender: 'assistant',
    text: "### BuildSure Safety Copilot\nAsk about **live site risk scores**, **OSHA 1926 rules**, **PPE compliance**, or **insurance exposure**.",
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }
];

const QUICK_PROMPTS = [
  "Live site risk score",
  "OSHA 1926 compliance",
  "Insurance loss exposure",
  "PPE violation rules"
];

export default function ChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(() => {
    try {
      const saved = sessionStorage.getItem('buildsure_chat_history');
      return saved ? JSON.parse(saved) : INITIAL_MESSAGES;
    } catch {
      return INITIAL_MESSAGES;
    }
  });

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showCallout, setShowCallout] = useState(true);

  const messagesEndRef = useRef(null);
  const nextIdRef = useRef(100);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, loading]);

  useEffect(() => {
    try {
      sessionStorage.setItem('buildsure_chat_history', JSON.stringify(messages));
    } catch (e) {
      console.error("Failed to save chat history", e);
    }
  }, [messages]);

  const handleSendMessage = async (textToSend) => {
    const query = (textToSend || input).trim();
    if (!query || loading) return;

    nextIdRef.current += 1;
    const userMsg = {
      id: nextIdRef.current,
      sender: 'user',
      text: query,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: query,
          history: messages.slice(-6).map(m => ({
            role: m.sender === 'user' ? 'user' : 'model',
            parts: [{ text: m.text }]
          }))
        })
      });

      const data = await response.json();

      if (data.success) {
        nextIdRef.current += 1;
        const botMsg = {
          id: nextIdRef.current,
          sender: 'assistant',
          text: data.response,
          source: data.source,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setMessages(prev => [...prev, botMsg]);
      } else {
        throw new Error(data.error || 'Failed to receive response from Safety AI server.');
      }
    } catch (err) {
      console.error("Chatbot request error:", err);
      setError(err.message || "Network error. Check backend connection.");
    } finally {
      setLoading(false);
    }
  };

  const handleClearChat = () => {
    setMessages(INITIAL_MESSAGES);
    sessionStorage.removeItem('buildsure_chat_history');
    setError(null);
  };

  const parseInlineStyles = (str) => {
    const parts = str.split(/(\*\*.*?\*\*|`.*?`)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i} style={{ color: '#f3f6fa', fontWeight: 600 }}>{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return <code key={i}>{part.slice(1, -1)}</code>;
      }
      return part;
    });
  };

  const renderFormattedText = (text) => {
    if (!text) return null;
    return text.split('\n').map((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('### ')) {
        return (
          <h4 key={idx} style={{ color: '#a5b4fc', margin: '4px 0 6px', fontSize: '13.5px', fontWeight: 600 }}>
            {trimmed.replace('### ', '')}
          </h4>
        );
      }
      if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        return (
          <li key={idx} style={{ marginLeft: '14px', listStyleType: 'disc' }}>
            {parseInlineStyles(trimmed.substring(2))}
          </li>
        );
      }
      if (/^\d+\.\s/.test(trimmed)) {
        return (
          <div key={idx} style={{ marginLeft: '6px', margin: '3px 0' }}>
            {parseInlineStyles(trimmed)}
          </div>
        );
      }
      if (!trimmed) return <div key={idx} style={{ height: '4px' }} />;
      return <p key={idx} style={{ margin: '3px 0' }}>{parseInlineStyles(trimmed)}</p>;
    });
  };

  return (
    <div className="chatbot-floating-wrapper">
      {!isOpen && showCallout && (
        <div className="chatbot-callout-pill">
          <span>Safety Copilot</span> • Ask BuildSure AI
        </div>
      )}

      <button
        className="chatbot-launcher-btn"
        onClick={() => {
          setIsOpen(!isOpen);
          setShowCallout(false);
        }}
        title="Open Safety Copilot"
        aria-label="Toggle Safety Copilot"
      >
        <img
          src="/bot-avatar.png"
          alt="Safety Copilot"
          className="chatbot-avatar-img"
        />
        <span className="chatbot-online-indicator" />
      </button>

      {isOpen && (
        <div className="chatbot-window">
          <div className="chatbot-header">
            <div className="chatbot-header-left">
              <div className="chatbot-header-avatar-ring">
                <img src="/bot-avatar.png" alt="Avatar" />
                <div className="chatbot-online-dot" />
              </div>
              <div className="chatbot-header-info">
                <h4>Safety Copilot</h4>
                <p>OSHA 1926 &amp; Site Telemetry</p>
              </div>
            </div>

            <div className="chatbot-header-actions">
              <button className="chatbot-icon-btn" onClick={handleClearChat} title="Reset chat">
                <RotateCcw size={14} />
              </button>
              <button className="chatbot-icon-btn" onClick={() => setIsOpen(false)} title="Close chat">
                <X size={15} />
              </button>
            </div>
          </div>

          <div className="chatbot-messages-body">
            {messages.map((msg) => (
              <div key={msg.id} className={`chatbot-msg-row ${msg.sender}`}>
                {msg.sender === 'assistant' && (
                  <img src="/bot-avatar.png" alt="Copilot" className="chatbot-msg-avatar" />
                )}
                <div className="chatbot-msg-bubble">
                  {renderFormattedText(msg.text)}
                  <span className="chatbot-msg-time">{msg.time}</span>
                </div>
              </div>
            ))}

            {messages.length === 1 && (
              <div className="chatbot-quick-prompts">
                {QUICK_PROMPTS.map((prompt, idx) => (
                  <button
                    key={idx}
                    className="chatbot-prompt-chip"
                    onClick={() => handleSendMessage(prompt)}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {loading && (
              <div className="chatbot-msg-row assistant">
                <img src="/bot-avatar.png" alt="Copilot" className="chatbot-msg-avatar" />
                <div className="chatbot-typing-indicator">
                  <div className="chatbot-typing-dot" />
                  <div className="chatbot-typing-dot" />
                  <div className="chatbot-typing-dot" />
                </div>
              </div>
            )}

            {error && (
              <div className="chatbot-error-banner">
                <span>{error}</span>
                <button
                  style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', textDecoration: 'underline', fontSize: '12px' }}
                  onClick={() => handleSendMessage(messages[messages.length - 1]?.text)}
                >
                  Retry
                </button>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="chatbot-footer">
            <form
              className="chatbot-input-form"
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
            >
              <input
                type="text"
                className="chatbot-input-field"
                placeholder="Ask about site risk, OSHA rules, or PPE..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={loading}
              />
              <button
                type="submit"
                className="chatbot-send-btn"
                disabled={!input.trim() || loading}
                title="Send"
              >
                <Send size={15} />
              </button>
            </form>
            <div className="chatbot-footer-subtext">
              BuildSure AI • Live Telemetry &amp; OSHA 1926 Knowledge
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
