// websocketService.ts — Spring Boot ke native WebSocket se connection
// Backend: /ws/room/{roomId} (Spring WebSocketHandler)
// Socket.io NAHI use karta — browser ka native WebSocket API use karta hai

class WebSocketService {
  private socket: WebSocket | null = null;
  private roomId: string | null    = null;
  private listeners: Map<string, Set<(data: unknown) => void>> = new Map();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  // ── connect ──────────────────────────────────────────────────────
  connect(roomId: string, token: string): void {
    if (this.socket?.readyState === WebSocket.OPEN && this.roomId === roomId) {
      return; // already connected to same room
    }

    this.disconnect(); // pehle wala connection band karo
    this.roomId = roomId;

    // Dev: Vite proxy forwards /ws → backend
    // Prod (Vercel+Render): VITE_WS_URL=wss://your-backend.onrender.com
    const wsBase = import.meta.env.VITE_WS_URL
      ?? `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.host}`;
    const url = `${wsBase}/ws/room/${roomId}?token=${encodeURIComponent(token)}`;

    this.socket = new WebSocket(url);

    this.socket.onopen = () => {
      console.log("WebSocket: Connected to room", roomId);
      // Room join message bhejo — Spring WebSocketHandler expect karta hai
      this.send({ type: "join-room", payload: {} });
    };

    this.socket.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data) as { type: string; payload?: unknown };
        this._dispatch(msg.type, msg.payload);
      } catch {
        console.warn("WebSocket: Invalid JSON received", event.data);
      }
    };

    this.socket.onclose = (ev) => {
      console.log("WebSocket: Closed", ev.code, ev.reason);
      // Abnormal close pe reconnect karo (1000 = normal close)
      if (ev.code !== 1000 && this.roomId) {
        this.reconnectTimer = setTimeout(() => {
          if (this.roomId) this.connect(this.roomId, token);
        }, 3000);
      }
    };

    this.socket.onerror = (err) => {
      console.error("WebSocket: Error", err);
    };
  }

  // ── disconnect ───────────────────────────────────────────────────
  disconnect(): void {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.socket) {
      this.socket.close(1000, "User left room");
      this.socket = null;
    }
    this.roomId = null;
  }

  // ── send — server ko message bhejo ──────────────────────────────
  send(message: { type: string; payload?: unknown }): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(message));
    } else {
      console.warn("WebSocket: Not connected, cannot send", message.type);
    }
  }

  // ── on — event listener register karo ───────────────────────────
  on(event: string, callback: (data: unknown) => void): void {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event)!.add(callback);
  }

  // ── off — event listener hatao ───────────────────────────────────
  off(event: string, callback: (data: unknown) => void): void {
    this.listeners.get(event)?.delete(callback);
  }

  // ── emit — alias for send (existing hook compatibility) ──────────
  emit(event: string, data?: unknown): void {
    this.send({ type: event, payload: data });
  }

  isConnected(): boolean {
    return this.socket?.readyState === WebSocket.OPEN;
  }

  private _dispatch(event: string, data: unknown): void {
    this.listeners.get(event)?.forEach((cb) => cb(data));
  }
}

const websocketService = new WebSocketService();
export default websocketService;
