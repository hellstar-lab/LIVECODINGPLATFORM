import React from "react";
import { useAppSelector } from "../store/hooks";
import websocketService from "../services/websocketService";

const COLORS = ["#4f6ef7","#7c5cfc","#10b981","#f59e0b","#ef4444","#06b6d4"];

const hashColor = (name: string, override?: string) => {
  if (override) return override;
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % COLORS.length;
  return COLORS[h];
};

const ParticipantsList: React.FC = () => {
  const { participants } = useAppSelector((s) => s.room);
  const { user }         = useAppSelector((s) => s.auth);
  const connected        = websocketService.isConnected();

  return (
    <div className="participants-panel">
      <div className="panel-header">
        <div className="panel-header-label">Participants</div>
        <div className={`ws-status ${connected ? "on" : "off"}`}>
          <span className={`ws-dot ${connected ? "on" : ""}`} />
          {connected ? "Connected" : "Disconnected"}
        </div>
      </div>

      <div className="participants-list">
        {participants.length === 0 ? (
          <div style={{ padding: "16px 8px", fontSize: 12, color: "var(--ed-text-2)", textAlign: "center" }}>
            No one else yet
          </div>
        ) : (
          participants.map((p) => (
            <div key={p.id} className={`participant-row ${p.id === user?.id ? "me" : ""}`}>
              <div className="p-avatar" style={{ background: hashColor(p.name, p.color) }}>
                {p.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="p-info">
                <span className="p-name">{p.name}{p.id === user?.id ? " (you)" : ""}</span>
                <span className="p-role">{p.isHost ? "Host" : "Member"}</span>
              </div>
              <span className="p-online" />
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ParticipantsList;
