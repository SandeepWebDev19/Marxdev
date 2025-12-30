import React, { useState } from "react";
import axios from "axios";
import "./Login.css";
import illustration from "../assets/login-illustration.png";
import { Link } from "react-router-dom";

const Login: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");


// Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    try {
      const res = await axios.post("http://localhost:5001/api/auth/login", {
        email,
        password,
      });

      if (res.data.success) {
        localStorage.setItem("auth-token", res.data.authtoken);
        alert("Logged in successfully!");
      } else {
        setError("Invalid credentials");
      }
    } catch (err: any) {
      setError(err.response?.data?.error || "Login failed");
    }
  };

  // Render the login form

  return (
    <div className="page">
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
             // placeholder="What's your email address?"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <div className="password-row">
              <label>Password</label>
              <button
                type="button"
                className="forgot-btn"
                onClick={() => alert("Forgot password coming soon")}
              >
                Forgot Password?
              </button>
            </div>

            <input
              type="password"
             // placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            {error && <p className="error">{error}</p>}

            <div className="form-actions">
              <button className="login-btn" type="submit">
                LOGIN →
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
