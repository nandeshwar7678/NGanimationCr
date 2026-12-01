
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  UserRound,
  Mail,
  Phone,
  LockKeyhole,
  Eye,
  EyeOff,
  GraduationCap,
  Sparkles,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";

import "../styles/register.css";

export default function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]:
        name === "phone"
          ? value.replace(/\D/g, "").slice(0, 10)
          : value,
    }));

    setError("");
    setSuccess("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.password ||
      !form.confirmPassword
    ) {
      setError("Please fill in all fields.");
      return;
    }

    if (!/^[0-9]{10}$/.test(form.phone)) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    if (form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        "https://aicloudetools.com/api/auth/register.php",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            name: form.name.trim(),
            email: form.email.trim(),
            phone: form.phone,
            password: form.password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(data.message || "Registration failed. Please try again.");
        return;
      }

      setSuccess("Account created successfully! Redirecting to login...");

      setForm({
        name: "",
        email: "",
        phone: "",
        password: "",
        confirmPassword: "",
      });

      setTimeout(() => {
        navigate("/login");
      }, 1500);
    } catch (err) {
      setError("Unable to connect to server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="register-page">
      <div className="register-glow register-glow-one" />
      <div className="register-glow register-glow-two" />

      <div className="register-layout">

        {/* LEFT SHOWCASE */}

        <section className="register-showcase">
          <Link to="/courses" className="register-back-link">
            <ArrowLeft size={17} />
            Back to courses
          </Link>

          <div className="register-showcase-content">
            <div className="register-brand-icon">
              <GraduationCap size={35} />
            </div>

            <span className="register-eyebrow">
              NGANIMATIONCR ACADEMY
            </span>

            <h1>
              Start your
              <span> creative journey.</span>
            </h1>

            <p>
              Join our learning community and explore AI, animation and
              content creation through practical, skill-focused courses.
            </p>

            <div className="register-feature-list">
              <div>
                <span><CheckCircle2 size={17} /></span>
                Learn new creative skills
              </div>

              <div>
                <span><CheckCircle2 size={17} /></span>
                Access your courses anytime
              </div>

              <div>
                <span><CheckCircle2 size={17} /></span>
                Learn at your own pace
              </div>
            </div>
          </div>

          <div className="register-showcase-footer">
            <Sparkles size={16} />
            <span>Learn. Create. Grow.</span>
          </div>
        </section>

        {/* REGISTRATION FORM */}

        <section className="register-form-section">
          <div className="register-card">

            <div className="register-mobile-brand">
              <div className="register-brand-icon">
                <GraduationCap size={27} />
              </div>

              <span>NGAnimationCR Academy</span>
            </div>

            <div className="register-heading">
              <span className="register-welcome-label">
                JOIN OUR ACADEMY
              </span>

              <h2>Create your account</h2>

              <p>
                Fill in your details to get started.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="register-form">

              {/* FULL NAME */}

              <div className="register-field">
                <label htmlFor="name">Full name</label>

                <div className="register-input-wrap">
                  <UserRound size={19} />

                  <input
                    id="name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    required
                  />
                </div>
              </div>

              {/* EMAIL */}

              <div className="register-field">
                <label htmlFor="email">Email address</label>

                <div className="register-input-wrap">
                  <Mail size={19} />

                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    required
                  />
                </div>
              </div>

              {/* MOBILE NUMBER */}

              <div className="register-field">
                <label htmlFor="phone">Mobile number</label>

                <div className="register-input-wrap">
                  <Phone size={19} />

                  <span className="register-country-code">+91</span>

                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Enter 10-digit mobile number"
                    maxLength={10}
                    pattern="[0-9]{10}"
                    required
                  />
                </div>

                <span className="register-field-hint">
                  Enter your 10-digit mobile number.
                </span>
              </div>

              {/* PASSWORD */}

              <div className="register-field">
                <label htmlFor="password">Password</label>

                <div className="register-input-wrap">
                  <LockKeyhole size={19} />

                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Minimum 8 characters"
                    minLength={8}
                    required
                  />

                  <button
                    type="button"
                    className="register-password-toggle"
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

                <span className="register-field-hint">
                  Use at least 8 characters.
                </span>
              </div>

              {/* CONFIRM PASSWORD */}

              <div className="register-field">
                <label htmlFor="confirmPassword">
                  Confirm password
                </label>

                <div className="register-input-wrap">
                  <LockKeyhole size={19} />

                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    placeholder="Enter password again"
                    required
                  />

                  <button
                    type="button"
                    className="register-password-toggle"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              {/* ERROR MESSAGE */}

              {error && (
                <div className="register-error" role="alert">
                  {error}
                </div>
              )}

              {/* SUCCESS MESSAGE */}

              {success && (
                <div className="register-success" role="status">
                  <CheckCircle2 size={17} />
                  <span>{success}</span>
                </div>
              )}

              {/* SUBMIT */}

              <button
                type="submit"
                disabled={loading}
                className="register-submit-btn"
              >
                {loading ? (
                  <>
                    <span className="register-spinner" />
                    Creating account...
                  </>
                ) : (
                  <>
                    Create Account
                    <span>→</span>
                  </>
                )}
              </button>

            </form>

            <div className="register-login-text">
              Already have an account?
              <Link to="/login">Sign in</Link>
            </div>

            <div className="register-security-note">
              <LockKeyhole size={14} />
              <span>Your account details are securely submitted.</span>
            </div>

          </div>

          <p className="register-copyright">
            © {new Date().getFullYear()} NGAnimationCR Academy. All rights reserved.
          </p>
        </section>
      </div>
    </main>
  );
}
