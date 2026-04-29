import React, { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { joinRoom, leaveRoom } from "../store/slices/roomSlice";
import { executionDone } from "../store/slices/executionSlice";
import useWebSocket from "../hooks/useWebSocket";

import Header from "../components/Header";
import EditorPanel from "../components/EditorPanel";
import TerminalPanel from "../components/TerminalPanel";
import ChatPanel from "../components/ChatPanel";
import ParticipantsList from "../components/ParticipantsList";

const EditorPage: React.FC = () => {
  const { roomId }  = useParams<{ roomId: string }>();
  const navigate    = useNavigate();
  const dispatch    = useAppDispatch();

  const { isAuthenticated } = useAppSelector((s) => s.auth);
  const { isChatOpen }      = useAppSelector((s) => s.chat);
  const { isRunning }       = useAppSelector((s) => s.execution);

  const { sendCodeUpdate, sendChatMessage, runCode } = useWebSocket();

  useEffect(() => {
    if (!isAuthenticated) { navigate("/"); return; }
    if (!roomId)          { navigate("/dashboard"); return; }
    dispatch(joinRoom({ roomId, roomName: `Room ${roomId.slice(0, 8)}`, isHost: false }));
    return () => { dispatch(leaveRoom()); };
  }, [isAuthenticated, roomId, navigate, dispatch]);

  if (!isAuthenticated) return null;

  return (
    <div className="editor-page">
      <Header runCode={runCode} />

      <div className="editor-page-content">
        <div className="sidebar-left">
          <ParticipantsList />
        </div>

        <div className="editor-main">
          <EditorPanel sendCodeUpdate={sendCodeUpdate} />
          <TerminalPanel
            isRunning={isRunning}
            onStart={() => {}}
            onDone={() => dispatch(executionDone())}
          />
        </div>

        {isChatOpen && (
          <div className="sidebar-right">
            <ChatPanel sendChatMessage={sendChatMessage} />
          </div>
        )}
      </div>
    </div>
  );
};

export default EditorPage;
