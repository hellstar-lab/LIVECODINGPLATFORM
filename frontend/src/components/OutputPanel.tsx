// yeh OutputPanel.tsx hai — yahan code run karne ka output dikhega
import React from "react"; // React import kiya
import { useAppDispatch, useAppSelector } from "../store/hooks"; // typed hooks
import { clearOutput, setStdin } from "../store/slices/executionSlice";

// OutputPanel component
const OutputPanel: React.FC = () => {
  const dispatch = useAppDispatch(); // dispatch function
  // store se execution ka data nikala
  const { output, error, isRunning, executionTime, stdin } = useAppSelector((state) => state.execution);
  // output — code ka output text
  // error — agar koi error aayi ho
  // isRunning — code abhi run ho raha hai — loading state
  // executionTime — kitna time laga

  // handleClearOutput — output clear karne ka function
  const handleClearOutput = () => {
    dispatch(clearOutput()); // Redux mein clear action dispatch kiya
  };

  return (
    <div className="output-panel">

      {/* stdin input area */}
      <div className="stdin-section">
        <div className="stdin-header">
          <span className="panel-title">⌨️ Input (stdin)</span>
          <span className="stdin-hint">
            Type inputs here — each <code>cin</code> / <code>input()</code> / <code>Scanner</code> reads the next value
          </span>
        </div>
        <textarea
          className="stdin-textarea"
          value={stdin}
          onChange={(e) => dispatch(setStdin(e.target.value))}
          placeholder={"Example for linear search:\n5\n10 20 30 40 50\n42\n\n(first cin reads n=5, then 5 elements, then key=42)"}
          rows={4}
          spellCheck={false}
        />
      </div>

      {/* output panel ki top bar */}
      <div className="output-toolbar">
        <span className="panel-title">🖥️ Output</span> {/* panel ka naam */}

        {/* execution time dikhao agar available hai */}
        {executionTime !== null && ( // null check — pehle run nahi hua to null hoga
          <span className="execution-time"> {/* time display */}
            ⏱️ {executionTime}ms {/* milliseconds mein time */}
          </span>
        )}

        {/* clear button */}
        <button onClick={handleClearOutput} className="clear-output-btn"> {/* clear button */}
          🗑️ Clear
        </button>
      </div>

      {/* output content area */}
      <div className="output-content"> {/* content area */}

        {/* code run ho raha hai — loading state */}
        {isRunning && (
          <div className="output-loading"> {/* loading indicator */}
            <div className="spinner"></div> {/* spinning animation — CSS se banenge */}
            <span>Running your code... ⏳</span> {/* loading text */}
          </div>
        )}

        {/* error aayi hai — red color mein dikhao */}
        {!isRunning && error && (
          <div className="output-error"> {/* error section */}
            <span className="error-label">❌ Error:</span> {/* error label */}
            <pre className="error-text">{error}</pre> {/* error message — pre se formatting preserve hoti hai */}
          </div>
        )}

        {/* output hai aur koi error nahi — green color mein dikhao */}
        {!isRunning && !error && output && (
          <div className="output-success"> {/* success section */}
            <span className="success-label">✅ Output:</span> {/* output label */}
            <pre className="output-text">{output}</pre> {/* output text — pre se newlines preserve hoti hain */}
          </div>
        )}

        {/* na output hai na error na loading — default message */}
        {!isRunning && !error && !output && (
          <div className="output-empty"> {/* empty state */}
            <p>🚀 Write some code and press "Run"!</p> {/* instruction */}
            <p className="output-hint">Output will appear here...</p> {/* hint */}
          </div>
        )}
      </div>
    </div>
  );
};

export default OutputPanel; // component export kiya
