import React, { useEffect, useRef, useCallback } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { useAppSelector } from "../store/hooks";
import "@xterm/xterm/css/xterm.css";

interface Props {
  isRunning: boolean;
  onStart: () => void;
  onDone: () => void;
}

const TerminalPanel: React.FC<Props> = ({ isRunning, onStart, onDone }) => {
  const termRef     = useRef<HTMLDivElement>(null);
  const xtermRef    = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const wsRef       = useRef<WebSocket | null>(null);

  // Keep latest values in refs so callbacks never go stale
  const onStartRef  = useRef(onStart);
  const onDoneRef   = useRef(onDone);
  useEffect(() => { onStartRef.current = onStart; }, [onStart]);
  useEffect(() => { onDoneRef.current  = onDone;  }, [onDone]);

  const codeRef     = useRef("");
  const languageRef = useRef("");
  const tokenRef    = useRef<string | null>(null);

  const { code, language } = useAppSelector((s) => s.editor);
  const { token }          = useAppSelector((s) => s.auth);

  useEffect(() => { codeRef.current     = code;     }, [code]);
  useEffect(() => { languageRef.current = language; }, [language]);
  useEffect(() => { tokenRef.current    = token;    }, [token]);

  useEffect(() => {
    if (!termRef.current) return;

    const term = new Terminal({
      theme: {
        background: "#0d1117",
        foreground: "#e6edf3",
        cursor: "#4f6ef7",
        selectionBackground: "rgba(79,110,247,0.3)",
        black: "#0d1117",
        brightBlack: "#8b949e",
      },
      fontFamily: "'JetBrains Mono', 'Fira Code', 'Courier New', monospace",
      fontSize: 13,
      lineHeight: 1.5,
      cursorBlink: true,
      convertEol: true,
      scrollback: 2000,
    });

    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(termRef.current);
    fit.fit();

    xtermRef.current    = term;
    fitAddonRef.current = fit;

    term.writeln("\x1b[2m$ LiveCode terminal ready — press Run to execute\x1b[0m");

    const ro = new ResizeObserver(() => fitAddonRef.current?.fit());
    ro.observe(termRef.current);

    return () => { ro.disconnect(); term.dispose(); xtermRef.current = null; };
  }, []);

  const disconnect = useCallback(() => {
    if (wsRef.current) { wsRef.current.close(1000); wsRef.current = null; }
  }, []);

  const runCode = useCallback(() => {
    const term = xtermRef.current;
    if (!term) return;

    disconnect();
    term.reset();
    term.writeln(`\x1b[33m▶ Running ${languageRef.current}...\x1b[0m`);
    onStartRef.current();

    const wsBase = import.meta.env.VITE_WS_URL
      ?? `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.host}`;

    const ws = new WebSocket(
      `${wsBase}/ws/terminal?token=${encodeURIComponent(tokenRef.current ?? "")}`
    );
    wsRef.current = ws;

    ws.onopen = () => {
      // Send code + language to start the process
      ws.send(JSON.stringify({
        type: "start",
        code: codeRef.current,
        language: languageRef.current,
      }));

      // Every keystroke goes straight to the backend — no local echo,
      // backend echoes everything (handles both live process and Judge0 modes)
      term.onKey(({ key, domEvent }) => {
        if (ws.readyState !== WebSocket.OPEN) return;

        let data = key;
        if (domEvent.keyCode === 13) data = "\r";
        else if (domEvent.keyCode === 8) data = "\x7f";

        ws.send(JSON.stringify({ type: "input", data }));
      });
    };

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data) as { type: string; data?: string; exitCode?: number };
        if (msg.type === "output" && msg.data) {
          term.write(msg.data);
        } else if (msg.type === "done") {
          term.writeln("");
          term.writeln(
            msg.exitCode === 0
              ? "\x1b[32m✓ Exited with code 0\x1b[0m"
              : `\x1b[31m✗ Exited with code ${msg.exitCode}\x1b[0m`
          );
          onDoneRef.current();
          wsRef.current = null;
        }
      } catch { /* ignore */ }
    };

    ws.onclose = (ev) => {
      if (ev.code !== 1000) {
        term.writeln("\x1b[31m\r\nConnection lost.\x1b[0m");
        onDoneRef.current();
      }
    };

    ws.onerror = () => {
      term.writeln("\x1b[31m\r\nWebSocket error.\x1b[0m");
      onDoneRef.current();
    };

  }, [disconnect]);

  useEffect(() => {
    (window as unknown as Record<string, unknown>).__terminalRun = runCode;
    return () => { delete (window as unknown as Record<string, unknown>).__terminalRun; };
  }, [runCode]);

  const tagClass = isRunning ? "running" : "ready";
  const tagLabel = isRunning ? "Running" : "Ready";

  return (
    <div className="terminal-panel">
      <div className="terminal-toolbar">
        <div className="terminal-dots">
          <span className="terminal-dot red" />
          <span className="terminal-dot amber" />
          <span className="terminal-dot green" />
        </div>
        <span className="terminal-hint">
          {isRunning ? "Executing..." : "Output appears here"}
        </span>
        <span className={`terminal-tag ${tagClass}`}>{tagLabel}</span>
        <button
          style={{
            padding: "3px 10px",
            background: "transparent",
            border: "1px solid var(--ed-border)",
            borderRadius: 4,
            color: "var(--ed-text-2)",
            fontSize: 11,
            cursor: "pointer",
            fontFamily: "inherit",
          }}
          onClick={() => {
            disconnect();
            xtermRef.current?.reset();
            xtermRef.current?.writeln("\x1b[2m$ LiveCode terminal ready — press Run to execute\x1b[0m");
          }}
        >
          Clear
        </button>
      </div>

      <div ref={termRef} className="terminal-container" />
    </div>
  );
};

export default TerminalPanel;
