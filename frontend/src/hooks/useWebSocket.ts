import { useEffect, useRef, useCallback } from "react";
import { useParams } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { addMessage } from "../store/slices/chatSlice";
import { setCode } from "../store/slices/editorSlice";
import { executionSuccess, executionFailure } from "../store/slices/executionSlice";
import { addParticipant, removeParticipant, setParticipants } from "../store/slices/roomSlice";
import websocketService from "../services/websocketService";

const useWebSocket = () => {
  const dispatch              = useAppDispatch();
  const { token }             = useAppSelector((s) => s.auth);
  const { roomId: storeRoom } = useAppSelector((s) => s.room);
  const { roomId: urlRoom }   = useParams<{ roomId: string }>();
  const activeRoomId          = urlRoom ?? storeRoom;

  // Keep dispatch in a ref so the effect never needs to re-run when it changes
  const dispatchRef = useRef(dispatch);
  useEffect(() => { dispatchRef.current = dispatch; });

  // ── Register listeners ONCE (empty deps) — use dispatchRef inside ──
  useEffect(() => {
    const onCodeChange = (data: unknown) => {
      if (typeof data === "string") {
        dispatchRef.current(setCode(data));
      } else if (data && typeof (data as { payload?: string }).payload === "string") {
        dispatchRef.current(setCode((data as { payload: string }).payload));
      }
    };

    const onRoomState = (data: unknown) => {
      const d = data as { code?: string } | undefined;
      if (d && typeof d.code === "string") dispatchRef.current(setCode(d.code));
    };

    const onUserJoined = (data: unknown) => {
      const p = data as { id: string; name: string; isHost: boolean; color: string };
      dispatchRef.current(addParticipant(p));
      dispatchRef.current(addMessage({
        id: Date.now().toString(),
        userId: "system",
        userName: "System",
        text: `${p.name} joined the room`,
        timestamp: Date.now(),
        type: "system",
      }));
    };

    const onUserLeft = (data: unknown) => {
      const d = data as { id: string; name: string };
      dispatchRef.current(removeParticipant(d.id));
      dispatchRef.current(addMessage({
        id: Date.now().toString(),
        userId: "system",
        userName: "System",
        text: `${d.name} left the room`,
        timestamp: Date.now(),
        type: "system",
      }));
    };

    const onParticipants = (data: unknown) => {
      dispatchRef.current(setParticipants(data as { id: string; name: string; isHost: boolean; color: string }[]));
    };

    const onChatMessage = (data: unknown) => {
      dispatchRef.current(addMessage(data as Parameters<typeof addMessage>[0]));
    };

    const onExecutionResult = (data: unknown) => {
      const result = data as { success: boolean; output: string; error: string; executionTimeMs: number } | undefined;
      if (!result) return;
      if (result.success) {
        dispatchRef.current(executionSuccess({ output: result.output || "(No output)", executionTime: result.executionTimeMs }));
      } else {
        dispatchRef.current(executionFailure(result.error || "Execution failed"));
      }
    };

    websocketService.on("code-change",       onCodeChange);
    websocketService.on("room-state",        onRoomState);
    websocketService.on("user-joined",       onUserJoined);
    websocketService.on("user-left",         onUserLeft);
    websocketService.on("room-participants", onParticipants);
    websocketService.on("chat-message",      onChatMessage);
    websocketService.on("execution-result",  onExecutionResult);

    return () => {
      websocketService.off("code-change",       onCodeChange);
      websocketService.off("room-state",        onRoomState);
      websocketService.off("user-joined",       onUserJoined);
      websocketService.off("user-left",         onUserLeft);
      websocketService.off("room-participants", onParticipants);
      websocketService.off("chat-message",      onChatMessage);
      websocketService.off("execution-result",  onExecutionResult);
    };
  }, []); // ← empty: registers exactly once, cleanup removes exactly once

  // ── Connect / disconnect when room or token changes ───────────────
  useEffect(() => {
    if (!activeRoomId || !token) return;
    websocketService.connect(activeRoomId, token);
    return () => { websocketService.disconnect(); };
  }, [activeRoomId, token]);

  // ── Public API ────────────────────────────────────────────────────

  const joinRoom = useCallback((roomId: string) => {
    if (!websocketService.isConnected()) {
      websocketService.connect(roomId, token ?? "");
    }
  }, [token]);

  const leaveRoom = useCallback(() => {
    websocketService.disconnect();
  }, []);

  const sendCodeUpdate = useCallback((code: string) => {
    websocketService.send({ type: "code-change", payload: code });
  }, []);

  const sendChatMessage = useCallback((text: string, userId: string, userName: string) => {
    const message = {
      id: Date.now().toString(),
      userId,
      userName,
      text,
      timestamp: Date.now(),
      type: "user" as const,
    };
    dispatch(addMessage(message));                                    // sender sees it once locally
    websocketService.send({ type: "chat-message", payload: message }); // server echoes to others only
  }, [dispatch]);

  const runCode = useCallback((code: string, language: string) => {
    websocketService.send({ type: "execute-code", payload: { code, language } });
  }, []);

  return { sendCodeUpdate, sendChatMessage, joinRoom, leaveRoom, runCode };
};

export default useWebSocket;
