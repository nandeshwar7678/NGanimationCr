import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import jsPDF from "jspdf";
import {
  GraduationCap,
  BookOpen,
  Award,
  Clock3,
  ArrowRight,
  PlayCircle,
  CheckCircle2,
  UserRound,
  LogOut,
  Sparkles,
  RefreshCw,
  LockKeyhole,
  TrendingUp,
} from "lucide-react";

import "../styles/my-learning.css";

export default function MyLearning() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [certificateLoading, setCertificateLoading] = useState("");
  const [logoutLoading, setLogoutLoading] = useState(false);

  useEffect(() => {
    const loadMyLearning = async () => {
      try {
        setLoading(true);
        setError("");

        const userResponse = await fetch("/api/auth/me.php", {
          credentials: "include",
          cache: "no-store",
        });

        const userData = await userResponse.json();

        if (!userResponse.ok || !userData.success) {
          navigate("/login", { replace: true });
          return;
        }

        setUser(userData.user);

        const courseResponse = await fetch(
          "/api/courses/my-courses.php",
          {
            credentials: "include",
            cache: "no-store",
          }
        );

        const courseData = await courseResponse.json();

        if (!courseResponse.ok || !courseData.success) {
          throw new Error(
            courseData.message || "Unable to load your courses."
          );
        }

        const enrolledCourses = Array.isArray(courseData.courses)
          ? courseData.courses
          : [];

        const coursesWithProgress = await Promise.all(
          enrolledCourses.map(async (course) => {
            try {
              const response = await fetch(
                `/api/courses/progress.php?slug=${encodeURIComponent(
                  course.slug
                )}`,
                {
                  credentials: "include",
                  cache: "no-store",
                }
              );

              const data = await response.json();

              if (!response.ok || !data.success) {
                return {
                  ...course,
                  completedCount: 0,
                  totalLessons: 0,
                  progress: 0,
                };
              }

              const completedIds = (data.completed_lessons || []).map(Number);

              const lessonsResponse = await fetch(
                `/api/courses/lessons.php?slug=${encodeURIComponent(
                  course.slug
                )}`,
                {
                  credentials: "include",
                  cache: "no-store",
                }
              );

              const lessonsData = await lessonsResponse.json();

              if (!lessonsResponse.ok || !lessonsData.success) {
                return {
                  ...course,
                  completedCount: 0,
                  totalLessons: 0,
                  progress: 0,
                };
              }

              const lessons = lessonsData.lessons || [];
              const totalLessons = lessons.length;

              const completedCount = lessons.filter((lesson) =>
                completedIds.includes(Number(lesson.id))
              ).length;

              const progress = totalLessons
                ? Math.round((completedCount / totalLessons) * 100)
                : 0;

              return {
                ...course,
                completedCount,
                totalLessons,
                progress,
              };
            } catch (err) {
              console.error("Progress loading failed:", err);

              return {
                ...course,
                completedCount: 0,
                totalLessons: 0,
                progress: 0,
              };
            }
          })
        );

        setCourses(coursesWithProgress);
      } catch (err) {
        setError(
          err.message || "Unable to connect to server. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    loadMyLearning();
  }, [navigate]);

  const completedCourses = courses.filter(
    (course) => course.totalLessons > 0 && course.progress === 100
  ).length;

  const averageProgress = courses.length
    ? Math.round(
        courses.reduce((total, course) => total + (course.progress || 0), 0) /
          courses.length
      )
    : 0;

  // Certificate PDF download
  const downloadCertificate = async (course) => {
    try {
      setCertificateLoading(course.slug);

      const response = await fetch(
        `/api/courses/certificate.php?slug=${encodeURIComponent(course.slug)}`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        alert(data.message || "Unable to generate certificate.");
        return;
      }

      const certificate = data.certificate;

      const pdf = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
      });

      // Background
      pdf.setFillColor(248, 245, 255);
      pdf.rect(0, 0, 297, 210, "F");

      // Outer border
      pdf.setDrawColor(110, 55, 180);
      pdf.setLineWidth(2);
      pdf.rect(8, 8, 281, 194);

      // Inner border
      pdf.setDrawColor(190, 155, 225);
      pdf.setLineWidth(0.7);
      pdf.rect(13, 13, 271, 184);

      // Academy name
      pdf.setTextColor(100, 45, 160);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(25);
      pdf.text("NGAnimationCR Academy", 148.5, 38, {
        align: "center",
      });

      // Certificate heading
      pdf.setTextColor(35, 35, 55);
      pdf.setFontSize(30);
      pdf.text("CERTIFICATE", 148.5, 68, {
        align: "center",
      });

      pdf.setFontSize(16);
      pdf.setTextColor(110, 90, 130);
      pdf.text("OF COMPLETION", 148.5, 79, {
        align: "center",
      });

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(14);
      pdf.setTextColor(70, 70, 85);
      pdf.text("This certificate is proudly presented to", 148.5, 101, {
        align: "center",
      });

      // Student name
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(26);
      pdf.setTextColor(90, 45, 150);
      pdf.text(certificate.student_name, 148.5, 119, {
        align: "center",
        maxWidth: 240,
      });

      // Course details
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(14);
      pdf.setTextColor(65, 65, 80);
      pdf.text("For successfully completing the course", 148.5, 136, {
        align: "center",
      });

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(19);
      pdf.setTextColor(45, 45, 65);
      pdf.text(certificate.course_name, 148.5, 150, {
        align: "center",
        maxWidth: 240,
      });

      // Certificate number and date
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10);
      pdf.setTextColor(85, 85, 100);

      pdf.text(
        `Certificate ID: ${certificate.certificate_number}`,
        20,
        183
      );

      const issuedDate = new Date(
        certificate.issued_at.replace(" ", "T")
      ).toLocaleDateString("en-IN");

      pdf.text(`Issue Date: ${issuedDate}`, 277, 183, {
        align: "right",
      });

      // Signature
      pdf.setDrawColor(100, 45, 160);
      pdf.line(115, 173, 182, 173);

      pdf.setFontSize(10);
      pdf.text("Authorized Signature", 148.5, 179, {
        align: "center",
      });

      pdf.save(`NGAnimationCR-Certificate-${course.slug}.pdf`);
    } catch (err) {
      console.error(err);
      alert("Certificate download failed. Please try again.");
    } finally {
      setCertificateLoading("");
    }
  };

  const handleLogout = async () => {
    try {
      setLogoutLoading(true);

      const response = await fetch("/api/auth/logout.php", {
        method: "POST",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(data.message || "Logout failed.");
        return;
      }

      navigate("/login", { replace: true });
    } catch {
      setError("Unable to logout. Please try again.");
    } finally {
      setLogoutLoading(false);
    }
  };

  // Loading screen
  if (loading) {
    return (
      <div className="learning-state-page">
        <div className="learning-loading-card">
          <div className="learning-loader">
            <span />
          </div>

          <h2>Preparing your classroom</h2>
          <p>Loading your courses and learning progress...</p>
        </div>
      </div>
    );
  }

  // Error screen
  if (error) {
    return (
      <div className="learning-state-page">
        <div className="learning-error-card">
          <div className="learning-error-icon">!</div>

          <h2>Something went wrong</h2>
          <p>{error}</p>

          <button
            onClick={() => window.location.reload()}
            className="learning-primary-btn"
          >
            <RefreshCw size={17} />
            Try Again
          </button>

          <Link to="/courses" className="learning-secondary-link">
            Browse Courses
          </Link>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <main className="learning-page">
      <div className="learning-background-glow learning-glow-left" />
      <div className="learning-background-glow learning-glow-right" />

      <div className="learning-container">
        {/* TOP HEADER */}

        <header className="learning-topbar">
          <Link to="/courses" className="learning-brand">
            <span className="learning-brand-icon">
              <GraduationCap size={25} />
            </span>

            <span>
              <strong>NGAnimationCR</strong>
              <small>ACADEMY</small>
            </span>
          </Link>

          <div className="learning-top-actions">
            <Link to="/courses" className="learning-top-link">
              Explore Courses
            </Link>

            <Link to="/profile" className="learning-profile-button">
              <UserRound size={17} />
              <span>My Profile</span>
            </Link>

            <button
              onClick={handleLogout}
              disabled={logoutLoading}
              className="learning-logout-button"
            >
              <LogOut size={17} />
              <span>{logoutLoading ? "Logging out..." : "Logout"}</span>
            </button>
          </div>
        </header>

        {/* WELCOME HERO */}

        <section className="learning-hero">
          <div className="learning-hero-content">
            <div className="learning-hero-label">
              <Sparkles size={15} />
              YOUR PERSONAL LEARNING SPACE
            </div>

            <h1>
              Welcome back,
              <span> {user.name?.split(" ")[0] || "Learner"}!</span>
            </h1>

            <p>
              Every lesson takes you one step closer to your goals. Keep
              learning, keep creating and make progress today.
            </p>

            <div className="learning-user-email">
              <UserRound size={15} />
              {user.email}
            </div>
          </div>

          <div className="learning-hero-art">
            <div className="learning-art-orbit learning-orbit-one" />
            <div className="learning-art-orbit learning-orbit-two" />

            <div className="learning-art-icon">
              <GraduationCap size={72} strokeWidth={1.4} />
            </div>

            <div className="learning-art-spark learning-spark-one">
              ✦
            </div>

            <div className="learning-art-spark learning-spark-two">
              ✧
            </div>

            <div className="learning-art-caption">
              <Sparkles size={14} />
              Learn something new
            </div>
          </div>
        </section>

        {/* STATISTICS */}

        <section className="learning-stats">
          <div className="learning-stat-card">
            <div className="learning-stat-icon purple">
              <BookOpen size={23} />
            </div>

            <div>
              <p>My Courses</p>
              <h2>{courses.length}</h2>
              <span>Purchased courses</span>
            </div>
          </div>

          <div className="learning-stat-card">
            <div className="learning-stat-icon green">
              <Award size={23} />
            </div>

            <div>
              <p>Completed Courses</p>
              <h2>{completedCourses}</h2>
              <span>Courses finished</span>
            </div>
          </div>

          <div className="learning-stat-card">
            <div className="learning-stat-icon blue">
              <TrendingUp size={23} />
            </div>

            <div>
              <p>Overall Progress</p>
              <h2>{averageProgress}%</h2>
              <span>Average course progress</span>
            </div>
          </div>
        </section>

        {/* COURSE SECTION */}

        <section className="learning-courses-section">
          <div className="learning-section-heading">
            <div>
              <span className="learning-section-eyebrow">
                YOUR CLASSROOM
              </span>

              <h2>My Learning</h2>

              <p>
                Pick up where you left off and continue your learning journey.
              </p>
            </div>

            <Link to="/courses" className="learning-explore-btn">
              Explore More Courses
              <ArrowRight size={17} />
            </Link>
          </div>

          {courses.length > 0 ? (
            <div className="learning-course-grid">
              {courses.map((course) => {
                const isCompleted =
                  course.totalLessons > 0 && course.progress === 100;

                const progress = Math.min(
                  100,
                  Math.max(0, Number(course.progress) || 0)
                );

                return (
                  <article
                    key={course.id}
                    className="learning-course-card"
                  >
                    {/* THUMBNAIL */}

                    <div className="learning-course-image">
                      {course.thumbnail_url ? (
                        <img
                          src={course.thumbnail_url}
                          alt={course.title}
                          loading="lazy"
                        />
                      ) : (
                        <div className="learning-course-placeholder">
                          <GraduationCap size={54} />
                          <span>NGAnimationCR Academy</span>
                        </div>
                      )}

                      <div className="learning-image-overlay" />

                      <span className="learning-purchased-badge">
                        <LockKeyhole size={12} />
                        Purchased
                      </span>

                      {isCompleted && (
                        <span className="learning-completed-badge">
                          <CheckCircle2 size={13} />
                          Completed
                        </span>
                      )}
                    </div>

                    {/* COURSE DETAILS */}

                    <div className="learning-course-content">
                      <div className="learning-course-meta">
                        <span
                          className={
                            isCompleted
                              ? "learning-status completed"
                              : "learning-status enrolled"
                          }
                        >
                          {isCompleted ? "Completed" : "In Progress"}
                        </span>

                        {course.level && (
                          <span className="learning-level">
                            {course.level}
                          </span>
                        )}
                      </div>

                      <h3>{course.title}</h3>

                      <p className="learning-course-description">
                        {course.description ||
                          "Start learning this course and build your skills."}
                      </p>

                      {/* PROGRESS */}

                      <div className="learning-progress-area">
                        <div className="learning-progress-heading">
                          <span>Course Progress</span>
                          <strong>{progress}%</strong>
                        </div>

                        <div className="learning-progress-track">
                          <div
                            className={`learning-progress-fill ${
                              isCompleted ? "is-complete" : ""
                            }`}
                            style={{ width: `${progress}%` }}
                          />
                        </div>

                        <div className="learning-progress-footer">
                          <span>
                            {course.completedCount} of {course.totalLessons}{" "}
                            lessons completed
                          </span>

                          {isCompleted && (
                            <span className="learning-finished-label">
                              <CheckCircle2 size={13} />
                              Finished
                            </span>
                          )}
                        </div>
                      </div>

                      {/* COURSE FOOTER */}

                      <div className="learning-course-footer">
                        <span>
                          <Clock3 size={15} />
                          {course.duration || "Self-paced"}
                        </span>

                        <span>
                          <BookOpen size={15} />
                          {course.totalLessons} Lessons
                        </span>
                      </div>

                      {/* ACTION */}

                      <Link
                        to={`/learn/${course.slug}`}
                        className="learning-continue-btn"
                      >
                        <PlayCircle size={18} />

                        {isCompleted
                          ? "Review Course"
                          : progress > 0
                            ? "Continue Learning"
                            : "Start Learning"}

                        <ArrowRight size={17} />
                      </Link>

                      {isCompleted && (
                        <button
                          onClick={() => downloadCertificate(course)}
                          disabled={certificateLoading === course.slug}
                          className="learning-certificate-btn"
                        >
                          <Award size={17} />

                          {certificateLoading === course.slug
                            ? "Generating Certificate..."
                            : "Download Certificate"}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="learning-empty-state">
              <div className="learning-empty-icon">
                <GraduationCap size={48} />
              </div>

              <span className="learning-section-eyebrow">
                YOUR JOURNEY STARTS HERE
              </span>

              <h3>No courses enrolled yet</h3>

              <p>
                You haven't purchased any courses yet. Explore our academy
                and choose a course to start learning.
              </p>

              <Link to="/courses" className="learning-primary-btn">
                Browse Courses
                <ArrowRight size={17} />
              </Link>
            </div>
          )}
        </section>

        {/* BOTTOM MOTIVATION */}

        <footer className="learning-footer">
          <div>
            <Sparkles size={16} />
            <span>Keep learning. Keep creating. Keep growing.</span>
          </div>

          <Link to="/courses">
            Discover your next skill
            <ArrowRight size={15} />
          </Link>
        </footer>
      </div>
    </main>
  );
}