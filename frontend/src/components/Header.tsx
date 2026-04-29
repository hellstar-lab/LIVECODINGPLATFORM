import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { logout } from "../store/slices/authSlice";
import { toggleChat } from "../store/slices/chatSlice";
import { setFontSize, setReadOnly } from "../store/slices/editorSlice";
import { startExecution } from "../store/slices/executionSlice";

interface Props {
  runCode: (code: string, language: string) => void;
}

const Header: React.FC<Props> = ({ runCode }) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  const { user }             = useAppSelector((s) => s.auth);
  const { roomName, roomId, participants, isHost } = useAppSelector((s) => s.room);
  const { unreadCount, isChatOpen } = useAppSelector((s) => s.chat);
  const { code, language, fontSize, isReadOnly } = useAppSelector((s) => s.editor);
  const { isRunning }        = useAppSelector((s) => s.execution);

  const handleRun = () => {
    if (!code.trim() || isRunning) return;
    dispatch(startExecution());
    runCode(code, language);
    const fn = (window as unknown as Record<string, unknown>).__terminalRun;
    if (typeof fn === "function") (fn as () => void)();
  };

  const handleCopyId = () => {
    if (!roomId) return;
    navigator.clipboard.writeText(roomId).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {});
  };

  const handleLogout = async () => {
    try { const { authApi } = await import("../services/apiService"); await authApi.logout(); } catch { /* */ }
    dispatch(logout());
    navigate("/");
  };

  return (
    <header className="top-bar">
      {/* Left */}
      <div className="top-bar-left">
        <button
          onClick={() => navigate("/dashboard")}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 5,
            padding: "5px 10px",
            background: "rgba(255,255,255,0.05)",
            border: "1px solid var(--ed-border)",
            borderRadius: "var(--radius-sm)",
            color: "var(--ed-text-2)",
            fontSize: 12,
            cursor: "pointer",
            fontFamily: "inherit",
            transition: "border-color 0.15s, color 0.15s",
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = "var(--ed-text)"; (e.currentTarget as HTMLButtonElement).style.borderColor = "#8b949e"; }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = "var(--ed-text-2)"; (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--ed-border)"; }}
          title="Back to Dashboard"
        >
          ← Dashboard
        </button>
        <span className="top-bar-logo">
          <span className="top-bar-logo-mark">⌨</span>
          LiveCode
        </span>
        <div className="top-bar-divider" />
        {roomId && (
          <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 4px 4px 10px", background: "rgba(255,255,255,0.05)", border: "1px solid var(--ed-border)", borderRadius: "var(--radius-sm)" }}>
            <span className="room-dot" />
            <span style={{ fontSize: 11, color: "var(--ed-text-2)", fontWeight: 500, maxWidth: 120, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={roomName}>
              {roomName}
            </span>
            <span style={{ fontSize: 10, color: "var(--ed-text-2)", opacity: 0.5, margin: "0 2px" }}>·</span>
            <span style={{ fontSize: 11, color: "var(--ed-text-2)", fontFamily: "monospace", letterSpacing: "0.04em", opacity: 0.7 }}>
              {roomId.slice(0, 8)}…
            </span>
            <button
              onClick={handleCopyId}
              title="Copy full Room ID"
              style={{
                padding: "3px 8px",
                background: copied ? "rgba(16,185,129,0.15)" : "rgba(255,255,255,0.07)",
                border: `1px solid ${copied ? "rgba(16,185,129,0.4)" : "var(--ed-border)"}`,
                borderRadius: 4,
                color: copied ? "var(--ed-green)" : "var(--ed-text-2)",
                fontSize: 11,
                fontWeight: 600,
                cursor: "pointer",
                fontFamily: "inherit",
                transition: "all 0.15s",
                whiteSpace: "nowrap",
              }}
            >
              {copied ? "✓ Copied!" : "Copy ID"}
            </button>
          </div>
        )}
        <span style={{ fontSize: 11, color: "var(--ed-text-2)" }}>
          {participants.length} online
        </span>
      </div>

      {/* Center */}
      <div className="top-bar-center">
        <div className="font-ctrl" style={{ marginRight: 6 }}>
          <button className="font-btn" onClick={() => fontSize > 10 && dispatch(setFontSize(fontSize - 1))}>A−</button>
          <span className="font-val">{fontSize}</span>
          <button className="font-btn" onClick={() => fontSize < 24 && dispatch(setFontSize(fontSize + 1))}>A+</button>
        </div>

        <span style={{
          padding: "5px 10px",
          background: "rgba(255,255,255,0.05)",
          border: "1px solid var(--ed-border)",
          borderRadius: "var(--radius-sm)",
          fontSize: 12,
          color: "var(--ed-text-2)",
          fontWeight: 600,
          letterSpacing: "0.04em",
          marginRight: 8,
        }}>
          {language.toUpperCase()}
        </span>

        <button
          className={`run-button ${isRunning ? "running" : ""}`}
          onClick={handleRun}
          disabled={isRunning}
        >
          {isRunning
            ? <><span className="spinner" />Running</>
            : <><span style={{ fontSize: 11 }}>▶</span> Run</>}
        </button>

        {isHost && (
          <button
            className={`readonly-chip ${isReadOnly ? "locked" : "unlocked"}`}
            onClick={() => dispatch(setReadOnly(!isReadOnly))}
            style={{ marginLeft: 8 }}
          >
            {isReadOnly ? "🔒 Locked" : "🔓 Open"}
          </button>
        )}
      </div>

      {/* Right */}
      <div className="top-bar-right">
        <button
          className={`chat-btn ${isChatOpen ? "active" : ""}`}
          onClick={() => dispatch(toggleChat())}
        >
          💬 Chat
          {unreadCount > 0 && <span className="chat-badge">{unreadCount}</span>}
        </button>

        <div className="user-pill">
          <div className="user-avatar">
            {user?.username?.slice(0, 2).toUpperCase() ?? "U"}
          </div>
          {user?.username}
        </div>

        <button className="logout-pill" onClick={handleLogout}>Sign out</button>
      </div>
    </header>
  );
};

export default Header;
