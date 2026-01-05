import React, { useEffect, useState } from "react";
import axios from "axios";
import "./ForgotPassword.css";
import illustration from "../../assets/forgetpw_img.png";
import { Link, useNavigate } from "react-router-dom";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

// ForgotPassword component
const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [otpSent, setOtpSent] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  // make sure fields start empty whenever this page loads
  useEffect(() => {
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
  }, []);

  // STEP 1 – request OTP
  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!email) {
      setError("Please enter your email address.");
      return;
    }

    try {
      setLoading(true);

      const res = await axios.post(
        `${API_BASE}/api/auth/request-password-reset`,
        { email }
      );

      if (res.data.success) {
        setOtpSent(true);
        setOtp("");
        setNewPassword("");
        setConfirmPassword("");

        setSuccess("OTP sent to your email");
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(res.data.error || "Could not send OTP.");
      }
    } catch (err: any) {
      setError(err.response?.data?.error || "Could not send OTP.");
    } finally {
      setLoading(false);
    }
  };

  // STEP 2 – reset password using OTP
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!otp) {
      setError("Please enter the OTP you received.");
      return;
    }

    if (newPassword.length < 5) {
      setError("Password must be at least 5 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const res = await axios.put(
        `${API_BASE}/api/auth/reset-password`,
        {
          email,
          otp,
          newPassword,
        }
      );

      if (res.data.success) {
        setSuccess("Password updated successfully");

        setTimeout(() => {
          setSuccess("");
          navigate("/login");
        }, 2000);
      } else {
        setError(res.data.error || "Could not reset password.");
      }
    } catch (err: any) {
      setError(err.response?.data?.error || "Could not reset password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="authPage">
      <div className="auth-card">
        {/* LEFT: content */}
        <div className="left">
          <h2 className="brand">ArchiFlow</h2>

          <p className="welcome">Trouble logging in?</p>
          <h1 className="title">Forgot Password</h1>

          <form
            className="form"
            onSubmit={otpSent ? handleResetPassword : handleRequestOtp}
            autoComplete="off"   // stop browser from going wild
          >
            {/* Email always shown; you can keep it prefilled */}
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"    // correct hint
              disabled={otpSent}      // lock email after OTP sent
            />

            {/* Only show this section AFTER OTP is sent */}
            {otpSent && (
              <>
                <label>OTP code</label>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  required
                  inputMode="numeric"
                  autoComplete="one-time-code"   // tell browser it's an OTP
                />

                <label>New Password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  autoComplete="new-password"     // don't reuse old passwords
                />

                <label>Confirm New Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                />
              </>
            )}

            {error && <p className="error">{error}</p>}
            {success && <p className="success">{success}</p>}

            <div className="form-actions">
              <button className="login-btn" type="submit" disabled={loading}>
                {otpSent
                  ? loading
                    ? "UPDATING..."
                    : "RESET PASSWORD →"
                  : loading
                    ? "SENDING OTP..."
                    : "SEND OTP →"}
              </button>

              <p className="signup-text">
                Remember your password?{" "}
                <Link to="/login" className="link">
                  Back to login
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
              alt="Password reset illustration"
              className="hero"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
