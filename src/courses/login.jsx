
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  UserRound,
  Sparkles,
  GraduationCap,
  ArrowLeft,
} from "lucide-react";

import "../styles/login.css";

export default function Login() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    identifier: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });

    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const identifier = form.identifier.trim();

    if (!identifier || !form.password) {
      setError("Please enter your email/mobile number and password.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/login.php", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          email: identifier,
          identifier: identifier,
          password: form.password,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(data.message || "Invalid email/mobile number or password.");
        return;
      }

      navigate("/my-learning");
    } catch (err) {
      setError("Unable to connect to server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-page">
      <div className="login-glow login-glow-one" />
      <div className="login-glow login-glow-two" />

      <div className="login-layout">

        {/* LEFT INFORMATION PANEL */}

        <section className="login-showcase">
          <Link to="/courses" className="login-back-link">
            <ArrowLeft size={17} />
            Back to courses
          </Link>

          <div className="login-showcase-content">
            <div className="login-brand-icon">
              <GraduationCap size={34} />
            </div>

            <span className="login-eyebrow">
              NGANIMATIONCR ACADEMY
            </span>

            <h1>
              Turn your
              <span> creativity </span>
              into skills.
            </h1>

            <p>
              Learn AI, animation and content creation with practical
              courses designed to help you create something extraordinary.
            </p>

            <div className="login-feature-list">
              <div>
                <span className="login-feature-check">✓</span>
                Learn at your own pace
              </div>

              <div>
                <span className="login-feature-check">✓</span>
                Access your enrolled courses
              </div>

              <div>
                <span className="login-feature-check">✓</span>
                Build real creative skills
              </div>
            </div>
          </div>

          <div className="login-showcase-footer">
            <Sparkles size={16} />
            <span>Your creative journey starts here.</span>
          </div>
        </section>

        {/* LOGIN FORM */}

        <section className="login-form-section">
          <div className="login-card">

            <div className="login-mobile-brand">
              <div className="login-brand-icon">
                <GraduationCap size={28} />
              </div>

              <span>NGAnimationCR Academy</span>
            </div>

            <div className="login-heading">
              <span className="login-welcome-label">
                WELCOME BACK
              </span>

              <h2>Sign in to your account</h2>

              <p>
                Enter your email or mobile number to continue learning.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="login-form">

              {/* EMAIL OR MOBILE NUMBER */}

              <div className="login-field">
                <label htmlFor="identifier">
                  Email address or mobile number
                </label>

                <div className="login-input-wrap">
                  <UserRound size={19} />

                  <input
                    id="identifier"
                    name="identifier"
                    type="text"
                    autoComplete="username"
                    inputMode="text"
                    value={form.identifier}
                    onChange={handleChange}
                    placeholder="Email or 10-digit mobile number"
                    required
                  />
                </div>
              </div>

              {/* PASSWORD */}

              <div className="login-field">
                <div className="login-label-row">
                  <label htmlFor="password">Password</label>

                  <Link to="/forgot-password">
                    Forgot password?
                  </Link>
                </div>

                <div className="login-input-wrap">
                  <LockKeyhole size={19} />

                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Enter your password"
                    required
                  />

                  <button
                    type="button"
                    className="login-password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              {/* ERROR MESSAGE */}

              {error && (
                <div className="login-error" role="alert">
                  {error}
                </div>
              )}

              {/* SUBMIT BUTTON */}

              <button
                type="submit"
                disabled={loading}
                className="login-submit-btn"
              >
                {loading ? (
                  <>
                    <span className="login-spinner" />
                    Signing you in...
                  </>
                ) : (
                  <>
                    Sign In
                    <span>→</span>
                  </>
                )}
              </button>

            </form>

            <div className="login-register-text">
              Don't have an account?
              <Link to="/register">Create an account</Link>
            </div>

            <div className="login-security-note">
              <LockKeyhole size={14} />
              <span>Your account is protected with secure login.</span>
            </div>

          </div>

          <p className="login-copyright">
            © {new Date().getFullYear()} NGAnimationCR Academy. All rights reserved.
          </p>
        </section>
      </div>
    </main>
  );
}
