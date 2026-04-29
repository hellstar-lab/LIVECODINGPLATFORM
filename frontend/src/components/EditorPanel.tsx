import React from "react";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { setCode, setLanguage, setTheme } from "../store/slices/editorSlice";
import MonacoEditor from "./MonacoEditor";

const LANGUAGES = [
  { value: "python",     label: "Python" },
  { value: "javascript", label: "JavaScript" },
  { value: "java",       label: "Java" },
  { value: "cpp",        label: "C++" },
  { value: "c",          label: "C" },
  { value: "go",         label: "Go" },
];

const THEMES = [
  { value: "vs-dark", label: "Dark" },
  { value: "light",   label: "Light" },
  { value: "hc-black",label: "High Contrast" },
];

interface Props {
  sendCodeUpdate: (code: string) => void;
}

const EditorPanel: React.FC<Props> = ({ sendCodeUpdate }) => {
  const dispatch = useAppDispatch();
  const { language, theme, isReadOnly } = useAppSelector((s) => s.editor);

  const handleCodeChange = (newCode: string) => {
    dispatch(setCode(newCode));
    sendCodeUpdate(newCode);
  };

  return (
    <div className="editor-panel">
      <div className="editor-toolbar">
        <span className="toolbar-label">Editor</span>

        <select
          className="lang-select"
          value={language}
          onChange={(e) => dispatch(setLanguage(e.target.value))}
        >
          {LANGUAGES.map((l) => (
            <option key={l.value} value={l.value}>{l.label}</option>
          ))}
        </select>

        <select
          className="theme-select"
          value={theme}
          onChange={(e) => dispatch(setTheme(e.target.value))}
        >
          {THEMES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>

        {isReadOnly && (
          <span className="readonly-chip locked">Read-only</span>
        )}
      </div>

      <div className="editor-container">
        <MonacoEditor onCodeChange={handleCodeChange} />
      </div>
    </div>
  );
};

export default EditorPanel;
