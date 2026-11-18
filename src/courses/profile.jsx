
import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  UserRound,
  Camera,
  Upload,
  Save,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  GraduationCap,
} from "lucide-react";
import "../styles/profile.css";

export default function Profile() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [name, setName] = useState("");
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const response = await fetch("/api/auth/profile.php", {
          credentials: "include",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          navigate("/login", { replace: true });
          return;
        }

        setUser(data.user);
        setName(data.user.name || "");
      } catch {
        setError("Unable to load profile. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [navigate]);

  useEffect(() => {
    if (!preview) return;

    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Only JPG, PNG and WEBP photos are allowed.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Photo must be under 5 MB.");
      e.target.value = "";
      return;
    }

    setError("");
    setMessage("");
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  };

  const handlePhotoUpload = async () => {
    if (!photo) return;

    try {
      setUploading(true);
      setMessage("");
      setError("");

      const formData = new FormData();
      formData.append("photo", photo);

      const response = await fetch("/api/auth/upload-photo.php", {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Photo upload failed.");
      }

      setUser((prev) => ({
        ...prev,
        profile_photo: data.profile_photo,
      }));

      setPhoto(null);
      setPreview("");
      setMessage("Profile photo updated successfully!");
    } catch (err) {
      setError(err.message || "Photo upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    try {
      setSaving(true);
      setMessage("");
      setError("");

      const response = await fetch("/api/auth/profile.php", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: name.trim() }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Profile update failed.");
      }

      setUser(data.user);
      setName(data.user.name || "");
      setMessage("Profile updated successfully!");
    } catch (err) {
      setError(err.message || "Profile update failed.");
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();

    setPasswordMessage("");
    setPasswordError("");

    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirm password do not match.");
      return;
    }

    try {
      setChangingPassword(true);

      const response = await fetch("/api/auth/change-password.php", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Password change failed.");
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      setPasswordMessage("Password changed successfully!");
    } catch (err) {
      setPasswordError(err.message || "Password change failed.");
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="profile-state-page">
        <div className="profile-loading-card">
          <LoaderCircle className="profile-loader" size={30} />
          <p>Loading your profile...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="profile-state-page">
        <div className="profile-error-card">
          <AlertCircle size={30} />
          <p>{error || "Unable to load your profile."}</p>
          <Link to="/login" className="profile-primary-btn">
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  const displayedPhoto = preview || user.profile_photo || "";

  const photoUrl = displayedPhoto
    ? displayedPhoto.startsWith("http")
      ? displayedPhoto
      : `https://aicloudetools.com${displayedPhoto}`
    : "";

  const initials = (user.name || "U").trim().charAt(0).toUpperCase();

  return (
    <div className="profile-page">
      <div className="profile-glow profile-glow-one" />
      <div className="profile-glow profile-glow-two" />

      <main className="profile-container">
        <header className="profile-topbar">
          <Link to="/my-learning" className="profile-back-link">
            <ArrowLeft size={17} />
            <span>Back to My Learning</span>
          </Link>

          <div className="profile-academy-brand">
            <span className="profile-brand-icon">
              <GraduationCap size={21} />
            </span>
            <span>NGAnimationCR <b>Academy</b></span>
          </div>
        </header>

        <section className="profile-heading">
          <div>
            <div className="profile-eyebrow">
              <Sparkles size={15} />
              ACCOUNT SETTINGS
            </div>
            <h1>My Profile<span>.</span></h1>
            <p>Manage your personal information and keep your account secure.</p>
          </div>

          <div className="profile-heading-icon">
            <UserRound size={34} />
          </div>
        </section>

        <div className="profile-layout">
          <aside className="profile-sidebar">
            <div className="profile-user-card">
              <div className="profile-avatar">
                {photoUrl ? (
                  <img src={photoUrl} alt="Profile" />
                ) : (
                  <span>{initials}</span>
                )}
                <div className="profile-avatar-status" />
              </div>

              <h2>{user.name}</h2>
              <p>{user.email}</p>

              <div className="profile-role-badge">
                <ShieldCheck size={14} />
                {(user.role || "student").toUpperCase()}
              </div>

              <div className="profile-sidebar-divider" />

              <div className="profile-account-info">
                <span>Account status</span>
                <strong>
                  <i /> Active account
                </strong>
              </div>
            </div>

            <div className="profile-security-note">
              <div className="profile-security-icon">
                <LockKeyhole size={19} />
              </div>
              <h3>Your account, protected.</h3>
              <p>
                Keep your password private and use a strong password to
                protect your learning account.
              </p>
            </div>
          </aside>

          <div className="profile-main">
            <section className="profile-panel">
              <div className="profile-panel-heading">
                <div className="profile-panel-icon">
                  <UserRound size={19} />
                </div>
                <div>
                  <h2>Personal Information</h2>
                  <p>Update your profile details and photo.</p>
                </div>
              </div>

              {message && (
                <div className="profile-alert profile-alert-success">
                  <CheckCircle2 size={18} />
                  {message}
                </div>
              )}

              {error && (
                <div className="profile-alert profile-alert-error">
                  <AlertCircle size={18} />
                  {error}
                </div>
              )}

              <div className="profile-photo-section">
                <div className="profile-photo-preview">
                  {photoUrl ? (
                    <img src={photoUrl} alt="Profile preview" />
                  ) : (
                    <span>{initials}</span>
                  )}
                </div>

                <div className="profile-photo-details">
                  <h3>Profile Picture</h3>
                  <p>Choose a clear photo to personalize your account.</p>

                  <div className="profile-photo-actions">
                    <label className="profile-upload-select">
                      <Camera size={16} />
                      Choose Photo
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handlePhotoSelect}
                      />
                    </label>

                    {photo && (
                      <button
                        type="button"
                        onClick={handlePhotoUpload}
                        disabled={uploading}
                        className="profile-upload-btn"
                      >
                        {uploading ? (
                          <LoaderCircle size={16} className="profile-btn-loader" />
                        ) : (
                          <Upload size={16} />
                        )}
                        {uploading ? "Uploading..." : "Upload Photo"}
                      </button>
                    )}
                  </div>

                  {photo && (
                    <p className="profile-selected-file">{photo.name}</p>
                  )}

                  <span className="profile-photo-hint">
                    JPG, PNG or WEBP · Maximum 5 MB
                  </span>
                </div>
              </div>

              <div className="profile-form-divider" />

              <form onSubmit={handleSubmit} className="profile-form">
                <div className="profile-field">
                  <label htmlFor="profile-name">Full Name</label>
                  <input
                    id="profile-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={100}
                    required
                    placeholder="Enter your full name"
                  />
                </div>

                <div className="profile-field">
                  <label htmlFor="profile-email">Email Address</label>
                  <div className="profile-input-icon">
                    <Mail size={17} />
                    <input
                      id="profile-email"
                      type="email"
                      value={user.email || ""}
                      disabled
                    />
                    <span className="profile-verified">Verified</span>
                  </div>
                  <small>Your registered email address cannot be edited here.</small>
                </div>

                <div className="profile-field">
                  <label htmlFor="profile-role">Account Type</label>
                  <input
                    id="profile-role"
                    type="text"
                    value={user.role || "student"}
                    disabled
                    className="profile-capitalize"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving || !name.trim()}
                  className="profile-save-btn"
                >
                  {saving ? (
                    <LoaderCircle size={18} className="profile-btn-loader" />
                  ) : (
                    <Save size={18} />
                  )}
                  {saving ? "Saving Changes..." : "Save Changes"}
                </button>
              </form>
            </section>

            <section className="profile-panel profile-password-panel">
              <div className="profile-panel-heading">
                <div className="profile-panel-icon profile-lock-icon">
                  <LockKeyhole size={19} />
                </div>
                <div>
                  <h2>Change Password</h2>
                  <p>Update your password to keep your account secure.</p>
                </div>
              </div>

              {passwordMessage && (
                <div className="profile-alert profile-alert-success">
                  <CheckCircle2 size={18} />
                  {passwordMessage}
                </div>
              )}

              {passwordError && (
                <div className="profile-alert profile-alert-error">
                  <AlertCircle size={18} />
                  {passwordError}
                </div>
              )}

              <form onSubmit={handlePasswordChange} className="profile-form">
                <div className="profile-field">
                  <label htmlFor="current-password">Current Password</label>
                  <input
                    id="current-password"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                    placeholder="Enter current password"
                  />
                </div>

                <div className="profile-field">
                  <label htmlFor="new-password">New Password</label>
                  <input
                    id="new-password"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    required
                    placeholder="Minimum 8 characters"
                  />
                  <small>Use at least 8 characters for better security.</small>
                </div>

                <div className="profile-field">
                  <label htmlFor="confirm-password">Confirm New Password</label>
                  <input
                    id="confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    required
                    placeholder="Re-enter your new password"
                  />
                </div>

                <button
                  type="submit"
                  disabled={
                    changingPassword ||
                    !currentPassword ||
                    !newPassword ||
                    !confirmPassword
                  }
                  className="profile-password-btn"
                >
                  {changingPassword ? (
                    <LoaderCircle size={18} className="profile-btn-loader" />
                  ) : (
                    <LockKeyhole size={17} />
                  )}
                  {changingPassword ? "Updating Password..." : "Update Password"}
                </button>
              </form>
            </section>
          </div>
        </div>

        <footer className="profile-footer">
          <span>© {new Date().getFullYear()} NGAnimationCR Academy</span>
          <span>Learn. Create. Grow.</span>
        </footer>
      </main>
    </div>
  );
}
