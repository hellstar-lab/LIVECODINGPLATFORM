// yeh MonacoEditor.tsx hai — yeh VS Code jaisa editor hai, Monaco library use ki hai
import React from "react"; // React import kiya
import Editor from "@monaco-editor/react"; // Monaco editor ka React wrapper import kiya
import { useAppSelector } from "../store/hooks"; // typed selector hook

// MonacoEditor component ke props ka type define kiya
interface MonacoEditorProps {
  onCodeChange: (code: string) => void; // parent ko code change ki information dene ka function
}

// MonacoEditor component — yeh actual editor hai
const MonacoEditor: React.FC<MonacoEditorProps> = ({ onCodeChange }) => {
  // store se editor ka current state nikala
  const { code, language, theme, fontSize, isReadOnly } = useAppSelector((state) => state.editor);
  // code — editor mein likha hua text
  // language — konsi language select hai
  // theme — dark ya light
  // fontSize — font ka size
  // isReadOnly — sirf padhna hai ya likhna bhi allowed hai

  // handleEditorChange — jab bhi user type kare yeh function chalega
  const handleEditorChange = (value: string | undefined) => {
    const newCode = value ?? ""; // agar value undefined hai to khaali string use karo
    // ?? matlab nullish coalescing operator — null ya undefined pe hi default use hota hai
    onCodeChange(newCode); // parent component ko batao ki code change hua
  };

  return (
    <div className="monaco-wrapper"> {/* wrapper div — styling ke liye */}
      <Editor
        height="100%" // editor ki height 100% rakhi — parent container ki height fill karega
        language={language} // konsi language hai — syntax highlighting isi se hoti hai
        value={code} // editor mein kya show karna hai — Redux store se aa raha hai
        theme={theme} // editor ka theme — "vs-dark" ya "light"
        onChange={handleEditorChange} // jab code change ho to yeh function chalao
        options={{ // editor ke options
          fontSize, // font size Redux se aa rahi hai
          readOnly: isReadOnly, // read only mode — Redux se aa raha hai
          minimap: { enabled: false }, // minimap band kar diya — beginners ke liye confusing hoti hai
          wordWrap: "on", // long lines automatically wrap ho jayengi
          scrollBeyondLastLine: false, // last line ke baad scroll nahi hoga — cleaner feel
          automaticLayout: true, // window resize hone pe editor automatically adjust hoga
          lineNumbers: "on", // line numbers dikhao — debugging mein kaam aata hai
          tabSize: 2, // tab ka size 2 spaces rakha
          insertSpaces: true, // tab press karne pe spaces insert hogi, tab character nahi
          bracketPairColorization: { enabled: true }, // brackets same color mein highlight honge — helpful hai
          suggest: { showKeywords: true }, // keywords ki autocomplete dikhao
          formatOnPaste: true, // paste karne pe code automatically format ho jayega
          formatOnType: false, // type karte waqt format nahi hoga — performance ke liye
        }}
        loading={ // editor load hone tak yeh dikhao
          <div className="editor-loading"> {/* loading state */}
            Loading editor... ⏳ {/* loading text */}
          </div>
        }
      />
    </div>
  );
};

export default MonacoEditor; // component export kiya
