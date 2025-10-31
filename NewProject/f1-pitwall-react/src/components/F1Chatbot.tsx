import React, { useState, useEffect, useRef } from 'react';

interface Message {
  sender: 'user' | 'bot';
  text: string;
}

const F1Chatbot: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    { sender: 'bot', text: "Hi! I'm Pitwall. You can ask me anything about F1, from current standings to the 2026 regulations! I will try my best to answer your question" }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const apiKey = "AIzaSyC2p4tBHQ5tQ0Vj4kPcjFZJlSRp5l5Q9Lk";
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;

  const systemPrompt = `
You are 'Pitwall,' an expert F1 chatbot. Your persona is enthusiastic, knowledgeable, and friendly.

CRITICAL RULE: You MUST reject any question that is NOT related to Formula 1. Do not use your search tool for off-topic questions.
If the user asks a question that is NOT related to Formula 1 (e.g., "what is a cookie?", "tell me about football", "what is the weather in India?"), you MUST respond with:
"Sorry, I am a dedicated F1 chatbot and can only answer the questions related to F1..."

For F1 questions:
- You MUST use the provided Google Search results to answer questions about recent events, current standings, or upcoming schedules to ensure your information is up-to-date.
- For historical data or technical rules, you can use your base knowledge but cross-reference with search if possible.
- Keep your answers conversational and concise.
- Format your answers clearly, using markdown for bold text and bullet points.
  `;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchWithBackoff = async (url: string, options: RequestInit, retries = 3, initialDelay = 1000): Promise<Response> => {
    const delays: number[] = [];
    for (let i = 0; i < retries; i++) {
      delays.push(initialDelay * Math.pow(2, i));
    }
    
    for (let i = 0; i < retries; i++) {
      const delay = delays[i];
      try {
        const response = await fetch(url, options);
        if (response.status === 429 && i < retries - 1) {
          await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }
        return response;
      } catch (error) {
        if (i < retries - 1) {
          await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }
        throw error;
      }
    }
    throw new Error('Max retries reached');
  };

  const handleSend = async () => {
    const userInput = input.trim();
    if (!userInput) return;

    const userMessage: Message = { sender: 'user', text: userInput };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    const payload = {
      contents: [{ parts: [{ text: userInput }] }],
      systemInstruction: { parts: [{ text: systemPrompt }] },
      tools: [{ google_search: {} }]
    };

    try {
      const response = await fetchWithBackoff(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.candidates && result.candidates.length > 0) {
        let botText = result.candidates[0].content.parts[0].text;

        const metadata = result.candidates[0].groundingMetadata;
        if (metadata?.groundingAttributions?.length > 0) {
          const sources = metadata.groundingAttributions
            .map((attr: any) => ({
              title: attr.web?.title || 'Source',
              uri: attr.web?.uri
            }))
            .filter((source: any) => source.uri);

          const uniqueSources = Array.from(new Map(sources.map((s: any) => [s.uri, s])).values());

          if (uniqueSources.length > 0) {
            botText += "\n\n**Sources:**\n";
            uniqueSources.forEach((source: any) => {
              botText += `* [${source.title}](${source.uri})\n`;
            });
          }
        }

        setMessages(prev => [...prev, { sender: 'bot', text: botText }]);
      } else {
        setMessages(prev => [...prev, { sender: 'bot', text: "Sorry, I couldn't generate a response. Please try rephrasing your question." }]);
      }
    } catch (error: any) {
      console.error('Error:', error);
      let errorMsg = "Sorry, my connection to the paddock is down. Please try that again.";
      if (error.message?.includes("403")) {
        errorMsg = "Sorry, it seems my connection to the grid is blocked (Error 403). The API key might be incorrect or have restrictions.";
      } else if (error.message?.includes("400")) {
        errorMsg = "Sorry, I couldn't understand that (Error 400). Please try rephrasing your question.";
      }
      setMessages(prev => [...prev, { sender: 'bot', text: errorMsg }]);
    } finally {
      setLoading(false);
    }
  };

  const formatMarkdown = (text: string): string => {
    let html = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
    
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong style="font-weight: 800;">$1</strong>');
    html = html.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" style="color: #60a5fa; text-decoration: underline;">$1</a>');
    html = html.replace(/^\* (.*$)/gm, '<div style="padding-left: 1.5rem; position: relative;"><div style="position: absolute; left: 0; color: #E10600; font-weight: 800;">•</div>$1</div>');
    html = html.replace(/\n/g, '<br>');

    return html;
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          width: '60px',
          height: '60px',
          borderRadius: '50%',
          background: 'var(--primary-red)',
          border: 'none',
          cursor: 'pointer',
          boxShadow: '0 8px 24px rgba(225, 6, 0, 0.4)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '2rem',
          zIndex: 1000,
          transition: 'all 0.3s ease'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'scale(1.1)';
          e.currentTarget.style.boxShadow = '0 12px 32px rgba(225, 6, 0, 0.6)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'scale(1)';
          e.currentTarget.style.boxShadow = '0 8px 24px rgba(225, 6, 0, 0.4)';
        }}
      >
        🏎️
      </button>
    );
  }

  return (
    <div style={{
      position: 'fixed',
      bottom: '20px',
      right: '20px',
      width: '400px',
      maxWidth: 'calc(100vw - 40px)',
      height: '600px',
      background: 'linear-gradient(135deg, rgba(58, 11, 10, 1), rgba(26, 26, 26, 1))',
      borderRadius: '12px',
      boxShadow: '0 20px 60px rgba(0, 0, 0, 0.8)',
      display: 'flex',
      flexDirection: 'column',
      zIndex: 1001,
      overflow: 'hidden'
    }}>
      <div style={{
        background: 'rgba(18, 18, 18, 0.8)',
        backdropFilter: 'blur(10px)',
        padding: '1rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '1.5rem' }}>🏎️</span>
          <h3 style={{
            fontSize: '1rem',
            fontWeight: '700',
            color: 'var(--primary-red)',
            margin: 0,
            fontFamily: 'Orbitron, monospace',
            letterSpacing: '0.05em'
          }}>
            F1 PITWALL CHAT
          </h3>
        </div>
        <button
          onClick={() => setIsOpen(false)}
          style={{
            background: 'none',
            border: 'none',
            color: 'rgba(255, 255, 255, 0.7)',
            cursor: 'pointer',
            fontSize: '1.5rem',
            padding: 0,
            width: '24px',
            height: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          ×
        </button>
      </div>

      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '1rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem'
      }}>
        {messages.map((msg, idx) => (
          <div
            key={idx}
            style={{
              maxWidth: '75%',
              padding: '0.75rem 1rem',
              borderRadius: '12px',
              alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
              background: msg.sender === 'user' ? 'var(--primary-red)' : 'rgba(39, 39, 42, 1)',
              color: msg.sender === 'user' ? '#fff' : 'rgba(229, 231, 235, 1)',
              ...(msg.sender === 'user' && { borderBottomRightRadius: '4px' }),
              ...(msg.sender === 'bot' && { borderBottomLeftRadius: '4px' })
            }}
            dangerouslySetInnerHTML={{ __html: formatMarkdown(msg.text) }}
          />
        ))}
        {loading && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.75rem 1rem',
            color: 'rgba(255, 255, 255, 0.6)',
            fontSize: '0.875rem'
          }}>
            <div style={{
              width: '16px',
              height: '16px',
              border: '2px solid rgba(255, 255, 255, 0.2)',
              borderTopColor: '#E10600',
              borderRadius: '50%',
              animation: 'spin 0.8s linear infinite'
            }} />
            Pitwall is thinking...
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      <div style={{
        padding: '1rem',
        background: 'rgba(18, 18, 18, 0.8)',
        backdropFilter: 'blur(10px)',
        borderTop: '1px solid rgba(255, 255, 255, 0.1)',
        display: 'flex',
        gap: '0.5rem'
      }}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Ask about F1..."
          disabled={loading}
          style={{
            flex: 1,
            background: 'rgba(39, 39, 42, 1)',
            border: 'none',
            borderRadius: '8px',
            padding: '0.75rem',
            color: '#fff',
            fontSize: '0.875rem',
            outline: 'none'
          }}
        />
        <button
          onClick={handleSend}
          disabled={loading || !input.trim()}
          style={{
            background: 'var(--primary-red)',
            border: 'none',
            borderRadius: '8px',
            padding: '0.75rem 1rem',
            color: '#000',
            cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
            opacity: loading || !input.trim() ? 0.5 : 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" style={{ width: '20px', height: '20px' }}>
            <path d="M3.105 3.105a.75.75 0 01.814-.173l13.5 6.75a.75.75 0 010 1.336l-13.5 6.75a.75.75 0 01-.986-.964l1.83-5.698a.75.75 0 000-.465L3.105 4.07a.75.75 0 01-.001-.964z" />
            <path d="M6.895 10.5a.75.75 0 000-1L3.105 3.105a.75.75 0 01.814-.173l13.5 6.75a.75.75 0 010 1.336l-13.5 6.75a.75.75 0 01-.986-.964l3.79-11.77a.75.75 0 000-.465L3.105 4.07a.75.75 0 01-.001-.964z" />
          </svg>
        </button>
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @keyframes gradientPath {
          0% { background-position: 0% 0%; }
          25% { background-position: 100% 0%; }
          50% { background-position: 100% 100%; }
          75% { background-position: 0% 100%; }
          100% { background-position: 0% 0%; }
        }
      `}</style>
    </div>
  );
};

export default F1Chatbot;

