
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Plus,
  Search,
  RefreshCw,
  GraduationCap,
  Video,
  Pencil,
  Trash2,
  X,
  Save,
  Hash,
  FileText,
  HardDrive,
  ListOrdered,
  CheckCircle2,
  AlertCircle,
  Layers3,
  PlayCircle,
} from "lucide-react";

import "../styles/admin-lessons.css";

const API = "/api/admin/lessons.php";

const emptyForm = {
  course_id: "",
  title: "",
  description: "",
  drive_file_id: "",
  position: 1,
};

export default function AdminLessons() {
  const [courses, setCourses] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState("all");
  const [search, setSearch] = useState("");

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function request(options = {}) {
    const res = await fetch(API, {
      credentials: "include",
      ...options,
    });

    const responseText = await res.text();
    let data;

    try {
      data = JSON.parse(responseText);
    } catch {
      throw new Error(
        "Invalid server response: " + responseText.slice(0, 150)
      );
    }

    if (!res.ok || data.success === false) {
      throw new Error(data.message || "Something went wrong");
    }

    return data;
  }

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const data = await request();

      setCourses(data.courses || []);
      setLessons(data.lessons || []);
    } catch (err) {
      setError(err.message || "Unable to load lessons");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const filteredLessons = useMemo(() => {
    const term = search.trim().toLowerCase();

    return lessons.filter((lesson) => {
      const matchesCourse =
        selectedCourse === "all" ||
        Number(lesson.course_id) === Number(selectedCourse);

      const searchable = [
        lesson.id,
        lesson.title,
        lesson.description,
        lesson.course_title,
        lesson.drive_file_id,
        lesson.position,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesCourse && searchable.includes(term);
    });
  }, [lessons, selectedCourse, search]);

  const courseLessonCount = useMemo(() => {
    return courses.map((course) => ({
      ...course,
      lessonCount: lessons.filter(
        (lesson) => Number(lesson.course_id) === Number(course.id)
      ).length,
    }));
  }, [courses, lessons]);

  function openAddForm() {
    const courseId =
      selectedCourse !== "all"
        ? selectedCourse
        : courses[0]?.id || "";

    const courseLessons = lessons.filter(
      (lesson) => Number(lesson.course_id) === Number(courseId)
    );

    const nextPosition =
      courseLessons.length > 0
        ? Math.max(
            ...courseLessons.map(
              (lesson) => Number(lesson.position) || 0
            )
          ) + 1
        : 1;

    setEditingId(null);
    setForm({
      ...emptyForm,
      course_id: courseId,
      position: nextPosition,
    });

    setShowForm(true);
    setError("");
    setMessage("");
  }

  function openEditForm(lesson) {
    setEditingId(lesson.id);

    setForm({
      course_id: lesson.course_id,
      title: lesson.title || "",
      description: lesson.description || "",
      drive_file_id: lesson.drive_file_id || "",
      position: lesson.position || 1,
    });

    setShowForm(true);
    setError("");
    setMessage("");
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

    if (!form.course_id) {
      setError("Please select a course.");
      return;
    }

    if (!form.title.trim()) {
      setError("Lesson title required hai.");
      return;
    }

    if (
      !Number.isInteger(Number(form.position)) ||
      Number(form.position) < 1
    ) {
      setError("Valid lesson position enter karo.");
      return;
    }

    if (!form.drive_file_id.trim()) {
      setError("Google Drive File ID required hai.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const payload = {
        course_id: Number(form.course_id),
        title: form.title.trim(),
        description: form.description.trim(),
        drive_file_id: form.drive_file_id.trim(),
        position: Number(form.position),
      };

      if (editingId) {
        payload.id = editingId;
      }

      await request({
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const wasEditing = Boolean(editingId);

      setShowForm(false);
      setEditingId(null);
      setForm({ ...emptyForm });

      setMessage(
        wasEditing
          ? "Lesson updated successfully!"
          : "Lesson added successfully!"
      );

      await loadData();
    } catch (err) {
      setError(err.message || "Unable to save lesson");
    } finally {
      setSaving(false);
    }
  }

  async function deleteLesson(lesson) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${lesson.title}"?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(lesson.id);
      setError("");
      setMessage("");

      await request({
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: lesson.id,
        }),
      });

      setMessage("Lesson deleted successfully!");
      await loadData();
    } catch (err) {
      setError(err.message || "Unable to delete lesson");
    } finally {
      setDeletingId(null);
    }
  }

  function closeForm() {
    if (saving) return;
    setShowForm(false);
    setEditingId(null);
    setError("");
  }

  return (
    <div className="al-page">
      <div className="al-container">
        <header className="al-header">
          <div className="al-header-content">
            <Link to="/admin" className="al-back-link">
              <ArrowLeft size={15} />
              Back to Dashboard
            </Link>

            <div className="al-eyebrow">
              <span className="al-eyebrow-dot" />
              NGAnimationCR Academy
            </div>

            <h1>Lessons Management</h1>

            <p>
              Organize course lessons and manage your Google Drive video
              content from one place.
            </p>
          </div>

          <div className="al-header-actions">
            <button
              type="button"
              className="al-refresh-btn"
              onClick={loadData}
              disabled={loading}
            >
              <RefreshCw
                size={16}
                className={loading ? "al-spin" : ""}
              />
              Refresh
            </button>

            <button
              type="button"
              className="al-add-btn"
              onClick={openAddForm}
              disabled={courses.length === 0}
            >
              <Plus size={17} />
              Add New Lesson
            </button>
          </div>
        </header>

        {error && !showForm && (
          <div className="al-alert al-alert-error">
            <AlertCircle size={18} />
            <span>{error}</span>
            <button type="button" onClick={loadData}>
              Try Again
            </button>
          </div>
        )}

        {message && !showForm && (
          <div className="al-alert al-alert-success">
            <CheckCircle2 size={18} />
            <span>{message}</span>
            <button
              type="button"
              onClick={() => setMessage("")}
              aria-label="Dismiss message"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <section className="al-stats-grid">
          <div className="al-stat-card">
            <div className="al-stat-icon al-purple">
              <PlayCircle size={22} />
            </div>
            <div>
              <p>Total Lessons</p>
              <h2>{lessons.length}</h2>
              <span>All course lessons</span>
            </div>
          </div>

          <div className="al-stat-card">
            <div className="al-stat-icon al-blue">
              <GraduationCap size={22} />
            </div>
            <div>
              <p>Total Courses</p>
              <h2>{courses.length}</h2>
              <span>Available courses</span>
            </div>
          </div>

          <div className="al-stat-card">
            <div className="al-stat-icon al-green">
              <HardDrive size={22} />
            </div>
            <div>
              <p>Video Linked</p>
              <h2>
                {
                  lessons.filter(
                    (lesson) => Boolean(lesson.drive_file_id)
                  ).length
                }
              </h2>
              <span>Lessons with Drive IDs</span>
            </div>
          </div>

          <div className="al-stat-card">
            <div className="al-stat-icon al-orange">
              <Layers3 size={22} />
            </div>
            <div>
              <p>Filtered Lessons</p>
              <h2>{filteredLessons.length}</h2>
              <span>Matching current filters</span>
            </div>
          </div>
        </section>

        <section className="al-course-overview">
          <div className="al-section-heading">
            <div>
              <div className="al-section-title">
                <Layers3 size={19} />
                <h2>Course Overview</h2>
              </div>
              <p>See how lessons are distributed across your courses.</p>
            </div>
          </div>

          {loading ? (
            <div className="al-inline-loading">Loading courses...</div>
          ) : courses.length === 0 ? (
            <div className="al-inline-loading">
              No courses available. Add a course first.
            </div>
          ) : (
            <div className="al-course-grid">
              {courseLessonCount.map((course) => (
                <button
                  type="button"
                  key={course.id}
                  className={`al-course-card ${
                    String(selectedCourse) === String(course.id)
                      ? "al-course-card-active"
                      : ""
                  }`}
                  onClick={() =>
                    setSelectedCourse((current) =>
                      String(current) === String(course.id)
                        ? "all"
                        : String(course.id)
                    )
                  }
                >
                  <span className="al-course-card-icon">
                    <BookOpen size={19} />
                  </span>

                  <span className="al-course-card-info">
                    <strong>{course.title}</strong>
                    <small>
                      {course.lessonCount}{" "}
                      {course.lessonCount === 1 ? "lesson" : "lessons"}
                    </small>
                  </span>

                  <span className="al-course-card-count">
                    {course.lessonCount}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="al-lessons-section">
          <div className="al-section-heading al-list-heading">
            <div>
              <div className="al-section-title">
                <Video size={19} />
                <h2>All Lessons</h2>
              </div>
              <p>Search, filter, edit and organize your lesson library.</p>
            </div>

            <span className="al-result-count">
              {filteredLessons.length} Lessons
            </span>
          </div>

          <div className="al-toolbar">
            <div className="al-search">
              <Search size={18} />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search lesson, course, description or Drive ID..."
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <div className="al-filter">
              <BookOpen size={17} />
              <select
                value={selectedCourse}
                onChange={(e) => setSelectedCourse(e.target.value)}
                aria-label="Filter by course"
              >
                <option value="all">All Courses</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="al-loading">
              <div className="al-loader" />
              <p>Loading lessons...</p>
            </div>
          ) : filteredLessons.length === 0 ? (
            <div className="al-empty">
              <div className="al-empty-icon">
                <BookOpen size={30} />
              </div>
              <h3>No Lessons Found</h3>
              <p>
                {search || selectedCourse !== "all"
                  ? "Try changing your search or course filter."
                  : "Start building your course by adding your first lesson."}
              </p>

              {search || selectedCourse !== "all" ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setSelectedCourse("all");
                  }}
                >
                  Clear Filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openAddForm}
                  disabled={courses.length === 0}
                >
                  <Plus size={16} />
                  Add First Lesson
                </button>
              )}
            </div>
          ) : (
            <div className="al-lesson-list">
              {filteredLessons.map((lesson) => (
                <article className="al-lesson-card" key={lesson.id}>
                  <div className="al-lesson-main">
                    <div className="al-lesson-icon">
                      <PlayCircle size={24} />
                    </div>

                    <div className="al-lesson-content">
                      <div className="al-lesson-meta">
                        <span className="al-position-badge">
                          <ListOrdered size={12} />
                          Lesson {lesson.position}
                        </span>
                        <span className="al-lesson-id">
                          ID: {lesson.id}
                        </span>
                      </div>

                      <h3>{lesson.title}</h3>

                      <p className="al-lesson-course">
                        <GraduationCap size={14} />
                        {lesson.course_title || "Course unavailable"}
                      </p>

                      {lesson.description && (
                        <p className="al-lesson-description">
                          {lesson.description}
                        </p>
                      )}

                      <div className="al-drive-info">
                        <div className="al-drive-label">
                          <HardDrive size={14} />
                          Google Drive File ID
                        </div>
                        <span>
                          {lesson.drive_file_id || "Not added"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="al-lesson-actions">
                    <button
                      type="button"
                      className="al-edit-btn"
                      onClick={() => openEditForm(lesson)}
                    >
                      <Pencil size={15} />
                      Edit
                    </button>

                    <button
                      type="button"
                      className="al-delete-btn"
                      onClick={() => deleteLesson(lesson)}
                      disabled={deletingId === lesson.id}
                    >
                      <Trash2 size={15} />
                      {deletingId === lesson.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {showForm && (
        <div
          className="al-modal-overlay"
          onClick={closeForm}
        >
          <div
            className="al-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="al-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="al-modal-header">
              <div>
                <span className="al-modal-eyebrow">
                  LESSON CONTENT
                </span>
                <h2 id="al-modal-title">
                  {editingId ? "Edit Lesson" : "Add New Lesson"}
                </h2>
                <p>
                  Add lesson details and connect its Google Drive video.
                </p>
              </div>

              <button
                type="button"
                className="al-modal-close"
                onClick={closeForm}
                disabled={saving}
                aria-label="Close form"
              >
                <X size={20} />
              </button>
            </div>

            {error && (
              <div className="al-alert al-alert-error al-form-alert">
                <AlertCircle size={17} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="al-form">
              <div className="al-form-group">
                <label htmlFor="al-course">
                  <GraduationCap size={15} />
                  Select Course *
                </label>
                <select
                  id="al-course"
                  name="course_id"
                  value={form.course_id}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Course</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="al-form-group">
                <label htmlFor="al-title">
                  <BookOpen size={15} />
                  Lesson Title *
                </label>
                <input
                  id="al-title"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  required
                  placeholder="e.g. Introduction to AI Video Creation"
                />
              </div>

              <div className="al-form-group">
                <label htmlFor="al-description">
                  <FileText size={15} />
                  Description
                </label>
                <textarea
                  id="al-description"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows={4}
                  placeholder="What will students learn in this lesson?"
                />
              </div>

              <div className="al-form-group">
                <label htmlFor="al-drive-id">
                  <HardDrive size={15} />
                  Google Drive File ID *
                </label>
                <input
                  id="al-drive-id"
                  name="drive_file_id"
                  value={form.drive_file_id}
                  onChange={handleChange}
                  required
                  placeholder="Paste Google Drive File ID"
                />
                <small>
                  Google Drive URL se sirf File ID paste karo, poora URL nahi.
                </small>
              </div>

              <div className="al-form-group">
                <label htmlFor="al-position">
                  <Hash size={15} />
                  Lesson Position *
                </label>
                <input
                  id="al-position"
                  name="position"
                  type="number"
                  min="1"
                  step="1"
                  value={form.position}
                  onChange={handleChange}
                  required
                />
                <small>
                  Lower position numbers appear earlier in the course.
                </small>
              </div>

              <div className="al-form-actions">
                <button
                  type="button"
                  className="al-cancel-btn"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="al-save-btn"
                  disabled={saving}
                >
                  {saving ? (
                    <RefreshCw size={16} className="al-spin" />
                  ) : (
                    <Save size={16} />
                  )}
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Lesson"
                    : "Save Lesson"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
