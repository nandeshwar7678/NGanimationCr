
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  X,
  IndianRupee,
  Clock3,
  Layers3,
  GraduationCap,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Tag,
  Percent,
  TrendingDown,
  Ticket,
  CalendarDays,
  Users,
} from "lucide-react";
import "../styles/admin-courses.css";

const API = "/api/admin/courses.php";
const COUPON_API = "/api/admin/coupons.php";

const emptyForm = {
  title: "",
  description: "",
  original_price: "",
  price: "",
  level: "Beginner",
  duration: "",
  thumbnail_url: "",
  published: 1,
};

const emptyCoupon = {
  code: "",
  discount_percent: "10",
  course_id: "",
  expires_at: "",
  max_uses: "",
  is_active: 1,
};

const money = (value) =>
  Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });

const calculateDiscount = (original, selling) => {
  const oldPrice = Number(original || 0);
  const newPrice = Number(selling || 0);

  if (oldPrice <= 0 || newPrice >= oldPrice) return 0;

  return ((oldPrice - newPrice) / oldPrice) * 100;
};

const formatDate = (value) => {
  if (!value) return "No expiry";

  const date = new Date(String(value).replace(" ", "T"));

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const toDateTimeLocal = (value) => {
  if (!value) return "";

  const date = new Date(String(value).replace(" ", "T"));

  if (Number.isNaN(date.getTime())) return "";

  const local = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  );

  return local.toISOString().slice(0, 16);
};

export default function AdminCourses() {
  const [courses, setCourses] = useState([]);
  const [coupons, setCoupons] = useState([]);

  const [form, setForm] = useState({ ...emptyForm });
  const [couponForm, setCouponForm] = useState({ ...emptyCoupon });

  const [editingId, setEditingId] = useState(null);
  const [editingCouponId, setEditingCouponId] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [showCouponForm, setShowCouponForm] = useState(false);

  const [loading, setLoading] = useState(true);
  const [couponLoading, setCouponLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [couponSaving, setCouponSaving] = useState(false);

  const [actionId, setActionId] = useState(null);
  const [couponActionId, setCouponActionId] = useState(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [couponSearch, setCouponSearch] = useState("");

  async function request(url, options = {}) {
    const res = await fetch(url, {
      credentials: "include",
      ...options,
    });

    const responseText = await res.text();
    let data;

    try {
      data = JSON.parse(responseText);
    } catch {
      throw new Error(
        "Server returned invalid response: " +
          responseText.slice(0, 150)
      );
    }

    if (!res.ok || data.success === false) {
      throw new Error(data.message || "Something went wrong");
    }

    return data;
  }

  async function loadCourses(showLoader = true) {
    try {
      if (showLoader) setLoading(true);

      const data = await request(API);
      setCourses(data.courses || []);
    } catch (err) {
      setError(err.message);
    } finally {
      if (showLoader) setLoading(false);
    }
  }

  async function loadCoupons(showLoader = true) {
    try {
      if (showLoader) setCouponLoading(true);

      const data = await request(COUPON_API);
      setCoupons(data.coupons || []);
    } catch (err) {
      setError(err.message);
    } finally {
      if (showLoader) setCouponLoading(false);
    }
  }

  useEffect(() => {
    loadCourses();
    loadCoupons();
  }, []);

  const publishedCount = courses.filter(
    (course) => Number(course.published) === 1
  ).length;

  const unpublishedCount = courses.length - publishedCount;

  const activeCoupons = coupons.filter(
    (coupon) => Number(coupon.is_active) === 1
  ).length;

  const filteredCourses = useMemo(() => {
    const query = search.trim().toLowerCase();

    return courses.filter((course) => {
      const matchesSearch =
        !query ||
        [
          course.title,
          course.description,
          course.slug,
          course.level,
        ]
          .filter(Boolean)
          .some((value) =>
            String(value).toLowerCase().includes(query)
          );

      const isPublished = Number(course.published) === 1;

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "published" && isPublished) ||
        (statusFilter === "unpublished" && !isPublished);

      return matchesSearch && matchesStatus;
    });
  }, [courses, search, statusFilter]);

  const filteredCoupons = useMemo(() => {
    const query = couponSearch.trim().toLowerCase();

    if (!query) return coupons;

    return coupons.filter((coupon) =>
      [
        coupon.code,
        coupon.discount_percent,
        coupon.course_title,
      ]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(query)
        )
    );
  }, [coupons, couponSearch]);

  const originalPrice = Number(form.original_price || 0);
  const sellingPrice = Number(form.price || 0);

  const liveDiscount = calculateDiscount(
    originalPrice,
    sellingPrice
  );

  const liveSaving = Math.max(
    0,
    originalPrice - sellingPrice
  );

  function openAddForm() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setShowForm(true);
    setError("");
    setMessage("");
  }

  function openEditForm(course) {
    setEditingId(course.id);

    setForm({
      title: course.title || "",
      description: course.description || "",
      original_price:
        course.original_price ??
        Number(
          course.original_price_paise ??
            course.price_paise ??
            0
        ) / 100,
      price:
        course.price ??
        Number(course.price_paise || 0) / 100,
      level: course.level || "Beginner",
      duration: course.duration || "",
      thumbnail_url: course.thumbnail_url || "",
      published: Number(course.published),
    });

    setShowForm(true);
    setError("");
    setMessage("");
  }

  function closeForm() {
    if (saving) return;

    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm });
  }

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (!form.title.trim()) {
      setError("Course title required hai.");
      return;
    }

    if (
      form.original_price === "" ||
      !Number.isFinite(Number(form.original_price)) ||
      Number(form.original_price) < 0
    ) {
      setError("Valid original price enter karo.");
      return;
    }

    if (
      form.price === "" ||
      !Number.isFinite(Number(form.price)) ||
      Number(form.price) < 0
    ) {
      setError("Valid selling price enter karo.");
      return;
    }

    if (Number(form.original_price) < Number(form.price)) {
      setError(
        "Original price selling price se kam nahi ho sakta."
      );
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const payload = {
        title: form.title.trim(),
        description: form.description,
        original_price: Number(form.original_price),
        price: Number(form.price),
        level: form.level,
        duration: form.duration,
        thumbnail_url: form.thumbnail_url,
        published: Number(form.published),
      };

      if (editingId) payload.id = editingId;

      await request(API, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const wasEditing = Boolean(editingId);

      setShowForm(false);
      setForm({ ...emptyForm });
      setEditingId(null);

      setMessage(
        wasEditing
          ? "Course and pricing updated successfully!"
          : "Course added successfully!"
      );

      await loadCourses(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(course) {
    const nextStatus =
      Number(course.published) === 1 ? 0 : 1;

    try {
      setActionId(course.id);
      setError("");
      setMessage("");

      await request(API, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: course.id,
          title: course.title,
          description: course.description || "",
          price_paise: Number(course.price_paise),
          original_price_paise: Number(
            course.original_price_paise ??
              course.price_paise
          ),
          level: course.level || "Beginner",
          duration: course.duration || "",
          thumbnail_url: course.thumbnail_url || "",
          published: nextStatus,
        }),
      });

      setMessage(
        nextStatus
          ? "Course published!"
          : "Course unpublished!"
      );

      await loadCourses(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setActionId(null);
    }
  }

  async function deleteCourse(course) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${course.title}"?`
    );

    if (!confirmed) return;

    try {
      setActionId(course.id);
      setError("");
      setMessage("");

      await request(API, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: course.id }),
      });

      setMessage(
        "Course deleted or unpublished successfully."
      );

      await loadCourses(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setActionId(null);
    }
  }

  function getPrices(course) {
    const selling =
      Number(course.price_paise || 0) / 100;

    const original =
      Number(
        course.original_price_paise ??
          course.price_paise ??
          0
      ) / 100;

    return {
      original,
      selling,
      discount: calculateDiscount(original, selling),
      saving: Math.max(0, original - selling),
    };
  }

  // COUPON MANAGEMENT

  function openAddCoupon() {
    setEditingCouponId(null);
    setCouponForm({ ...emptyCoupon });
    setShowCouponForm(true);
    setError("");
    setMessage("");
  }

  function openEditCoupon(coupon) {
    setEditingCouponId(coupon.id);

    setCouponForm({
      code: coupon.code || "",
      discount_percent: String(coupon.discount_percent || 10),
      course_id: coupon.course_id
        ? String(coupon.course_id)
        : "",
      expires_at: toDateTimeLocal(coupon.expires_at),
      max_uses:
        coupon.max_uses === null ||
        coupon.max_uses === undefined
          ? ""
          : String(coupon.max_uses),
      is_active: Number(coupon.is_active),
    });

    setShowCouponForm(true);
    setError("");
    setMessage("");
  }

  function closeCouponForm() {
    if (couponSaving) return;

    setShowCouponForm(false);
    setEditingCouponId(null);
    setCouponForm({ ...emptyCoupon });
  }

  function handleCouponChange(e) {
    const { name, value } = e.target;

    setCouponForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  async function handleCouponSubmit(e) {
    e.preventDefault();

    const code = couponForm.code.trim().toUpperCase();
    const discount = Number(couponForm.discount_percent);
    const maxUses =
      couponForm.max_uses === ""
        ? null
        : Number(couponForm.max_uses);

    if (!/^[A-Z0-9_-]{3,50}$/.test(code)) {
      setError(
        "Coupon code 3–50 characters ka hona chahiye. Letters, numbers, _ aur - use karo."
      );
      return;
    }

    if (
      !Number.isInteger(discount) ||
      discount < 1 ||
      discount > 100
    ) {
      setError("Discount 1 se 100 percent ke beech hona chahiye.");
      return;
    }

    if (
      maxUses !== null &&
      (!Number.isInteger(maxUses) || maxUses < 1)
    ) {
      setError("Maximum uses valid positive number hona chahiye.");
      return;
    }

    try {
      setCouponSaving(true);
      setError("");
      setMessage("");

      const payload = {
        code,
        discount_percent: discount,
        course_id: couponForm.course_id
          ? Number(couponForm.course_id)
          : null,
        expires_at: couponForm.expires_at || null,
        max_uses: maxUses,
        is_active: Number(couponForm.is_active),
      };

      if (editingCouponId) {
        payload.id = editingCouponId;
      }

      await request(COUPON_API, {
        method: editingCouponId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      setShowCouponForm(false);
      setEditingCouponId(null);
      setCouponForm({ ...emptyCoupon });

      setMessage(
        editingCouponId
          ? "Coupon updated successfully!"
          : "Coupon created successfully!"
      );

      await loadCoupons(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setCouponSaving(false);
    }
  }

  async function toggleCoupon(coupon) {
    const nextStatus =
      Number(coupon.is_active) === 1 ? 0 : 1;

    try {
      setCouponActionId(coupon.id);
      setError("");
      setMessage("");

      await request(COUPON_API, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: coupon.id,
          code: coupon.code,
          discount_percent: Number(coupon.discount_percent),
          course_id: coupon.course_id
            ? Number(coupon.course_id)
            : null,
          expires_at: coupon.expires_at || null,
          max_uses:
            coupon.max_uses === null ||
            coupon.max_uses === undefined
              ? null
              : Number(coupon.max_uses),
          is_active: nextStatus,
        }),
      });

      setMessage(
        nextStatus
          ? "Coupon activated successfully!"
          : "Coupon deactivated successfully!"
      );

      await loadCoupons(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setCouponActionId(null);
    }
  }

  async function deleteCoupon(coupon) {
    const confirmed = window.confirm(
      `Delete coupon "${coupon.code}"?`
    );

    if (!confirmed) return;

    try {
      setCouponActionId(coupon.id);
      setError("");
      setMessage("");

      await request(COUPON_API, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: coupon.id }),
      });

      setMessage("Coupon deleted successfully!");
      await loadCoupons(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setCouponActionId(null);
    }
  }

  function getCouponCourse(coupon) {
    if (!coupon.course_id) return "All Courses";

    const course = courses.find(
      (item) => Number(item.id) === Number(coupon.course_id)
    );

    return (
      coupon.course_title ||
      course?.title ||
      `Course #${coupon.course_id}`
    );
  }

  return (
    <div className="admin-courses-page">
      <style>{`
        .ac-price-box {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
        }

        .ac-price-current {
          font-size: 19px;
          font-weight: 800;
          color: #fff;
        }

        .ac-price-old {
          font-size: 13px;
          color: #9297aa;
          text-decoration: line-through;
        }

        .ac-discount-badge {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          background: rgba(22, 163, 74, .13);
          color: #22c55e;
          border: 1px solid rgba(22, 163, 74, .2);
          border-radius: 6px;
          padding: 4px 7px;
          font-size: 11px;
          font-weight: 800;
        }

        .ac-price-saving {
          width: 100%;
          color: #22c55e;
          font-size: 12px;
          margin-top: 2px;
        }

        .ac-pricing-preview {
          margin-top: 8px;
          border: 1px solid rgba(120, 101, 245, .25);
          background: rgba(120, 101, 245, .08);
          border-radius: 13px;
          padding: 15px;
        }

        .ac-pricing-preview-title {
          display: flex;
          align-items: center;
          gap: 7px;
          font-size: 13px;
          font-weight: 700;
          margin-bottom: 12px;
        }

        .ac-pricing-preview-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 10px;
        }

        .ac-pricing-preview-item span {
          display: block;
          font-size: 11px;
          color: #a2a6b8;
          margin-bottom: 5px;
        }

        .ac-pricing-preview-item strong {
          font-size: 16px;
          color: #fff;
        }

        .ac-pricing-preview-item strong.green {
          color: #22c55e;
        }

        .ac-price-note {
          font-size: 11px;
          color: #a2a6b8;
          margin-top: 10px;
          line-height: 1.5;
        }

        .ac-coupon-section {
          margin: 30px 0;
          padding: 24px;
          border: 1px solid rgba(255,255,255,.09);
          border-radius: 18px;
          background: rgba(255,255,255,.025);
        }

        .ac-coupon-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          flex-wrap: wrap;
          margin-bottom: 20px;
        }

        .ac-coupon-heading h2 {
          margin: 0 0 6px;
          font-size: 21px;
          color: #fff;
        }

        .ac-coupon-heading p {
          margin: 0;
          font-size: 13px;
          color: #9da3b8;
        }

        .ac-coupon-stats {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          margin-bottom: 18px;
        }

        .ac-coupon-stat {
          border: 1px solid rgba(255,255,255,.09);
          background: rgba(255,255,255,.035);
          padding: 10px 14px;
          border-radius: 10px;
          font-size: 12px;
          color: #aeb3c6;
        }

        .ac-coupon-stat strong {
          color: #fff;
          font-size: 17px;
          margin-right: 6px;
        }

        .ac-coupon-toolbar {
          display: flex;
          gap: 12px;
          margin-bottom: 18px;
        }

        .ac-coupon-search {
          flex: 1;
          display: flex;
          align-items: center;
          gap: 9px;
          min-width: 0;
          padding: 0 13px;
          border: 1px solid rgba(255,255,255,.1);
          border-radius: 10px;
          background: rgba(255,255,255,.035);
          color: #9da3b8;
        }

        .ac-coupon-search input {
          width: 100%;
          min-width: 0;
          padding: 12px 0;
          border: 0;
          outline: 0;
          color: #fff;
          background: transparent;
        }

        .ac-coupon-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }

        .ac-coupon-card {
          padding: 17px;
          border-radius: 13px;
          border: 1px solid rgba(255,255,255,.09);
          background: rgba(255,255,255,.035);
          min-width: 0;
        }

        .ac-coupon-card-top {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 10px;
        }

        .ac-coupon-code {
          font-size: 18px;
          font-weight: 850;
          letter-spacing: 1px;
          color: #fff;
          overflow-wrap: anywhere;
        }

        .ac-coupon-percent {
          margin-top: 5px;
          color: #a78bfa;
          font-size: 13px;
          font-weight: 700;
        }

        .ac-coupon-status {
          flex-shrink: 0;
          padding: 5px 8px;
          border-radius: 7px;
          font-size: 10px;
          font-weight: 800;
          text-transform: uppercase;
        }

        .ac-coupon-status.active {
          color: #22c55e;
          background: rgba(34,197,94,.12);
        }

        .ac-coupon-status.inactive {
          color: #f59e0b;
          background: rgba(245,158,11,.12);
        }

        .ac-coupon-details {
          display: grid;
          gap: 9px;
          margin-top: 16px;
          padding-top: 13px;
          border-top: 1px solid rgba(255,255,255,.08);
        }

        .ac-coupon-detail {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          color: #aeb3c6;
          font-size: 12px;
          line-height: 1.5;
        }

        .ac-coupon-detail svg {
          flex-shrink: 0;
          margin-top: 1px;
        }

        .ac-coupon-actions {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          margin-top: 16px;
        }

        .ac-coupon-actions button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 8px 10px;
          border-radius: 8px;
          border: 1px solid rgba(255,255,255,.1);
          background: rgba(255,255,255,.05);
          color: #e5e7eb;
          font-size: 11px;
          cursor: pointer;
        }

        .ac-coupon-actions button:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        .ac-coupon-actions .danger {
          color: #fb7185;
        }

        .ac-coupon-empty {
          text-align: center;
          padding: 35px 15px;
          color: #9da3b8;
          border: 1px dashed rgba(255,255,255,.13);
          border-radius: 12px;
        }

        .ac-coupon-empty svg {
          margin-bottom: 10px;
          color: #a78bfa;
        }

        .ac-coupon-empty h3 {
          color: #fff;
          margin: 0 0 7px;
        }

        .ac-coupon-empty p {
          font-size: 13px;
          margin: 0;
        }

        .ac-coupon-modal-note {
          padding: 11px 13px;
          margin: 0 0 15px;
          border: 1px solid rgba(120,101,245,.25);
          border-radius: 9px;
          background: rgba(120,101,245,.08);
          color: #b9b4ed;
          font-size: 12px;
          line-height: 1.5;
        }

        .ac-coupon-code-input {
          text-transform: uppercase;
          letter-spacing: 1px;
          font-weight: 800;
        }

        @media(max-width: 700px) {
          .ac-coupon-grid {
            grid-template-columns: 1fr;
          }

          .ac-coupon-section {
            padding: 16px;
          }
        }

        @media(max-width: 480px) {
          .ac-pricing-preview-grid {
            grid-template-columns: 1fr 1fr;
          }

          .ac-coupon-heading .ac-primary-btn {
            width: 100%;
          }
        }
      `}</style>

      <div className="admin-courses-shell">
        <header className="ac-topbar">
          <div className="ac-brand">
            <div className="ac-brand-icon">
              <GraduationCap size={23} />
            </div>

            <div>
              <span className="ac-brand-name">
                NGAnimationCR
              </span>
              <span className="ac-brand-subtitle">
                ACADEMY ADMIN
              </span>
            </div>
          </div>

          <Link to="/admin" className="ac-back-link">
            <ArrowLeft size={16} />
            Dashboard
          </Link>
        </header>

        <main>
          <section className="ac-heading">
            <div>
              <div className="ac-eyebrow">
                <Sparkles size={14} />
                COURSE CONTROL CENTER
              </div>

              <h1>Course Management</h1>

              <p>
                Manage your academy courses, pricing, coupons and
                publishing status.
              </p>
            </div>

            <button
              className="ac-primary-btn"
              onClick={openAddForm}
            >
              <Plus size={19} />
              Add New Course
            </button>
          </section>

          {error && (
            <div className="ac-alert ac-alert-error">
              <AlertCircle size={18} />
              <span>{error}</span>
              <button
                onClick={() => setError("")}
                aria-label="Dismiss"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {message && (
            <div className="ac-alert ac-alert-success">
              <CheckCircle2 size={18} />
              <span>{message}</span>
              <button
                onClick={() => setMessage("")}
                aria-label="Dismiss"
              >
                <X size={17} />
              </button>
            </div>
          )}

          <section className="ac-stats-grid">
            <div className="ac-stat-card">
              <div className="ac-stat-icon ac-icon-purple">
                <BookOpen size={21} />
              </div>
              <div>
                <span>Total Courses</span>
                <strong>{courses.length}</strong>
                <small>All academy courses</small>
              </div>
            </div>

            <div className="ac-stat-card">
              <div className="ac-stat-icon ac-icon-green">
                <Eye size={21} />
              </div>
              <div>
                <span>Published</span>
                <strong>{publishedCount}</strong>
                <small>Visible to students</small>
              </div>
            </div>

            <div className="ac-stat-card">
              <div className="ac-stat-icon ac-icon-orange">
                <EyeOff size={21} />
              </div>
              <div>
                <span>Unpublished</span>
                <strong>{unpublishedCount}</strong>
                <small>Hidden from students</small>
              </div>
            </div>
          </section>

          {/* COUPON MANAGEMENT */}

          <section className="ac-coupon-section">
            <div className="ac-coupon-heading">
              <div>
                <div className="ac-eyebrow">
                  <Ticket size={14} />
                  PROMOTION CONTROL CENTER
                </div>
                <h2>Coupon Management</h2>
                <p>
                  Create discount codes and control their usage.
                </p>
              </div>

              <button
                className="ac-primary-btn"
                onClick={openAddCoupon}
              >
                <Plus size={18} />
                Create Coupon
              </button>
            </div>

            <div className="ac-coupon-stats">
              <div className="ac-coupon-stat">
                <strong>{coupons.length}</strong>
                Total Coupons
              </div>

              <div className="ac-coupon-stat">
                <strong>{activeCoupons}</strong>
                Active Coupons
              </div>

              <div className="ac-coupon-stat">
                <strong>{coupons.length - activeCoupons}</strong>
                Inactive Coupons
              </div>
            </div>

            <div className="ac-coupon-toolbar">
              <div className="ac-coupon-search">
                <Search size={17} />
                <input
                  type="search"
                  placeholder="Search coupon code..."
                  value={couponSearch}
                  onChange={(e) =>
                    setCouponSearch(e.target.value)
                  }
                />
              </div>

              <button
                className="ac-refresh-btn"
                onClick={() => loadCoupons()}
                disabled={couponLoading}
              >
                <RefreshCw
                  size={16}
                  className={couponLoading ? "ac-spin" : ""}
                />
                Refresh
              </button>
            </div>

            {couponLoading ? (
              <div className="ac-state">
                <div className="ac-loader" />
                <p>Loading coupons...</p>
              </div>
            ) : filteredCoupons.length === 0 ? (
              <div className="ac-coupon-empty">
                <Ticket size={32} />
                <h3>
                  {coupons.length === 0
                    ? "No coupons created yet"
                    : "No matching coupons"}
                </h3>
                <p>
                  {coupons.length === 0
                    ? "Create your first coupon code for students."
                    : "Try searching with another coupon code."}
                </p>
              </div>
            ) : (
              <div className="ac-coupon-grid">
                {filteredCoupons.map((coupon) => {
                  const isActive =
                    Number(coupon.is_active) === 1;

                  const busy =
                    couponActionId === coupon.id;

                  const maxUses =
                    coupon.max_uses === null ||
                    coupon.max_uses === undefined
                      ? "Unlimited"
                      : coupon.max_uses;

                  return (
                    <article
                      className="ac-coupon-card"
                      key={coupon.id}
                    >
                      <div className="ac-coupon-card-top">
                        <div>
                          <div className="ac-coupon-code">
                            {coupon.code}
                          </div>
                          <div className="ac-coupon-percent">
                            <Percent
                              size={13}
                              style={{
                                display: "inline",
                                verticalAlign: "middle",
                              }}
                            />{" "}
                            {coupon.discount_percent}% discount
                          </div>
                        </div>

                        <span
                          className={`ac-coupon-status ${
                            isActive ? "active" : "inactive"
                          }`}
                        >
                          {isActive ? "Active" : "Inactive"}
                        </span>
                      </div>

                      <div className="ac-coupon-details">
                        <div className="ac-coupon-detail">
                          <BookOpen size={14} />
                          <span>
                            Applies to: {getCouponCourse(coupon)}
                          </span>
                        </div>

                        <div className="ac-coupon-detail">
                          <CalendarDays size={14} />
                          <span>
                            Expires: {formatDate(coupon.expires_at)}
                          </span>
                        </div>

                        <div className="ac-coupon-detail">
                          <Users size={14} />
                          <span>
                            Used: {Number(coupon.used_count || 0)} /{" "}
                            {maxUses}
                          </span>
                        </div>
                      </div>

                      <div className="ac-coupon-actions">
                        <button
                          onClick={() => openEditCoupon(coupon)}
                          disabled={busy}
                        >
                          <Pencil size={14} />
                          Edit
                        </button>

                        <button
                          onClick={() => toggleCoupon(coupon)}
                          disabled={busy}
                        >
                          {isActive ? (
                            <EyeOff size={14} />
                          ) : (
                            <Eye size={14} />
                          )}
                          {isActive ? "Deactivate" : "Activate"}
                        </button>

                        <button
                          className="danger"
                          onClick={() => deleteCoupon(coupon)}
                          disabled={busy}
                        >
                          {busy ? (
                            <RefreshCw
                              size={14}
                              className="ac-spin"
                            />
                          ) : (
                            <Trash2 size={14} />
                          )}
                          Delete
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* COURSE MANAGEMENT */}

          <section className="ac-course-section">
            <div className="ac-section-heading">
              <div>
                <h2>Your Courses</h2>
                <p>
                  Manage and organize your course catalogue.
                </p>
              </div>

              <button
                className="ac-refresh-btn"
                onClick={() => loadCourses()}
                disabled={loading}
                title="Refresh courses"
              >
                <RefreshCw
                  size={16}
                  className={loading ? "ac-spin" : ""}
                />
                Refresh
              </button>
            </div>

            <div className="ac-toolbar">
              <div className="ac-search">
                <Search size={18} />
                <input
                  type="search"
                  placeholder="Search by course name, slug or level..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

                {search && (
                  <button
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              <div className="ac-filter-tabs">
                {[
                  { value: "all", label: "All" },
                  { value: "published", label: "Published" },
                  { value: "unpublished", label: "Unpublished" },
                ].map((item) => (
                  <button
                    key={item.value}
                    className={
                      statusFilter === item.value ? "active" : ""
                    }
                    onClick={() => setStatusFilter(item.value)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="ac-state">
                <div className="ac-loader" />
                <p>Loading your courses...</p>
              </div>
            ) : filteredCourses.length === 0 ? (
              <div className="ac-state ac-empty-state">
                <div className="ac-empty-icon">
                  <BookOpen size={30} />
                </div>

                <h3>
                  {courses.length === 0
                    ? "No courses added yet"
                    : "No matching courses"}
                </h3>

                <p>
                  {courses.length === 0
                    ? "Add your first course to start building your academy."
                    : "Try another search term or change the status filter."}
                </p>

                {courses.length === 0 && (
                  <button
                    className="ac-primary-btn"
                    onClick={openAddForm}
                  >
                    <Plus size={18} />
                    Add Your First Course
                  </button>
                )}
              </div>
            ) : (
              <div className="ac-course-grid">
                {filteredCourses.map((course) => {
                  const isPublished =
                    Number(course.published) === 1;

                  const isBusy = actionId === course.id;
                  const prices = getPrices(course);

                  return (
                    <article
                      className="ac-course-card"
                      key={course.id}
                    >
                      <div className="ac-course-image">
                        {course.thumbnail_url ? (
                          <img
                            src={course.thumbnail_url}
                            alt={course.title}
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        ) : (
                          <div className="ac-image-placeholder">
                            <ImageIcon size={34} />
                            <span>Course Thumbnail</span>
                          </div>
                        )}

                        <span
                          className={`ac-status ${
                            isPublished
                              ? "published"
                              : "unpublished"
                          }`}
                        >
                          <span />
                          {isPublished
                            ? "Published"
                            : "Unpublished"}
                        </span>

                        <span className="ac-course-id">
                          ID #{course.id}
                        </span>
                      </div>

                      <div className="ac-course-content">
                        <div className="ac-course-meta">
                          <span>
                            <Layers3 size={14} />
                            {course.level || "Beginner"}
                          </span>

                          <span>
                            <Clock3 size={14} />
                            {course.duration || "Duration not set"}
                          </span>
                        </div>

                        <h3>{course.title}</h3>

                        <p className="ac-course-description">
                          {course.description ||
                            "No course description added yet."}
                        </p>

                        <div className="ac-course-slug">
                          <span>SLUG</span>
                          <span>
                            {course.slug || "Not available"}
                          </span>
                        </div>

                        <div className="ac-course-bottom">
                          <div className="ac-price-box">
                            <div className="ac-price-current">
                              ₹{money(prices.selling)}
                            </div>

                            {prices.discount > 0 && (
                              <>
                                <div className="ac-price-old">
                                  ₹{money(prices.original)}
                                </div>

                                <span className="ac-discount-badge">
                                  <Percent size={11} />
                                  {prices.discount.toFixed(0)}% OFF
                                </span>

                                <div className="ac-price-saving">
                                  Save ₹{money(prices.saving)}
                                </div>
                              </>
                            )}

                            {prices.discount === 0 && (
                              <div className="ac-price-saving">
                                No discount set
                              </div>
                            )}
                          </div>

                          <div className="ac-course-actions">
                            <button
                              className="ac-action-edit"
                              onClick={() => openEditForm(course)}
                              title="Edit course"
                              disabled={isBusy}
                            >
                              <Pencil size={16} />
                              Edit
                            </button>

                            <button
                              className={
                                isPublished
                                  ? "ac-action-toggle"
                                  : "ac-action-publish"
                              }
                              onClick={() => togglePublish(course)}
                              title={
                                isPublished
                                  ? "Unpublish course"
                                  : "Publish course"
                              }
                              disabled={isBusy}
                            >
                              {isPublished ? (
                                <EyeOff size={16} />
                              ) : (
                                <Eye size={16} />
                              )}
                              {isPublished ? "Hide" : "Publish"}
                            </button>

                            <button
                              className="ac-action-delete"
                              onClick={() => deleteCourse(course)}
                              title="Delete course"
                              disabled={isBusy}
                            >
                              {isBusy ? (
                                <RefreshCw
                                  size={16}
                                  className="ac-spin"
                                />
                              ) : (
                                <Trash2 size={16} />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {!loading && filteredCourses.length > 0 && (
              <div className="ac-results-count">
                Showing <strong>{filteredCourses.length}</strong>{" "}
                of <strong>{courses.length}</strong> courses
              </div>
            )}
          </section>
        </main>

        <footer className="ac-footer">
          <span>NGAnimationCR Academy</span>
          <span>Course Management Panel</span>
        </footer>
      </div>

      {/* ADD / EDIT COURSE MODAL */}

      {showForm && (
        <div
          className="ac-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeForm();
          }}
        >
          <div className="ac-modal">
            <div className="ac-modal-header">
              <div>
                <span className="ac-eyebrow">
                  <Sparkles size={13} />
                  COURSE DETAILS
                </span>

                <h2>
                  {editingId ? "Edit Course" : "Create New Course"}
                </h2>

                <p>
                  {editingId
                    ? "Update the information and pricing for this course."
                    : "Add a new learning experience to your academy."}
                </p>
              </div>

              <button
                className="ac-modal-close"
                onClick={closeForm}
                type="button"
                disabled={saving}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="ac-form">
              <div className="ac-form-field">
                <label>
                  Course Title <span>*</span>
                </label>
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  required
                  placeholder="Enter course title"
                />
              </div>

              <div className="ac-form-field">
                <label>Course Description</label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows="4"
                  placeholder="Write a short description about your course..."
                />
              </div>

              <div className="ac-pricing-preview">
                <div className="ac-pricing-preview-title">
                  <Tag size={17} />
                  Course Pricing & Discount
                </div>

                <div className="ac-form-row">
                  <div className="ac-form-field">
                    <label>
                      Original Price (₹) <span>*</span>
                    </label>
                    <div className="ac-input-with-icon">
                      <IndianRupee size={17} />
                      <input
                        name="original_price"
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.original_price}
                        onChange={handleChange}
                        required
                        placeholder="1499"
                      />
                    </div>
                  </div>

                  <div className="ac-form-field">
                    <label>
                      Selling Price (₹) <span>*</span>
                    </label>
                    <div className="ac-input-with-icon">
                      <IndianRupee size={17} />
                      <input
                        name="price"
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.price}
                        onChange={handleChange}
                        required
                        placeholder="999"
                      />
                    </div>
                  </div>
                </div>

                <div className="ac-pricing-preview-grid">
                  <div className="ac-pricing-preview-item">
                    <span>Original price</span>
                    <strong>₹{money(originalPrice)}</strong>
                  </div>

                  <div className="ac-pricing-preview-item">
                    <span>Customer pays</span>
                    <strong>₹{money(sellingPrice)}</strong>
                  </div>

                  <div className="ac-pricing-preview-item">
                    <span>Discount</span>
                    <strong className="green">
                      {liveDiscount.toFixed(2)}%
                    </strong>
                  </div>

                  <div className="ac-pricing-preview-item">
                    <span>Customer saves</span>
                    <strong className="green">
                      ₹{money(liveSaving)}
                    </strong>
                  </div>
                </div>

                <p className="ac-price-note">
                  <TrendingDown
                    size={13}
                    style={{
                      display: "inline",
                      verticalAlign: "middle",
                    }}
                  />{" "}
                  Students will see the original price crossed
                  out and the selling price as the payable price.
                </p>
              </div>

              <div className="ac-form-row">
                <div className="ac-form-field">
                  <label>Difficulty Level</label>
                  <select
                    name="level"
                    value={form.level}
                    onChange={handleChange}
                  >
                    <option>Beginner</option>
                    <option>Intermediate</option>
                    <option>Advanced</option>
                  </select>
                </div>

                <div className="ac-form-field">
                  <label>Course Duration</label>
                  <input
                    name="duration"
                    value={form.duration}
                    onChange={handleChange}
                    placeholder="Example: 5 hours"
                  />
                </div>
              </div>

              <div className="ac-form-field">
                <label>Thumbnail Image URL</label>
                <input
                  name="thumbnail_url"
                  type="url"
                  value={form.thumbnail_url}
                  onChange={handleChange}
                  placeholder="https://example.com/image.jpg"
                />

                {form.thumbnail_url && (
                  <div className="ac-thumbnail-preview">
                    <img
                      src={form.thumbnail_url}
                      alt="Thumbnail preview"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                      onLoad={(e) => {
                        e.currentTarget.style.display = "block";
                      }}
                    />
                    <span>Thumbnail preview</span>
                  </div>
                )}
              </div>

              <div className="ac-form-field">
                <label>Course Visibility</label>
                <select
                  name="published"
                  value={form.published}
                  onChange={handleChange}
                >
                  <option value={1}>
                    Published — visible to students
                  </option>
                  <option value={0}>
                    Unpublished — hidden from students
                  </option>
                </select>
              </div>

              <div className="ac-form-footer">
                <button
                  type="button"
                  className="ac-cancel-btn"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="ac-primary-btn"
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <RefreshCw size={17} className="ac-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      {editingId ? (
                        <CheckCircle2 size={17} />
                      ) : (
                        <Plus size={18} />
                      )}
                      {editingId ? "Update Course" : "Save Course"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE / EDIT COUPON MODAL */}

      {showCouponForm && (
        <div
          className="ac-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeCouponForm();
          }}
        >
          <div className="ac-modal">
            <div className="ac-modal-header">
              <div>
                <span className="ac-eyebrow">
                  <Ticket size={13} />
                  COUPON SETTINGS
                </span>

                <h2>
                  {editingCouponId
                    ? "Edit Coupon"
                    : "Create New Coupon"}
                </h2>

                <p>
                  Set discount, course eligibility and usage limits.
                </p>
              </div>

              <button
                className="ac-modal-close"
                onClick={closeCouponForm}
                type="button"
                disabled={couponSaving}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleCouponSubmit}
              className="ac-form"
            >
              <p className="ac-coupon-modal-note">
                Coupon discount will be calculated on the course's
                current selling price. The original crossed-out
                price will not be used for coupon calculation.
              </p>

              <div className="ac-form-field">
                <label>
                  Coupon Code <span>*</span>
                </label>
                <input
                  className="ac-coupon-code-input"
                  name="code"
                  value={couponForm.code}
                  onChange={handleCouponChange}
                  required
                  minLength={3}
                  maxLength={50}
                  placeholder="Example: WELCOME20"
                  autoCapitalize="characters"
                />
                <small>
                  3–50 characters. Letters, numbers, underscore
                  and hyphen allowed.
                </small>
              </div>

              <div className="ac-form-row">
                <div className="ac-form-field">
                  <label>
                    Discount Percentage <span>*</span>
                  </label>
                  <div className="ac-input-with-icon">
                    <Percent size={17} />
                    <input
                      name="discount_percent"
                      type="number"
                      min="1"
                      max="100"
                      step="1"
                      value={couponForm.discount_percent}
                      onChange={handleCouponChange}
                      required
                    />
                  </div>
                </div>

                <div className="ac-form-field">
                  <label>Maximum Uses</label>
                  <input
                    name="max_uses"
                    type="number"
                    min="1"
                    step="1"
                    value={couponForm.max_uses}
                    onChange={handleCouponChange}
                    placeholder="Unlimited"
                  />
                  <small>Blank means unlimited usage.</small>
                </div>
              </div>

              <div className="ac-form-field">
                <label>Applicable Course</label>
                <select
                  name="course_id"
                  value={couponForm.course_id}
                  onChange={handleCouponChange}
                >
                  <option value="">
                    All Courses
                  </option>

                  {courses.map((course) => (
                    <option
                      key={course.id}
                      value={course.id}
                    >
                      {course.title}
                    </option>
                  ))}
                </select>
                <small>
                  Select All Courses to make this coupon available
                  across the academy.
                </small>
              </div>

              <div className="ac-form-field">
                <label>Expiry Date & Time</label>
                <input
                  type="datetime-local"
                  name="expires_at"
                  value={couponForm.expires_at}
                  onChange={handleCouponChange}
                />
                <small>
                  Leave blank if the coupon should not expire.
                </small>
              </div>

              <div className="ac-form-field">
                <label>Coupon Status</label>
                <select
                  name="is_active"
                  value={couponForm.is_active}
                  onChange={handleCouponChange}
                >
                  <option value={1}>Active — available to students</option>
                  <option value={0}>Inactive — disabled</option>
                </select>
              </div>

              <div className="ac-form-footer">
                <button
                  type="button"
                  className="ac-cancel-btn"
                  onClick={closeCouponForm}
                  disabled={couponSaving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="ac-primary-btn"
                  disabled={couponSaving}
                >
                  {couponSaving ? (
                    <>
                      <RefreshCw size={17} className="ac-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      {editingCouponId ? (
                        <CheckCircle2 size={17} />
                      ) : (
                        <Plus size={18} />
                      )}
                      {editingCouponId
                        ? "Update Coupon"
                        : "Create Coupon"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
