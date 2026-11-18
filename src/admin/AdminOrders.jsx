
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Package,
  CheckCircle2,
  Clock3,
  XCircle,
  IndianRupee,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
  ShoppingBag,
  CreditCard,
  UserRound,
  CalendarDays,
  Hash,
  BookOpen,
  ArrowUpRight,
  Filter,
} from "lucide-react";

import "../styles/admin-orders.css";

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

const statusConfig = {
  paid: {
    label: "Paid",
    className: "ao-status-paid",
    icon: CheckCircle2,
  },
  pending: {
    label: "Pending",
    className: "ao-status-pending",
    icon: Clock3,
  },
  failed: {
    label: "Failed",
    className: "ao-status-failed",
    icon: XCircle,
  },
};

function StatusBadge({ status }) {
  const config = statusConfig[status] || {
    label: status || "Unknown",
    className: "ao-status-default",
    icon: Clock3,
  };

  const Icon = config.icon;

  return (
    <span className={`ao-status ${config.className}`}>
      <Icon size={13} />
      {config.label}
    </span>
  );
}

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);

  const perPage = 10;

  const loadOrders = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/admin/orders.php", {
        credentials: "include",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load orders");
      }

      setOrders(data.orders || []);
      setSummary(data.summary || {});
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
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

  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesStatus =
        status === "all" || order.status === status;

      const searchable = [
        order.id,
        order.student_name,
        order.student_email,
        order.course_title,
        order.razorpay_order_id,
        order.razorpay_payment_id,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesStatus && searchable.includes(term);
    });
  }, [orders, search, status]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredOrders.length / perPage)
  );

  const currentPage = Math.min(page, totalPages);

  const visibleOrders = filteredOrders.slice(
    (currentPage - 1) * perPage,
    currentPage * perPage
  );

  useEffect(() => {
    setPage(1);
  }, [search, status]);

  const statCards = [
    {
      title: "Total Orders",
      value: summary.total_orders ?? orders.length,
      icon: Package,
      className: "ao-stat-purple",
      description: "All payment orders",
    },
    {
      title: "Paid Orders",
      value: summary.paid_orders ?? 0,
      icon: CheckCircle2,
      className: "ao-stat-green",
      description: "Successfully completed",
    },
    {
      title: "Pending Orders",
      value: summary.pending_orders ?? 0,
      icon: Clock3,
      className: "ao-stat-yellow",
      description: "Awaiting confirmation",
    },
    {
      title: "Failed Orders",
      value: summary.failed_orders ?? 0,
      icon: XCircle,
      className: "ao-stat-red",
      description: "Unsuccessful payments",
    },
    {
      title: "Total Revenue",
      value: money(summary.total_revenue_paise),
      icon: IndianRupee,
      className: "ao-stat-blue",
      description: "Revenue from paid orders",
    },
  ];

  return (
    <div className="ao-page">
      <div className="ao-container">

        {/* HEADER */}

        <header className="ao-header">
          <div>
            <div className="ao-eyebrow">
              <span className="ao-eyebrow-dot"></span>
              NGAnimationCR Academy
            </div>

            <h1>Orders Management</h1>

            <p>
              Manage transactions, monitor payments and track course orders.
            </p>
          </div>

          <div className="ao-header-actions">
            <button
              type="button"
              className="ao-refresh-btn"
              onClick={loadOrders}
              disabled={loading}
            >
              <RefreshCw
                size={16}
                className={loading ? "ao-spin" : ""}
              />
              Refresh
            </button>

            <Link to="/admin" className="ao-dashboard-btn">
              Dashboard
              <ArrowUpRight size={16} />
            </Link>
          </div>
        </header>

        {/* ERROR */}

        {error && (
          <div className="ao-error">
            <XCircle size={19} />
            <span>{error}</span>

            <button type="button" onClick={loadOrders}>
              Try Again
            </button>
          </div>
        )}

        {/* STATISTICS */}

        <section className="ao-stats-grid">
          {statCards.map((card) => {
            const Icon = card.icon;

            return (
              <div className="ao-stat-card" key={card.title}>
                <div className="ao-stat-top">
                  <div className={`ao-stat-icon ${card.className}`}>
                    <Icon size={21} />
                  </div>
                </div>

                <p className="ao-stat-title">{card.title}</p>

                <h2>{card.value}</h2>

                <span className="ao-stat-description">
                  {card.description}
                </span>
              </div>
            );
          })}
        </section>

        {/* ORDERS SECTION */}

        <section className="ao-orders-section">

          <div className="ao-section-heading">
            <div>
              <div className="ao-section-title">
                <ShoppingBag size={19} />
                <h2>All Orders</h2>
              </div>

              <p>
                View and manage all student transactions.
              </p>
            </div>

            <div className="ao-order-count">
              {filteredOrders.length} Orders
            </div>
          </div>

          {/* SEARCH AND FILTER */}

          <div className="ao-toolbar">
            <div className="ao-search-box">
              <Search size={19} />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order, student, email, course or payment ID..."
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

            <div className="ao-filter-box">
              <Filter size={17} />

              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                aria-label="Filter by order status"
              >
                <option value="all">All Status</option>
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
              </select>
            </div>
          </div>

          {/* TABLE */}

          <div className="ao-table-wrapper">
            {loading ? (
              <div className="ao-loading">
                <div className="ao-loader"></div>
                <p>Loading orders...</p>
              </div>
            ) : visibleOrders.length === 0 ? (
              <div className="ao-empty">
                <div className="ao-empty-icon">
                  <ShoppingBag size={30} />
                </div>

                <h3>No Orders Found</h3>

                <p>
                  {search || status !== "all"
                    ? "Try changing your search or filters."
                    : "Orders will appear here when students make purchases."}
                </p>

                {(search || status !== "all") && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setStatus("all");
                    }}
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            ) : (
              <table className="ao-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Student</th>
                    <th>Course</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {visibleOrders.map((order) => (
                    <tr key={order.id}>
                      <td>
                        <span className="ao-order-id">
                          #{order.id}
                        </span>
                      </td>

                      <td>
                        <div className="ao-student-cell">
                          <div className="ao-avatar">
                            {(order.student_name || "U")
                              .charAt(0)
                              .toUpperCase()}
                          </div>

                          <div className="ao-student-info">
                            <strong>
                              {order.student_name || "Unknown"}
                            </strong>

                            <span>
                              {order.student_email || "—"}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className="ao-course-cell">
                          <BookOpen size={16} />
                          <span>
                            {order.course_title || "Course unavailable"}
                          </span>
                        </div>
                      </td>

                      <td>
                        <strong className="ao-amount">
                          {money(order.amount_paise)}
                        </strong>
                      </td>

                      <td>
                        <StatusBadge status={order.status} />
                      </td>

                      <td>
                        <span className="ao-date">
                          {dateFormat(order.created_at)}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="ao-details-btn"
                          onClick={() => setSelected(order)}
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

          {!loading && filteredOrders.length > 0 && (
            <div className="ao-pagination">
              <p>
                Showing{" "}
                <strong>
                  {(currentPage - 1) * perPage + 1}
                </strong>
                {" "}to{" "}
                <strong>
                  {Math.min(
                    currentPage * perPage,
                    filteredOrders.length
                  )}
                </strong>
                {" "}of{" "}
                <strong>{filteredOrders.length}</strong> orders
              </p>

              <div className="ao-pagination-controls">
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

      {/* ORDER DETAILS MODAL */}

      {selected && (
        <div
          className="ao-modal-overlay"
          onClick={() => setSelected(null)}
        >
          <div
            className="ao-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ao-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ao-modal-header">
              <div>
                <span className="ao-modal-eyebrow">
                  TRANSACTION DETAILS
                </span>

                <h2 id="ao-modal-title">
                  Order #{selected.id}
                </h2>
              </div>

              <button
                type="button"
                className="ao-modal-close"
                onClick={() => setSelected(null)}
                aria-label="Close details"
              >
                <X size={20} />
              </button>
            </div>

            <div className="ao-modal-summary">
              <div>
                <span>Order Amount</span>
                <h3>{money(selected.amount_paise)}</h3>
              </div>

              <StatusBadge status={selected.status} />
            </div>

            <div className="ao-detail-grid">
              {[
                {
                  label: "Student Name",
                  value: selected.student_name,
                  icon: UserRound,
                },
                {
                  label: "Student Email",
                  value: selected.student_email,
                  icon: UserRound,
                },
                {
                  label: "Course",
                  value: selected.course_title,
                  icon: BookOpen,
                },
                {
                  label: "Account Status",
                  value: selected.account_status,
                  icon: CheckCircle2,
                },
                {
                  label: "Order Date",
                  value: dateFormat(selected.created_at),
                  icon: CalendarDays,
                },
                {
                  label: "Order ID",
                  value: selected.razorpay_order_id,
                  icon: Hash,
                },
                {
                  label: "Payment ID",
                  value: selected.razorpay_payment_id,
                  icon: CreditCard,
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div className="ao-detail-item" key={item.label}>
                    <div className="ao-detail-label">
                      <Icon size={15} />
                      {item.label}
                    </div>

                    <p>{item.value || "—"}</p>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              className="ao-modal-done"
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
