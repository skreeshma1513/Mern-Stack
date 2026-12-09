import { useEffect, useRef, useState } from "react";
import { Bot, Send, Sparkles, UserRound } from "lucide-react";
import API from "../services/api";
import { isManager } from "../utils/auth";

const openingMessage = {
  role: "assistant",
  content: "Hi! I’m PulseWork AI. Ask me about your workspace, tasks, or how to get something done."
};

export default function AI() {
  const manager = isManager();
  const [messages, setMessages] = useState([openingMessage]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const endOfMessages = useRef(null);

  useEffect(() => {
    endOfMessages.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const sendMessage = async (event) => {
    event.preventDefault();
    const message = draft.trim();
    if (!message || sending) return;

    const conversation = messages.slice(1).slice(-10);
    if (conversation[0]?.role === "assistant") conversation.shift();
    setMessages((current) => [...current, { role: "user", content: message }]);
    setDraft("");
    setSending(true);
    setError("");

    try {
      const response = await API.post("/ai/chat", {
        message,
        history: conversation
      });
      setMessages((current) => [...current, { role: "assistant", content: response.data.reply }]);
    } catch (err) {
      setMessages((current) => current.slice(0, -1));
      setDraft(message);
      setError(err.response?.data?.message || "Unable to get a response. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const suggestions = manager
    ? ["Show me pending tasks", "How is my team doing?", "Help me plan a task"]
    : ["What tasks are assigned to me?", "What should I work on first?", "How do I update a task?"];

  return (
    <div className="form-page">
      <div className="page-heading-row">
        <div>
          <p className="employees-eyebrow">PULSEWORK AI</p>
          <h1>AI Chat</h1>
          <p>Ask a question and get help with your workspace.</p>
        </div>
      </div>

      <section className="workspace-form ai-chat" aria-label="PulseWork AI chat">
        <div className="ai-chat-header">
          <div className="form-heading-icon"><Sparkles size={20} /></div>
          <div><h2>PulseWork Assistant</h2><p>{manager ? "Workspace-aware help for managers" : "Private help for your assigned work"}</p></div>
        </div>
        <p className="ai-chat-privacy">Your message and limited, role-appropriate workspace details are sent to Gemini to generate a reply.</p>

        <div className="ai-chat-messages" aria-live="polite">
          {messages.map((message, index) => (
            <div className={`ai-chat-message ${message.role}`} key={`${message.role}-${index}`}>
              <span className="ai-chat-avatar">
                {message.role === "assistant" ? <Bot size={17} /> : <UserRound size={17} />}
              </span>
              <p>{message.content}</p>
            </div>
          ))}
          {sending && <div className="ai-chat-thinking"><span /> PulseWork AI is thinking...</div>}
          <div ref={endOfMessages} />
        </div>

        {error && <div className="form-error" role="alert">{error}</div>}
        {messages.length === 1 && (
          <div className="ai-chat-suggestions">
            {suggestions.map((suggestion) => (
              <button type="button" key={suggestion} onClick={() => setDraft(suggestion)}>{suggestion}</button>
            ))}
          </div>
        )}
        <form className="ai-chat-composer" onSubmit={sendMessage}>
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Ask PulseWork AI..."
            aria-label="Message PulseWork AI"
            maxLength={2000}
            rows={2}
          />
          <button type="submit" className="primary-action" disabled={sending || !draft.trim()} aria-label="Send message">
            <Send size={17} /> Send
          </button>
        </form>
      </section>
    </div>
  );
}
