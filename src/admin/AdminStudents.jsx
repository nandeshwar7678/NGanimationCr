
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  RefreshCw,
  Search,
  Users,
  UserCheck,
  UserX,
  Wallet,
  Eye,
  CheckCircle2,
  XCircle,
  Clock,
  BookOpen,
  CreditCard,
  CalendarDays,
  Mail,
  Hash,
  ChevronLeft,
  ChevronRight,
  X,
  ShieldCheck,
  GraduationCap,
  IndianRupee,
  AlertCircle,
} from "lucide-react";

import "../styles/admin-students.css";

const money = (paise) =>
  "₹" +
  (Number(paise || 0) / 100).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });

const dateFormat = (date) => {
  if (!date) return "—";
  return new Date(date.replace(" ", "T")).toLocaleString("en-IN");
};

export default function AdminStudents() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);

  const [selected, setSelected] = useState(null);
  const [details, setDetails] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const [updating, setUpdating] = useState(false);
  const [notice, setNotice] = useState("");

  const pageSize = 10;

  const fetchStudents = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/admin/students.php", {
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load students.");
      }

      setStudents(data.students || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      const query = search.toLowerCase().trim();

      const matchesSearch =
        !query ||
        `${student.id} ${student.name} ${student.email}`
          .toLowerCase()
          .includes(query);

      const matchesStatus =
        statusFilter === "all" ||
        student.account_status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [students, search, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredStudents.length / pageSize)
  );

  const currentStudents = filteredStudents.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  const activeCount = students.filter(
    (s) => s.account_status === "active"
  ).length;

  const inactiveCount = students.filter(
    (s) => s.account_status === "inactive"
  ).length;

  const totalRevenue = students.reduce(
    (sum, s) => sum + Number(s.total_paid_paise || 0),
    0
  );

  const openDetails = async (student) => {
    setSelected(student);
    setDetails(null);
    setDetailError("");

    try {
      setDetailLoading(true);

      const response = await fetch(
        `/api/admin/student-details.php?id=${student.id}`,
        { credentials: "include" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load details.");
      }

      setDetails(data);
    } catch (err) {
      setDetailError(err.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const changeStatus = async (student) => {
    const nextStatus =
      student.account_status === "active" ? "inactive" : "active";

    const confirmed = window.confirm(
      `Are you sure you want to ${
        nextStatus === "inactive" ? "deactivate" : "activate"
      } ${student.name}?`
    );

    if (!confirmed) return;

    try {
      setUpdating(true);
      setNotice("");

      const response = await fetch("/api/admin/student-status.php", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_id: student.id,
          account_status: nextStatus,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update status.");
      }

      setStudents((prev) =>
        prev.map((s) =>
          Number(s.id) === Number(student.id)
            ? { ...s, account_status: nextStatus }
            : s
        )
      );

      setSelected((prev) =>
        prev && Number(prev.id) === Number(student.id)
          ? { ...prev, account_status: nextStatus }
          : prev
      );

      setDetails((prev) =>
        prev
          ? {
              ...prev,
              student: {
                ...prev.student,
                account_status: nextStatus,
              },
            }
          : prev
      );

      setNotice(`${student.name} is now ${nextStatus}.`);
    } catch (err) {
      window.alert(err.message);
    } finally {
      setUpdating(false);
    }
  };

  const closeDetails = () => {
    setSelected(null);
    setDetails(null);
    setDetailError("");
  };

  const stats = [
    {
      title: "Total Students",
      value: students.length,
      icon: Users,
      color: "purple",
      description: "Registered accounts",
    },
    {
      title: "Active Students",
      value: activeCount,
      icon: UserCheck,
      color: "green",
      description: "Currently active",
    },
    {
      title: "Inactive Students",
      value: inactiveCount,
      icon: UserX,
      color: "red",
      description: "Deactivated accounts",
    },
    {
      title: "Total Paid Revenue",
      value: money(totalRevenue),
      icon: Wallet,
      color: "orange",
      description: "Collected payments",
    },
  ];

  return (
    <div className="admin-students-page">
      <div className="admin-students-container">

        {/* Header */}
        <header className="students-header">
          <div className="students-header-left">
            <Link to="/admin/dashboard" className="students-back-link">
              <ArrowLeft size={16} />
              Back to Dashboard
            </Link>

            <div className="students-heading-row">
              <div className="students-heading-icon">
                <GraduationCap size={26} />
              </div>

              <div>
                <h1>Student Management</h1>
                <p>Manage students, enrollments and payments.</p>
              </div>
            </div>
          </div>

          <button
            className="students-refresh-btn"
            onClick={fetchStudents}
            disabled={loading}
          >
            <RefreshCw size={17} className={loading ? "spin" : ""} />
            {loading ? "Loading..." : "Refresh Data"}
          </button>
        </header>

        {/* Notice */}
        {notice && (
          <div className="students-notice">
            <CheckCircle2 size={19} />
            {notice}
            <button onClick={() => setNotice("")}>
              <X size={17} />
            </button>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="students-error">
            <AlertCircle size={20} />
            <span>{error}</span>
            <button onClick={fetchStudents}>Retry</button>
          </div>
        )}

        {/* Statistics */}
        <section className="students-stats-grid">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div className="students-stat-card" key={stat.title}>
                <div className={`students-stat-icon ${stat.color}`}>
                  <Icon size={23} />
                </div>

                <div className="students-stat-content">
                  <span>{stat.title}</span>
                  <h2>{stat.value}</h2>
                  <p>{stat.description}</p>
                </div>
              </div>
            );
          })}
        </section>

        {/* Students Table */}
        <section className="students-main-card">
          <div className="students-card-header">
            <div>
              <h2>All Students</h2>
              <p>View and manage all registered students.</p>
            </div>

            <div className="students-total-badge">
              <Users size={15} />
              {filteredStudents.length} Students
            </div>
          </div>

          {/* Filters */}
          <div className="students-toolbar">
            <div className="students-search">
              <Search size={19} />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search name, email or student ID..."
              />
              {search && (
                <button onClick={() => setSearch("")}>
                  <X size={16} />
                </button>
              )}
            </div>

            <div className="students-filter">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All Students</option>
                <option value="active">Active Students</option>
                <option value="inactive">Inactive Students</option>
              </select>
            </div>
          </div>

          {/* Table */}
          {loading ? (
            <div className="students-empty-state">
              <RefreshCw size={30} className="spin" />
              <h3>Loading students...</h3>
              <p>Please wait while we fetch student records.</p>
            </div>
          ) : !error && currentStudents.length === 0 ? (
            <div className="students-empty-state">
              <Users size={36} />
              <h3>No students found</h3>
              <p>Try changing your search or filter.</p>
            </div>
          ) : !error ? (
            <div className="students-table-wrapper">
              <table className="students-table">
                <thead>
                  <tr>
                    <th>STUDENT</th>
                    <th>REGISTERED</th>
                    <th>COURSES</th>
                    <th>PAID ORDERS</th>
                    <th>TOTAL PAID</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {currentStudents.map((student) => (
                    <tr key={student.id}>
                      <td>
                        <div className="student-identity">
                          <div className="student-avatar">
                            {student.name?.charAt(0)?.toUpperCase() || "S"}
                          </div>

                          <div className="student-identity-info">
                            <strong>{student.name}</strong>
                            <span>{student.email}</span>
                            <small>Student ID: #{student.id}</small>
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className="student-date">
                          <CalendarDays size={15} />
                          {dateFormat(student.created_at)}
                        </div>
                      </td>

                      <td>
                        <span className="student-number">
                          <BookOpen size={15} />
                          {student.total_enrollments}
                        </span>
                      </td>

                      <td>
                        <span className="student-number">
                          <CreditCard size={15} />
                          {student.paid_orders}
                        </span>
                      </td>

                      <td>
                        <strong className="student-revenue">
                          {money(student.total_paid_paise)}
                        </strong>
                      </td>

                      <td>
                        <span
                          className={`student-status ${
                            student.account_status === "active"
                              ? "active"
                              : "inactive"
                          }`}
                        >
                          {student.account_status === "active" ? (
                            <CheckCircle2 size={14} />
                          ) : (
                            <XCircle size={14} />
                          )}
                          {student.account_status}
                        </span>
                      </td>

                      <td>
                        <div className="student-actions">
                          <button
                            className="student-view-btn"
                            onClick={() => openDetails(student)}
                            title="View student details"
                          >
                            <Eye size={16} />
                          </button>

                          <button
                            disabled={updating}
                            className={`student-toggle-btn ${
                              student.account_status === "active"
                                ? "deactivate"
                                : "activate"
                            }`}
                            onClick={() => changeStatus(student)}
                          >
                            {student.account_status === "active"
                              ? "Deactivate"
                              : "Activate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {/* Pagination */}
          {!loading && !error && (
            <div className="students-pagination">
              <p>
                Showing{" "}
                {filteredStudents.length === 0
                  ? 0
                  : (page - 1) * pageSize + 1}
                {" - "}
                {Math.min(page * pageSize, filteredStudents.length)}
                {" of "}
                {filteredStudents.length} students
              </p>

              <div className="students-pagination-controls">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft size={17} />
                  Previous
                </button>

                <span>
                  {page} <small>/</small> {totalPages}
                </span>

                <button
                  disabled={page >= totalPages}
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

      {/* Student Details Modal */}
      {selected && (
        <div className="student-modal-overlay" onClick={closeDetails}>
          <div
            className="student-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="student-modal-header">
              <div>
                <span className="student-modal-eyebrow">
                  STUDENT INFORMATION
                </span>
                <h2>Student Profile</h2>
                <p>Student ID: #{selected.id}</p>
              </div>

              <button
                className="student-modal-close"
                onClick={closeDetails}
              >
                <X size={21} />
              </button>
            </div>

            {detailLoading ? (
              <div className="students-empty-state">
                <RefreshCw size={30} className="spin" />
                <h3>Loading student details...</h3>
              </div>
            ) : detailError ? (
              <div className="students-error">
                <AlertCircle size={20} />
                {detailError}
              </div>
            ) : details ? (
              <>
                {/* Profile */}
                <div className="student-profile-banner">
                  {details.student.profile_photo ? (
                    <img
                      src={details.student.profile_photo}
                      alt={details.student.name}
                      className="student-profile-photo"
                    />
                  ) : (
                    <div className="student-profile-avatar">
                      {details.student.name?.charAt(0)?.toUpperCase()}
                    </div>
                  )}

                  <div className="student-profile-info">
                    <h3>{details.student.name}</h3>

                    <p>
                      <Mail size={15} />
                      {details.student.email}
                    </p>

                    <p>
                      <CalendarDays size={15} />
                      Registered: {dateFormat(details.student.created_at)}
                    </p>
                  </div>

                  <span
                    className={`student-status ${
                      details.student.account_status === "active"
                        ? "active"
                        : "inactive"
                    }`}
                  >
                    {details.student.account_status}
                  </span>
                </div>

                {/* Summary */}
                <div className="student-detail-stats">
                  <DetailStat
                    icon={<BookOpen size={19} />}
                    title="Enrollments"
                    value={details.total_enrollments}
                  />

                  <DetailStat
                    icon={<CreditCard size={19} />}
                    title="Paid Orders"
                    value={details.summary.paid_orders || 0}
                  />

                  <DetailStat
                    icon={<Clock size={19} />}
                    title="Pending Orders"
                    value={details.summary.pending_orders || 0}
                  />

                  <DetailStat
                    icon={<IndianRupee size={19} />}
                    title="Total Paid"
                    value={money(details.summary.total_paid_paise)}
                  />
                </div>

                {/* Courses */}
                <section className="student-detail-section">
                  <div className="student-section-title">
                    <BookOpen size={19} />
                    <h3>Enrolled Courses</h3>
                  </div>

                  {details.courses.length === 0 ? (
                    <p className="student-no-data">
                      No courses enrolled.
                    </p>
                  ) : (
                    <div className="student-course-list">
                      {details.courses.map((course, index) => (
                        <div
                          className="student-course-item"
                          key={`${course.id}-${index}`}
                        >
                          <div className="student-course-icon">
                            <GraduationCap size={21} />
                          </div>

                          <div>
                            <h4>{course.title}</h4>
                            <p>
                              Course ID: #{course.id}
                            </p>
                            <p>
                              Enrolled: {dateFormat(course.enrolled_at)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Orders */}
                <section className="student-detail-section">
                  <div className="student-section-title">
                    <CreditCard size={19} />
                    <h3>Order & Payment History</h3>
                  </div>

                  {details.orders.length === 0 ? (
                    <p className="student-no-data">
                      No orders found.
                    </p>
                  ) : (
                    <div className="student-orders-wrapper">
                      <table className="student-orders-table">
                        <thead>
                          <tr>
                            <th>ORDER ID</th>
                            <th>COURSE</th>
                            <th>AMOUNT</th>
                            <th>STATUS</th>
                            <th>DATE</th>
                          </tr>
                        </thead>

                        <tbody>
                          {details.orders.map((order) => (
                            <tr key={order.id}>
                              <td>#{order.id}</td>

                              <td>
                                {order.course_title || "Course unavailable"}
                              </td>

                              <td className="student-revenue">
                                {money(order.amount_paise)}
                              </td>

                              <td>
                                <span
                                  className={`student-order-status ${order.status}`}
                                >
                                  {order.status}
                                </span>
                              </td>

                              <td>{dateFormat(order.created_at)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                {/* Actions */}
                <div className="student-modal-actions">
                  <button
                    disabled={updating}
                    className={`student-modal-status-btn ${
                      details.student.account_status === "active"
                        ? "deactivate"
                        : "activate"
                    }`}
                    onClick={() => changeStatus(details.student)}
                  >
                    {updating
                      ? "Updating..."
                      : details.student.account_status === "active"
                      ? "Deactivate Student"
                      : "Activate Student"}
                  </button>

                  <button
                    className="student-modal-secondary-btn"
                    onClick={closeDetails}
                  >
                    Close
                  </button>
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

function DetailStat({ icon, title, value }) {
  return (
    <div className="student-detail-stat">
      <div className="student-detail-stat-icon">{icon}</div>
      <div>
        <span>{title}</span>
        <strong>{value}</strong>
      </div>
    </div>
  );
}
