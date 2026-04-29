import React, { useState, useRef, useEffect } from "react";
import { useAppSelector } from "../store/hooks";

interface Props {
  sendChatMessage: (text: string, userId: string, userName: string) => void;
}

const ChatPanel: React.FC<Props> = ({ sendChatMessage }) => {
  const [input, setInput]     = useState("");
  const { messages }          = useAppSelector((s) => s.chat);
  const { user }              = useAppSelector((s) => s.auth);
  const bottomRef             = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = () => {
    if (!input.trim() || !user) return;
    sendChatMessage(input.trim(), user.id, user.username);
    setInput("");
  };

  const fmt = (ts: number) =>
    new Date(ts).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });

  const avatarColor = (name: string) => {
    const palette = ["#4f6ef7", "#7c5cfc", "#10b981", "#f59e0b", "#ef4444", "#06b6d4"];
    let h = 0;
    for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % palette.length;
    return palette[h];
  };

  return (
    <div className="chat-panel">
      <div className="chat-topbar">
        <div className="chat-topbar-title">
          <div className="chat-icon">💬</div>
          <span className="chat-title-text">Team Chat</span>
        </div>
        <span className="chat-msg-count">{messages.length}</span>
      </div>

      <div className="messages-area">
        {messages.length === 0 ? (
          <div className="no-msgs">
            <div className="no-msgs-icon">💬</div>
            <span>No messages yet</span>
            <span style={{ fontSize: 12 }}>Say something!</span>
          </div>
        ) : (
          messages.map((msg) => {
            if (msg.type === "system") {
              return <div key={msg.id} className="system-pill">{msg.text}</div>;
            }

            const isMe = msg.userId === user?.id;
            return (
              <div key={msg.id} className={`msg-group ${isMe ? "mine" : "theirs"}`}>
                {!isMe && (
                  <div className="msg-sender-row">
                    <div
                      className="msg-avatar"
                      style={{ background: avatarColor(msg.userName) }}
                    >
                      {msg.userName.slice(0, 2).toUpperCase()}
                    </div>
                    <span className="msg-name">{msg.userName}</span>
                  </div>
                )}
                <div className={`msg-bubble ${isMe ? "mine" : "theirs"}`}>
                  <div className="msg-text">{msg.text}</div>
                </div>
                <div className={`msg-time ${isMe ? "mine" : "theirs"}`}>
                  {fmt(msg.timestamp)}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <div className="chat-input-bar">
        <input
          type="text"
          className="chat-input"
          placeholder="Message..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), send())}
        />
        <button className="send-btn" onClick={send} disabled={!input.trim()}>
          ➤
        </button>
      </div>
    </div>
  );
};

export default ChatPanel;
