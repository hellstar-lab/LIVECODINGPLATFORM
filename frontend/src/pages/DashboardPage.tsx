import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { logout } from "../store/slices/authSlice";
import { joinRoom } from "../store/slices/roomSlice";
import { roomsApi, authApi } from "../services/apiService";

const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((s) => s.auth);

  const [roomId, setRoomId]           = useState("");
  const [roomName, setRoomName]       = useState("");
  const [joining, setJoining]         = useState(false);
  const [creating, setCreating]       = useState(false);
  const [joinError, setJoinError]     = useState("");
  const [createError, setCreateError] = useState("");

  const handleJoin = async () => {
    const id = roomId.trim();
    if (!id) { setJoinError("Enter a Room ID."); return; }
    setJoining(true); setJoinError("");
    try {
      const res = await roomsApi.join(id);
      const room = res.data.data;
      dispatch(joinRoom({ roomId: room.id, roomName: room.name, isHost: false }));
      navigate(`/editor/${room.id}`);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setJoinError(e.response?.data?.message ?? "Room not found. Check the ID.");
    } finally {
      setJoining(false);
    }
  };

  const handleCreate = async () => {
    const name = roomName.trim() || `${user?.username}'s Room`;
    setCreating(true); setCreateError("");
    try {
      const res = await roomsApi.create(name);
      const room = res.data.data;
      dispatch(joinRoom({ roomId: room.id, roomName: room.name, isHost: true }));
      navigate(`/editor/${room.id}`);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setCreateError(e.response?.data?.message ?? "Could not create room.");
    } finally {
      setCreating(false);
    }
  };

  const handleLogout = async () => {
    try { await authApi.logout(); } catch { /* ignore */ }
    dispatch(logout());
    navigate("/");
  };

  const initials = user?.username?.slice(0, 2).toUpperCase() ?? "U";

  return (
    <div className="dash-page">
      <nav className="dash-nav">
        <span className="dash-nav-logo">
          <span className="logo-mark">⌨</span>
          LiveCode
        </span>
        <div className="dash-nav-right">
          <div className="avatar-chip">
            <div className="avatar-circle">{initials}</div>
            {user?.username}
          </div>
          <button className="btn-ghost" onClick={handleLogout}>Sign out</button>
        </div>
      </nav>

      <div className="dash-body">
        <div className="dash-center">
          <div className="dash-hero">
            <h1 className="dash-title">Start coding</h1>
            <p className="dash-sub">Join an existing room or create a new one</p>
          </div>

          {/* Join by ID */}
          <div className="dash-card">
            <div className="dash-card-label">
              <div className="dash-card-icon join">→</div>
              Join a room
            </div>
            <div className="dash-row">
              <input
                className="dash-input dash-input-mono"
                placeholder="Paste Room ID..."
                value={roomId}
                onChange={(e) => { setRoomId(e.target.value); setJoinError(""); }}
                onKeyDown={(e) => e.key === "Enter" && handleJoin()}
                disabled={joining}
                autoFocus
              />
              <button
                className="dash-btn-join"
                onClick={handleJoin}
                disabled={joining || !roomId.trim()}
              >
                {joining ? "Joining…" : "Join →"}
              </button>
            </div>
            {joinError && (
              <div className="error-banner" style={{ marginTop: 10, marginBottom: 0 }}>
                <span>⚠</span>{joinError}
              </div>
            )}
          </div>

          {/* Divider */}
          <div className="dash-divider">
            <div className="dash-divider-line" />
            <span className="dash-divider-text">OR</span>
            <div className="dash-divider-line" />
          </div>

          {/* Create room */}
          <div className="dash-card">
            <div className="dash-card-label">
              <div className="dash-card-icon create">+</div>
              Create a room
            </div>
            <div className="dash-row">
              <input
                className="dash-input"
                placeholder={`${user?.username ?? "Your"}'s Room`}
                value={roomName}
                onChange={(e) => { setRoomName(e.target.value); setCreateError(""); }}
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                disabled={creating}
              />
              <button
                className="dash-btn-create"
                onClick={handleCreate}
                disabled={creating}
              >
                {creating ? "Creating…" : "Create"}
              </button>
            </div>
            {createError && (
              <div className="error-banner" style={{ marginTop: 10, marginBottom: 0 }}>
                <span>⚠</span>{createError}
              </div>
            )}
            <p className="dash-hint">A unique Room ID will be generated — share it with your teammates.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
