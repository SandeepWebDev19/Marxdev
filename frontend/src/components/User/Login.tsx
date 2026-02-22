import React, { useState } from "react";
import axios from "axios";
import "./Login.css";
import illustration from "../../assets/login-illustration.png";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

const Login: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  // Get the page user was trying to access before being redirected to login
  const from = (location.state as any)?.from?.pathname || "/my-diagrams";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    try {
      setLoading(true);

      const res = await axios.post(`${API_BASE}/api/auth/login`, {
        email,
        password,
      });

      if (res.data.success) {
        // Use auth context to login and fetch user data
        await login(res.data.authtoken);
        setSuccess("Logged in successfully 🎉");
        setTimeout(() => navigate(from, { replace: true }), 300);
      } else {
        setError("Invalid credentials");
      }
    } catch (err: any) {
      setError(err.response?.data?.error || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="authPage">
      <div className="auth-card">
        {/* LEFT: login content */}
        <div className="left">
          <h2 className="brand">ArchiFlow</h2>

          <p className="welcome">Welcome back !!!</p>
          <h1 className="title">Log In</h1>

          <form className="form" onSubmit={handleSubmit}>
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <div className="password-row">
              <label>Password</label>
              <button
                type="button"
                className="forgot-btn"
                onClick={() => navigate("/forgot-password")}
              >
                Forgot Password?
              </button>
            </div>

            {/* PASSWORD INPUT + EYE TOGGLE */}
            <div className="password-input-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? "🙈" : "👁"}
              </button>
            </div>

            {error && <p className="error">{error}</p>}
            {success && <p className="success">{success}</p>}

            <div className="form-actions">
              <button className="login-btn" type="submit" disabled={loading}>
                {loading ? "LOGGING IN..." : "LOGIN →"}
              </button>

              <p className="signup-text">
                Don’t have an account yet?{" "}
                <Link to="/signup" className="link">
                  Sign up for free
                </Link>
              </p>
            </div>
          </form>
        </div>

        {/* RIGHT: illustration */}
        <div className="right">
          <div className="hero-wrap">
            <img
              src={illustration}
              alt="Girl working on laptop"
              className="hero"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
