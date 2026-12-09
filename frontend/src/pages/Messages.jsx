import { useEffect, useRef, useState } from "react";
import { MessageCircle, Send, UserRound } from "lucide-react";
import API from "../services/api";
import { getTokenUserId, isManager } from "../utils/auth";
import { connectWorkspaceSocket } from "../services/workspaceSocket";

const mergeMessage = (current, incoming) => {
  if (current.some((message) => message._id === incoming._id)) return current;
  return [...current, incoming].sort(
    (first, second) => new Date(first.createdAt) - new Date(second.createdAt)
  );
};

export default function Messages() {
  const manager = isManager();
  const userId = getTokenUserId();
  const [contacts, setContacts] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [messages, setMessages] = useState([]);
  const [unread, setUnread] = useState({});
  const [draft, setDraft] = useState("");
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [loadedConversationId, setLoadedConversationId] = useState("");
  const [connected, setConnected] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [typingUserIds, setTypingUserIds] = useState({});
  const [onlineUserIds, setOnlineUserIds] = useState({});
  const socketRef = useRef(null);
  const selectedRef = useRef(selectedId);
  const messagesEndRef = useRef(null);
  const typingTimerRef = useRef(null);

  useEffect(() => {
    selectedRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    let active = true;
    API.get("/messages/contacts")
      .then((response) => {
        if (!active) return;
        const availableContacts = response.data.contacts || [];
        setContacts(availableContacts);
        setSelectedId((current) =>
          availableContacts.some((contact) => contact._id === current)
            ? current
            : availableContacts[0]?._id || ""
        );
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || "Unable to load message contacts.");
      })
      .finally(() => {
        if (active) setLoadingContacts(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const socket = connectWorkspaceSocket();
    if (!socket) return undefined;
    socketRef.current = socket;

    socket.on("connect", () => {
      setConnected(true);
      setError("");
    });
    socket.on("disconnect", () => {
      setConnected(false);
      setOnlineUserIds({});
      setTypingUserIds({});
    });
    socket.on("connect_error", () => {
      setConnected(false);
      setError("Realtime messaging is unavailable. Check your connection and sign in again.");
    });
    socket.on("typing:update", (update) => {
      if (!update?.userId) return;
      setTypingUserIds((current) => ({ ...current, [update.userId]: update.typing }));
    });
    socket.on("presence:snapshot", (userIds) => {
      if (!Array.isArray(userIds)) return;
      setOnlineUserIds(Object.fromEntries(userIds.map((id) => [id, true])));
    });
    socket.on("presence:update", (update) => {
      if (!update?.userId) return;
      setOnlineUserIds((current) => ({ ...current, [update.userId]: update.online }));
    });
    socket.on("message:new", (message) => {
      const peerId = message.sender?._id === userId
        ? message.recipient?._id
        : message.sender?._id;

      if (peerId === selectedRef.current) {
        setMessages((current) => mergeMessage(current, message));
        setUnread((current) => ({ ...current, [peerId]: 0 }));
      } else if (message.recipient?._id === userId) {
        setUnread((current) => ({ ...current, [peerId]: (current[peerId] || 0) + 1 }));
      }
    });

    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [userId]);

  useEffect(() => {
    if (!selectedId) return undefined;

    let active = true;
    API.get(`/messages/${selectedId}`)
      .then((response) => {
        if (!active) return;
        const history = response.data.messages || [];
        setMessages((current) => history.reduce(mergeMessage, current));
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || "Unable to load this conversation.");
      })
      .finally(() => {
        if (active) setLoadedConversationId(selectedId);
      });

    return () => {
      active = false;
    };
  }, [selectedId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const selectedContact = contacts.find((contact) => contact._id === selectedId);
  const loadingMessages = Boolean(selectedId && loadedConversationId !== selectedId);

  const selectContact = (contactId) => {
    const socket = socketRef.current;
    if (selectedRef.current && socket?.connected) {
      socket.emit("typing:update", { recipientId: selectedRef.current, typing: false });
    }
    selectedRef.current = contactId;
    setSelectedId(contactId);
    setMessages([]);
    setLoadedConversationId("");
    setError("");
    setUnread((current) => ({ ...current, [contactId]: 0 }));
  };

  const sendMessage = (event) => {
    event.preventDefault();
    const text = draft.trim();
    const socket = socketRef.current;
    if (!text || !selectedId || sending) return;
    if (!socket?.connected) {
      setError("Realtime connection is not ready. Please wait and try again.");
      return;
    }

    setSending(true);
    setError("");
    socket.emit("typing:update", { recipientId: selectedId, typing: false });
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    socket.timeout(10000).emit(
      "message:send",
      { recipientId: selectedId, text },
      (timeoutError, response) => {
        setSending(false);
        if (timeoutError) {
          setError("Message delivery timed out. Please try again.");
          return;
        }
        if (!response?.ok) {
          setError(response?.message || "Unable to send this message.");
          return;
        }
        setMessages((current) => mergeMessage(current, response.message));
        setDraft("");
      }
    );
  };

  const updateDraft = (value) => {
    setDraft(value);
    const socket = socketRef.current;
    if (!socket?.connected || !selectedId) return;

    socket.emit("typing:update", { recipientId: selectedId, typing: Boolean(value.trim()) });
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      socket.emit("typing:update", { recipientId: selectedId, typing: false });
    }, 1200);
  };

  return (
    <div className="form-page">
      <div className="page-heading-row">
        <div>
          <p className="employees-eyebrow">WORKSPACE COMMUNICATION</p>
          <h1>Messages</h1>
          <p>{manager ? "Chat privately with workspace Members." : "Chat privately with your Workspace Admin."}</p>
        </div>
      </div>

      {error && <div className="form-error" role="alert">{error}</div>}
      <section className="messages-layout" aria-label="Workspace messages">
        <aside className="messages-contacts">
          <div className="messages-contacts-heading">
            <h2>{manager ? "Members" : "Workspace Admin"}</h2>
            <span className={connected ? "messages-live" : "messages-offline"}>
              {connected ? "Live" : "Offline"}
            </span>
          </div>
          {loadingContacts ? (
            <p className="employees-message">Loading contacts...</p>
          ) : contacts.length === 0 ? (
            <div className="messages-no-contacts">
              <UserRound size={23} />
              <p>{manager ? "Invite a Member to start a conversation." : "No Workspace Admin is available."}</p>
            </div>
          ) : (
            <div className="messages-contact-list">
              {contacts.map((contact) => (
                <button
                  type="button"
                  key={contact._id}
                  className={`messages-contact${contact._id === selectedId ? " active" : ""}`}
                  onClick={() => selectContact(contact._id)}
                >
                  <span className="messages-contact-avatar">{contact.name?.charAt(0)?.toUpperCase() || "U"}</span>
                  <span className="messages-contact-details">
                    <strong>{contact.name}</strong>
                    {contact.email && <small>{contact.email}</small>}
                  </span>
                  {unread[contact._id] > 0 && <span className="messages-unread">{unread[contact._id]}</span>}
                </button>
              ))}
            </div>
          )}
        </aside>

        <div className="messages-thread">
          {selectedContact ? (
            <>
              <header className="messages-thread-header">
                <span className="messages-contact-avatar">{selectedContact.name?.charAt(0)?.toUpperCase() || "U"}</span>
                <div>
                  <strong>{selectedContact.name}</strong>
                  <small>
                    {typingUserIds[selectedId] ? "Typing..." :
                      onlineUserIds[selectedId] ? "Online" : selectedContact.role}
                  </small>
                </div>
              </header>
              <div className="messages-history" aria-live="polite">
                {loadingMessages ? (
                  <p className="employees-message">Loading messages...</p>
                ) : messages.length === 0 ? (
                  <div className="messages-empty">
                    <MessageCircle size={30} />
                    <p>Start a conversation with {selectedContact.name}.</p>
                  </div>
                ) : messages.map((message) => {
                  const sentByMe = message.sender?.role === (manager ? "manager" : "member");
                  return (
                    <article className={`message-bubble${sentByMe ? " sent" : ""}`} key={message._id}>
                      <p>{message.text}</p>
                      <time dateTime={message.createdAt}>
                        {new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </time>
                    </article>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>
              <form className="messages-composer" onSubmit={sendMessage}>
                <textarea
                  value={draft}
                  onChange={(event) => updateDraft(event.target.value)}
                  placeholder="Write a message..."
                  aria-label="Write a message"
                  maxLength={2000}
                  rows={2}
                />
                <button type="submit" className="primary-action" disabled={!draft.trim() || sending || !connected}>
                  <Send size={16} /> {sending ? "Sending..." : "Send"}
                </button>
              </form>
            </>
          ) : (
            <div className="messages-empty">
              <MessageCircle size={32} />
              <p>{loadingContacts ? "Loading your contacts..." : "Select a contact to start messaging."}</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
