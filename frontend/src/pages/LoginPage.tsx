import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch } from "../store/hooks";
import { loginSuccess } from "../store/slices/authSlice";
import { authApi } from "../services/apiService";

type Mode = "login" | "register";

const LoginPage: React.FC = () => {
  const [mode, setMode]         = useState<Mode>("login");
  const [username, setUsername] = useState("");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);

  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const switchMode = (m: Mode) => { setMode(m); setError(""); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password.trim()) { setError("Email and password are required."); return; }
    if (mode === "register" && !username.trim()) { setError("Username is required."); return; }

    setLoading(true);
    try {
      const res = mode === "register"
        ? await authApi.register({ username: username.trim(), email: email.trim(), password })
        : await authApi.login({ email: email.trim(), password });

      const { token, userId, username: uname, email: uemail } = res.data.data;
      dispatch(loginSuccess({ user: { id: userId, username: uname, email: uemail }, token }));
      navigate("/dashboard");
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e.response?.data?.message ?? "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      {/* Left decorative panel */}
      <div className="auth-left">
        <div className="auth-left-logo">
          <div className="auth-left-mark">⌨</div>
          <span className="auth-left-name">LiveCode</span>
        </div>
        <h2 className="auth-left-heading">Code together,<br />in real time.</h2>
        <p className="auth-left-sub">
          A collaborative coding environment built for teams. Write, run, and share code with anyone, instantly.
        </p>
        <div className="auth-left-features">
          <div className="auth-feature">
            <div className="auth-feature-dot" />
            Real-time collaborative editing
          </div>
          <div className="auth-feature">
            <div className="auth-feature-dot" />
            Run code in 10+ languages
          </div>
          <div className="auth-feature">
            <div className="auth-feature-dot" />
            Instant room sharing via Room ID
          </div>
          <div className="auth-feature">
            <div className="auth-feature-dot" />
            Built-in team chat
          </div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="auth-right">
        <div className="auth-card">
          <div className="auth-card-logo">
            <div className="auth-card-mark">⌨</div>
            <span className="auth-card-name">LiveCode</span>
          </div>

          <h1 className="auth-heading">
            {mode === "login" ? "Welcome back" : "Create account"}
          </h1>
          <p className="auth-sub">
            {mode === "login" ? "Sign in to your workspace" : "Start coding collaboratively"}
          </p>

          <div className="auth-tabs">
            <button
              className={`auth-tab ${mode === "login" ? "active" : ""}`}
              onClick={() => switchMode("login")}
            >
              Sign in
            </button>
            <button
              className={`auth-tab ${mode === "register" ? "active" : ""}`}
              onClick={() => switchMode("register")}
            >
              Register
            </button>
          </div>

          {error && (
            <div className="error-banner">
              <span>⚠</span>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {mode === "register" && (
              <div className="form-field">
                <label className="form-label" htmlFor="username">Username</label>
                <input
                  id="username"
                  type="text"
                  className="form-input"
                  placeholder="e.g. jsmith"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={loading}
                  autoComplete="username"
                />
              </div>
            )}

            <div className="form-field">
              <label className="form-label" htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                className="form-input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                autoComplete="email"
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                className="form-input"
                placeholder="Min 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
              />
            </div>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading
                ? "Please wait..."
                : mode === "login" ? "Sign in →" : "Create account →"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
