
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  GraduationCap,
  CreditCard,
  Video,
  IndianRupee,
  ArrowUpRight,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  RefreshCw,
  Menu,
  X,
  ChevronRight,
  Activity,
  LockKeyhole,
} from "lucide-react";
import "../styles/admin-dashboard.css";

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const adminResponse = await fetch(
          "/api/admin/admin-check.php",
          {
            method: "GET",
            credentials: "include",
            cache: "no-store",
          }
        );

        const adminData = await adminResponse.json();

        if (!adminResponse.ok || !adminData.success) {
          throw new Error(
            adminData.message || "Admin verification failed."
          );
        }

        const verifiedUser = adminData.user;

        if (
          String(verifiedUser?.role || "").toLowerCase() !== "admin"
        ) {
          throw new Error("You are not authorized to access this page.");
        }

        if (!cancelled) {
          setAdmin(verifiedUser);
        }

        const response = await fetch(
          "/api/admin/dashboard-stats.php",
          {
            method: "GET",
            credentials: "include",
            cache: "no-store",
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load dashboard statistics."
          );
        }

        if (!cancelled) {
          setStats(data.stats || {});
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load Admin Dashboard.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, []);

  const statCards = [
    {
      title: "Total Students",
      value: stats?.total_students ?? 0,
      icon: Users,
      color: "purple",
      description: "Registered learners",
    },
    {
      title: "Total Courses",
      value: stats?.total_courses ?? 0,
      icon: BookOpen,
      color: "blue",
      description: "Available courses",
    },
    {
      title: "Enrollments",
      value: stats?.total_enrollments ?? 0,
      icon: GraduationCap,
      color: "green",
      description: "Course enrollments",
    },
    {
      title: "Paid Orders",
      value: stats?.paid_orders ?? 0,
      icon: CreditCard,
      color: "orange",
      description: "Successful payments",
    },
    {
      title: "Total Revenue",
      value: `₹${Number(
        stats?.total_revenue ?? 0
      ).toLocaleString("en-IN")}`,
      icon: IndianRupee,
      color: "pink",
      description: "Total collected revenue",
    },
  ];

  const managementItems = [
    {
      title: "Courses",
      description: "Create, edit and manage your courses.",
      icon: BookOpen,
      color: "purple",
      path: "/admin/courses",
      tag: "Content",
    },
    {
      title: "Lessons & Videos",
      description: "Manage lessons and secure video links.",
      icon: Video,
      color: "blue",
      path: "/admin/lessons",
      tag: "Content",
    },
    {
      title: "Students",
      description: "View and manage registered students.",
      icon: Users,
      color: "green",
      path: "/admin/students",
      tag: "Users",
    },
    {
      title: "Orders",
      description: "Track payments and transaction details.",
      icon: CreditCard,
      color: "orange",
      path: "/admin/orders",
      tag: "Finance",
    },
    {
      title: "Enrollments",
      description: "View students enrolled in your courses.",
      icon: GraduationCap,
      color: "pink",
      path: "/admin/enrollments",
      tag: "Learning",
    },
  ];

  if (loading) {
    return (
      <div className="admin-state-page">
        <div className="admin-loading-card">
          <div className="admin-spinner" />
          <h2>Preparing Dashboard</h2>
          <p>Verifying admin access and loading statistics...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-state-page">
        <div className="admin-access-card">
          <div className="admin-access-icon">
            <LockKeyhole size={32} />
          </div>

          <span className="admin-access-label">SECURITY CHECK</span>
          <h1>Dashboard Access</h1>
          <p>{error}</p>

          <div className="admin-access-actions">
            <button
              onClick={() => window.location.reload()}
              className="admin-retry-btn"
            >
              <RefreshCw size={17} />
              Try Again
            </button>

            <button
              onClick={() => navigate("/login")}
              className="admin-access-secondary"
            >
              Go to Login
            </button>

            <button
              onClick={() => navigate("/")}
              className="admin-access-secondary"
            >
              Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const firstName = admin?.name?.split(" ")[0] || "Admin";

  return (
    <div className="admin-dashboard">
      {sidebarOpen && (
        <button
          className="admin-mobile-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
        />
      )}

      <aside className={`admin-sidebar ${sidebarOpen ? "admin-sidebar-open" : ""}`}>
        <div className="admin-sidebar-brand">
          <div className="admin-brand-logo">
            <GraduationCap size={24} />
          </div>

          <div>
            <h2>NGAnimationCR</h2>
            <span>ACADEMY ADMIN</span>
          </div>

          <button
            className="admin-mobile-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="admin-sidebar-label">MAIN MENU</div>

        <nav className="admin-sidebar-nav">
          <Link
            to="/admin"
            className="admin-nav-link admin-nav-active"
            onClick={() => setSidebarOpen(false)}
          >
            <LayoutDashboard size={19} />
            <span>Dashboard</span>
          </Link>

          <div className="admin-sidebar-label admin-nav-section-label">
            MANAGEMENT
          </div>

          {managementItems.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.path}
                to={item.path}
                className="admin-nav-link"
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={19} />
                <span>{item.title}</span>
                <ChevronRight className="admin-nav-arrow" size={15} />
              </Link>
            );
          })}
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-sidebar-security">
            <ShieldCheck size={20} />
            <div>
              <strong>Secure Admin</strong>
              <span>Protected access</span>
            </div>
          </div>

          <div className="admin-sidebar-user">
            <div className="admin-sidebar-avatar">
              {(admin?.name || "A").charAt(0).toUpperCase()}
            </div>

            <div className="admin-sidebar-user-info">
              <strong>{admin?.name || "Administrator"}</strong>
              <span>Administrator</span>
            </div>

            <span className="admin-online-dot" />
          </div>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              className="admin-menu-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={22} />
            </button>

            <div>
              <span className="admin-breadcrumb">Workspace</span>
              <h2>Dashboard</h2>
            </div>
          </div>

          <div className="admin-topbar-right">
            <div className="admin-secure-badge">
              <span />
              Admin Session Active
            </div>

            <Link to="/courses" className="admin-view-site">
              <ExternalLink size={16} />
              <span>View Website</span>
            </Link>
          </div>
        </header>

        <div className="admin-content">
          <section className="admin-welcome">
            <div className="admin-welcome-content">
              <div className="admin-welcome-label">
                <Sparkles size={15} />
                YOUR ACADEMY AT A GLANCE
              </div>

              <h1>
                Welcome back, <span>{firstName}!</span>
              </h1>

              <p>
                Here's what's happening with your academy today.
                Manage your courses, students and payments from one place.
              </p>
            </div>

            <div className="admin-welcome-art">
              <div className="admin-art-circle admin-art-circle-one" />
              <div className="admin-art-circle admin-art-circle-two" />
              <div className="admin-art-icon">
                <GraduationCap size={49} />
              </div>
              <Sparkles className="admin-art-spark" size={20} />
            </div>
          </section>

          <section className="admin-overview-section">
            <div className="admin-section-heading">
              <div>
                <span>PERFORMANCE</span>
                <h2>Academy Overview</h2>
              </div>

              <div className="admin-live-indicator">
                <Activity size={15} />
                Live Statistics
              </div>
            </div>

            <div className="admin-stats-grid">
              {statCards.map((card) => {
                const Icon = card.icon;

                return (
                  <div
                    className="admin-stat-card"
                    key={card.title}
                  >
                    <div className="admin-stat-top">
                      <div className={`admin-stat-icon ${card.color}`}>
                        <Icon size={21} />
                      </div>

                      <ArrowUpRight size={18} className="admin-stat-arrow" />
                    </div>

                    <div className="admin-stat-value">
                      {card.value}
                    </div>

                    <h3>{card.title}</h3>
                    <p>{card.description}</p>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="admin-management-section">
            <div className="admin-section-heading">
              <div>
                <span>CONTROL CENTER</span>
                <h2>Manage Your Academy</h2>
              </div>

              <span className="admin-management-count">
                {managementItems.length} Modules
              </span>
            </div>

            <div className="admin-management-grid">
              {managementItems.map((item) => {
                const Icon = item.icon;

                return (
                  <Link
                    to={item.path}
                    className="admin-management-card"
                    key={item.path}
                  >
                    <div className="admin-management-top">
                      <div className={`admin-management-icon ${item.color}`}>
                        <Icon size={23} />
                      </div>

                      <span className="admin-management-tag">
                        {item.tag}
                      </span>
                    </div>

                    <h3>{item.title}</h3>
                    <p>{item.description}</p>

                    <div className="admin-management-link">
                      Open Module
                      <ArrowUpRight size={17} />
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          <footer className="admin-footer">
            <div>
              <strong>NGAnimationCR Academy</strong>
              <span>Admin Workspace</span>
            </div>

            <p>Learn. Create. Grow.</p>
          </footer>
        </div>
      </main>
    </div>
  );
}
