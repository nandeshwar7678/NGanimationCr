
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  GraduationCap,
  Users,
  BookOpen,
  UserCheck,
  UserX,
  RefreshCw,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
  CalendarDays,
  CreditCard,
  Hash,
  Mail,
  IndianRupee,
  ShoppingBag,
  ShieldCheck,
  ArrowUpRight,
} from "lucide-react";

import "../styles/admin-enrollments.css";

const money = (paise) =>
  `₹${(Number(paise || 0) / 100).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

const dateFormat = (value) => {
  if (!value) return "—";

  const date = new Date(String(value).replace(" ", "T"));

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      });
};

const accountConfig = {
  active: {
    label: "Active",
    className: "ae-status-active",
    icon: UserCheck,
  },
  inactive: {
    label: "Inactive",
    className: "ae-status-inactive",
    icon: UserX,
  },
};

function AccountBadge({ status }) {
  const config = accountConfig[status] || {
    label: status || "Unknown",
    className: "ae-status-default",
    icon: ShieldCheck,
  };

  const Icon = config.icon;

  return (
    <span className={`ae-status ${config.className}`}>
      <Icon size={13} />
      {config.label}
    </span>
  );
}

function PaymentBadge({ status }) {
  const paid = status === "paid";

  return (
    <span className={`ae-payment ${paid ? "ae-payment-paid" : "ae-payment-other"}`}>
      <span className="ae-payment-dot"></span>
      {status || "Unknown"}
    </span>
  );
}

export default function AdminEnrollments() {
  const [enrollments, setEnrollments] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [accountFilter, setAccountFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);

  const perPage = 10;

  const loadEnrollments = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/admin/enrollments.php", {
        credentials: "include",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load enrollments");
      }

      setEnrollments(data.enrollments || []);
      setSummary(data.summary || {});
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEnrollments();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSelected(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const filteredEnrollments = useMemo(() => {
    const term = search.trim().toLowerCase();

    return enrollments.filter((item) => {
      const matchesAccount =
        accountFilter === "all" ||
        item.account_status === accountFilter;

      const searchable = [
        item.id,
        item.user_id,
        item.course_id,
        item.order_id,
        item.student_name,
        item.student_email,
        item.course_title,
        item.razorpay_order_id,
        item.razorpay_payment_id,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesAccount && searchable.includes(term);
    });
  }, [enrollments, search, accountFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredEnrollments.length / perPage)
  );

  const currentPage = Math.min(page, totalPages);

  const visibleEnrollments = filteredEnrollments.slice(
    (currentPage - 1) * perPage,
    currentPage * perPage
  );

  useEffect(() => {
    setPage(1);
  }, [search, accountFilter]);

  const activeAccountEnrollments = enrollments.filter(
    (item) => item.account_status === "active"
  ).length;

  const inactiveAccountEnrollments = enrollments.filter(
    (item) => item.account_status === "inactive"
  ).length;

  const cards = [
    {
      title: "Total Enrollments",
      value: summary.total_enrollments ?? enrollments.length,
      description: "All course enrollments",
      icon: GraduationCap,
      className: "ae-icon-purple",
    },
    {
      title: "Enrolled Students",
      value: summary.enrolled_students ?? 0,
      description: "Students with enrollments",
      icon: Users,
      className: "ae-icon-blue",
    },
    {
      title: "Enrolled Courses",
      value: summary.enrolled_courses ?? 0,
      description: "Courses with enrollments",
      icon: BookOpen,
      className: "ae-icon-pink",
    },
    {
      title: "Active Account Enrollments",
      value: activeAccountEnrollments,
      description: "Enrollment records with active accounts",
      icon: UserCheck,
      className: "ae-icon-green",
    },
    {
      title: "Inactive Account Enrollments",
      value: inactiveAccountEnrollments,
      description: "Enrollment records with inactive accounts",
      icon: UserX,
      className: "ae-icon-orange",
    },
  ];

  return (
    <div className="ae-page">
      <div className="ae-container">

        {/* HEADER */}

        <header className="ae-header">
          <div>
            <div className="ae-eyebrow">
              <span className="ae-eyebrow-dot"></span>
              NGAnimationCR Academy
            </div>

            <h1>Enrollments Management</h1>

            <p>
              Monitor student enrollments and manage course access information.
            </p>
          </div>

          <div className="ae-header-actions">
            <button
              type="button"
              className="ae-refresh-btn"
              onClick={loadEnrollments}
              disabled={loading}
            >
              <RefreshCw
                size={16}
                className={loading ? "ae-spin" : ""}
              />
              Refresh
            </button>

            <Link to="/admin" className="ae-dashboard-btn">
              Dashboard
              <ArrowUpRight size={16} />
            </Link>
          </div>
        </header>

        {/* ERROR */}

        {error && (
          <div className="ae-error">
            <X size={18} />
            <span>{error}</span>

            <button type="button" onClick={loadEnrollments}>
              Try Again
            </button>
          </div>
        )}

        {/* STATISTICS */}

        <section className="ae-stats-grid">
          {cards.map((card) => {
            const Icon = card.icon;

            return (
              <div className="ae-stat-card" key={card.title}>
                <div className={`ae-stat-icon ${card.className}`}>
                  <Icon size={21} />
                </div>

                <p className="ae-stat-title">{card.title}</p>

                <h2>{card.value}</h2>

                <span className="ae-stat-description">
                  {card.description}
                </span>
              </div>
            );
          })}
        </section>

        {/* MAIN SECTION */}

        <section className="ae-main-card">

          <div className="ae-section-heading">
            <div>
              <div className="ae-section-title">
                <GraduationCap size={21} />
                <h2>All Enrollments</h2>
              </div>

              <p>
                View student details, course access and payment information.
              </p>
            </div>

            <div className="ae-count">
              {filteredEnrollments.length} Records
            </div>
          </div>

          {/* SEARCH AND FILTER */}

          <div className="ae-toolbar">
            <div className="ae-search-box">
              <Search size={19} />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student, email, course or order ID..."
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  <X size={17} />
                </button>
              )}
            </div>

            <div className="ae-filter-box">
              <Filter size={17} />

              <select
                value={accountFilter}
                onChange={(e) => setAccountFilter(e.target.value)}
                aria-label="Filter student account"
              >
                <option value="all">All Accounts</option>
                <option value="active">Active Students</option>
                <option value="inactive">Inactive Students</option>
              </select>
            </div>
          </div>

          {/* TABLE */}

          <div className="ae-table-wrapper">
            {loading ? (
              <div className="ae-loading">
                <div className="ae-loader"></div>
                <p>Loading enrollments...</p>
              </div>
            ) : visibleEnrollments.length === 0 ? (
              <div className="ae-empty">
                <div className="ae-empty-icon">
                  <GraduationCap size={31} />
                </div>

                <h3>No Enrollments Found</h3>

                <p>
                  {search || accountFilter !== "all"
                    ? "Try changing your search or account filter."
                    : "Student enrollments will appear here."}
                </p>

                {(search || accountFilter !== "all") && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setAccountFilter("all");
                    }}
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            ) : (
              <table className="ae-table">
                <thead>
                  <tr>
                    <th>Enrollment</th>
                    <th>Student</th>
                    <th>Course</th>
                    <th>Order</th>
                    <th>Payment</th>
                    <th>Account</th>
                    <th>Enrolled On</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {visibleEnrollments.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <span className="ae-enrollment-id">
                          #{item.id}
                        </span>
                      </td>

                      <td>
                        <div className="ae-student-cell">
                          <div className="ae-avatar">
                            {(item.student_name || "U")
                              .charAt(0)
                              .toUpperCase()}
                          </div>

                          <div className="ae-student-info">
                            <strong>
                              {item.student_name || "Unknown"}
                            </strong>

                            <span>
                              {item.student_email || "—"}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className="ae-course-cell">
                          <BookOpen size={16} />
                          <span>
                            {item.course_title || "Course unavailable"}
                          </span>
                        </div>
                      </td>

                      <td>
                        <span className="ae-order-number">
                          #{item.order_id || "—"}
                        </span>
                      </td>

                      <td>
                        <div className="ae-payment-cell">
                          <strong>{money(item.amount_paise)}</strong>
                          <PaymentBadge status={item.order_status} />
                        </div>
                      </td>

                      <td>
                        <AccountBadge status={item.account_status} />
                      </td>

                      <td>
                        <span className="ae-date">
                          {dateFormat(item.enrolled_at)}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="ae-details-btn"
                          onClick={() => setSelected(item)}
                        >
                          <Eye size={15} />
                          Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* PAGINATION */}

          {!loading && filteredEnrollments.length > 0 && (
            <div className="ae-pagination">
              <p>
                Showing{" "}
                <strong>
                  {(currentPage - 1) * perPage + 1}
                </strong>
                {" "}to{" "}
                <strong>
                  {Math.min(
                    currentPage * perPage,
                    filteredEnrollments.length
                  )}
                </strong>
                {" "}of{" "}
                <strong>{filteredEnrollments.length}</strong> enrollments
              </p>

              <div className="ae-pagination-controls">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft size={17} />
                  Previous
                </button>

                <span>
                  {currentPage} / {totalPages}
                </span>

                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* ENROLLMENT DETAILS MODAL */}

      {selected && (
        <div
          className="ae-modal-overlay"
          onClick={() => setSelected(null)}
        >
          <div
            className="ae-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ae-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ae-modal-header">
              <div>
                <span className="ae-modal-eyebrow">
                  ENROLLMENT INFORMATION
                </span>

                <h2 id="ae-modal-title">
                  Enrollment #{selected.id}
                </h2>
              </div>

              <button
                type="button"
                className="ae-modal-close"
                onClick={() => setSelected(null)}
                aria-label="Close details"
              >
                <X size={20} />
              </button>
            </div>

            <div className="ae-modal-summary">
              <div>
                <span>Course Payment</span>
                <h3>{money(selected.amount_paise)}</h3>
              </div>

              <div className="ae-modal-badges">
                <PaymentBadge status={selected.order_status} />
                <AccountBadge status={selected.account_status} />
              </div>
            </div>

            <div className="ae-detail-section">
              <h3>
                <Users size={16} />
                Student Information
              </h3>

              <div className="ae-detail-grid">
                {[
                  ["Student Name", selected.student_name, UserCheck],
                  ["Student Email", selected.student_email, Mail],
                  ["Student Account", selected.account_status, ShieldCheck],
                  ["Student ID", selected.user_id, Hash],
                ].map(([label, value, Icon]) => (
                  <div className="ae-detail-item" key={label}>
                    <div className="ae-detail-label">
                      <Icon size={15} />
                      {label}
                    </div>
                    <p>{value || "—"}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="ae-detail-section">
              <h3>
                <BookOpen size={16} />
                Course Information
              </h3>

              <div className="ae-detail-grid">
                {[
                  ["Course Title", selected.course_title],
                  ["Course Slug", selected.course_slug],
                  ["Course ID", selected.course_id],
                  ["Enrollment ID", selected.id],
                  ["Enrolled On", dateFormat(selected.enrolled_at)],
                ].map(([label, value]) => (
                  <div className="ae-detail-item" key={label}>
                    <div className="ae-detail-label">
                      <BookOpen size={15} />
                      {label}
                    </div>
                    <p>{value || "—"}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="ae-detail-section">
              <h3>
                <CreditCard size={16} />
                Payment Information
              </h3>

              <div className="ae-detail-grid">
                {[
                  ["Order ID", selected.order_id, ShoppingBag],
                  ["Payment Status", selected.order_status, ShieldCheck],
                  ["Paid Amount", money(selected.amount_paise), IndianRupee],
                  ["Order Created", dateFormat(selected.order_created_at), CalendarDays],
                  ["Razorpay Order ID", selected.razorpay_order_id, Hash],
                  ["Razorpay Payment ID", selected.razorpay_payment_id, CreditCard],
                ].map(([label, value, Icon]) => (
                  <div className="ae-detail-item" key={label}>
                    <div className="ae-detail-label">
                      <Icon size={15} />
                      {label}
                    </div>
                    <p>{value || "—"}</p>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="ae-modal-done"
              onClick={() => setSelected(null)}
            >
              Close Details
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
