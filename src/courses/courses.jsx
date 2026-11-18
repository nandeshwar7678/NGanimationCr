
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  ArrowRight,
  Clock3,
  BarChart3,
  Sparkles,
  BookOpen,
  GraduationCap,
  PlayCircle,
  RefreshCw,
  SlidersHorizontal,
  Tag,
} from "lucide-react";

import "../styles/courses.css";

const courseIcons = {
  "ai-video-creation": "🎬",
  "ai-animation-masterclass": "🎨",
  "instagram-reels-creation": "📱",
};

const courseCategories = {
  "ai-video-creation": "Artificial Intelligence",
  "ai-animation-masterclass": "Animation",
  "instagram-reels-creation": "Content Creation",
};

const getCategory = (course) =>
  courseCategories[course.slug] || "Online Course";

const formatPrice = (price) => {
  const amount = Number(price);

  if (!Number.isFinite(amount)) return "Price unavailable";

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
};

// Get safe pricing details from API response
const getCoursePricing = (course) => {
  const sellingPricePaise = Number(
    course.price_paise ?? Number(course.price || 0) * 100
  );

  const originalPricePaise = Number(
    course.original_price_paise ??
    Number(course.original_price || 0) * 100
  );

  const hasDiscount =
    Number.isFinite(originalPricePaise) &&
    Number.isFinite(sellingPricePaise) &&
    originalPricePaise > sellingPricePaise &&
    sellingPricePaise >= 0;

  const discountPercent = hasDiscount
    ? Math.round(
        ((originalPricePaise - sellingPricePaise) /
          originalPricePaise) *
          100
      )
    : 0;

  const savingsPaise = hasDiscount
    ? originalPricePaise - sellingPricePaise
    : 0;

  return {
    sellingPrice: sellingPricePaise / 100,
    originalPrice: hasDiscount ? originalPricePaise / 100 : null,
    discountPercent,
    savings: savingsPaise / 100,
    hasDiscount,
  };
};

export default function Courses() {
  const navigate = useNavigate();

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All Courses");
  const [reloadKey, setReloadKey] = useState(0);

  // Fetch courses from PHP API
  useEffect(() => {
    const controller = new AbortController();

    const fetchCourses = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch("/api/courses/list.php", {
          method: "GET",
          signal: controller.signal,
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load courses.");
        }

        setCourses(Array.isArray(data.courses) ? data.courses : []);
      } catch (err) {
        if (err.name === "AbortError") return;

        console.error("Courses API error:", err);
        setError("Courses load nahi ho paaye. Please try again.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchCourses();

    return () => controller.abort();
  }, [reloadKey]);

  // Dynamic categories
  const categories = useMemo(() => {
    return [
      "All Courses",
      ...new Set(courses.map(getCategory)),
    ];
  }, [courses]);

  // Search and category filtering
  const filteredCourses = useMemo(() => {
    const query = search.trim().toLowerCase();

    return courses.filter((course) => {
      const matchesCategory =
        activeCategory === "All Courses" ||
        getCategory(course) === activeCategory;

      const searchableText = [
        course.title,
        course.description,
        course.level,
        course.duration,
        getCategory(course),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchableText.includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [courses, search, activeCategory]);

  const handleRetry = () => {
    setReloadKey((prev) => prev + 1);
  };

  return (
    <main className="courses-page">

      {/* HERO SECTION */}

      <section className="courses-hero">
        <div className="courses-hero-grid" />
        <div className="courses-glow courses-glow-one" />
        <div className="courses-glow courses-glow-two" />

        <div className="courses-hero-content">

          <div className="courses-eyebrow">
            <Sparkles size={15} />
            <span>NGAnimationCR Academy</span>
          </div>

          <h1 className="courses-hero-title">
            Upgrade Your Skills.
            <span>Create Your Future.</span>
          </h1>

          <p className="courses-hero-description">
            Explore practical online courses in AI, animation and
            digital content creation. Learn new skills and turn
            your creativity into opportunities.
          </p>

          <div className="courses-hero-actions">
            <a href="#course-catalog" className="courses-primary-btn">
              Explore Courses
              <ArrowRight size={18} />
            </a>

            <div className="courses-trust-label">
              <GraduationCap size={19} />
              <span>Learn at your own pace</span>
            </div>
          </div>

          <div className="courses-hero-bottom">
            <div className="courses-hero-stat">
              <BookOpen size={19} />
              <div>
                <strong>{courses.length}</strong>
                <span>Available Courses</span>
              </div>
            </div>

            <div className="courses-stat-divider" />

            <div className="courses-hero-stat">
              <PlayCircle size={19} />
              <div>
                <strong>Online</strong>
                <span>Learn Anytime</span>
              </div>
            </div>

            <div className="courses-stat-divider" />

            <div className="courses-hero-stat">
              <Sparkles size={19} />
              <div>
                <strong>Practical</strong>
                <span>Skill Based Learning</span>
              </div>
            </div>
          </div>

        </div>

        <div className="courses-hero-decoration">
          <div className="courses-decoration-circle">
            <GraduationCap size={75} />
          </div>
          <span className="decoration-orbit orbit-one" />
          <span className="decoration-orbit orbit-two" />
        </div>
      </section>

      {/* COURSE CATALOG */}

      <section className="courses-catalog" id="course-catalog">

        <div className="courses-container">

          <div className="courses-section-heading">

            <div>
              <span className="courses-section-label">
                YOUR LEARNING JOURNEY
              </span>

              <h2>
                Explore Our
                <span> Courses</span>
              </h2>

              <p>
                Discover the right course and start building your skills.
              </p>
            </div>

            <div className="courses-total-badge">
              <BookOpen size={17} />
              {courses.length} Courses
            </div>

          </div>

          {/* SEARCH BAR */}

          <div className="courses-toolbar">

            <div className="courses-search-box">
              <Search size={20} />

              <input
                type="search"
                placeholder="Search courses, skills or topics..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search courses"
              />

              {search && (
                <button
                  type="button"
                  className="courses-clear-search"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}
            </div>

            <div className="courses-filter-label">
              <SlidersHorizontal size={17} />
              <span>Browse Categories</span>
            </div>

          </div>

          {/* CATEGORY FILTERS */}

          {!loading && !error && courses.length > 0 && (
            <div className="courses-categories">

              {categories.map((category) => (
                <button
                  type="button"
                  key={category}
                  onClick={() => setActiveCategory(category)}
                  className={`courses-category-btn ${
                    activeCategory === category ? "active" : ""
                  }`}
                >
                  {category}
                </button>
              ))}

            </div>
          )}

          {/* LOADING SKELETON */}

          {loading && (
            <div className="courses-grid">

              {[1, 2, 3].map((item) => (
                <div className="course-skeleton" key={item}>
                  <div className="skeleton-image" />

                  <div className="skeleton-content">
                    <div className="skeleton-line short" />
                    <div className="skeleton-line title" />
                    <div className="skeleton-line" />
                    <div className="skeleton-line" />
                    <div className="skeleton-line button" />
                  </div>
                </div>
              ))}

            </div>
          )}

          {/* ERROR STATE */}

          {!loading && error && (
            <div className="courses-message">
              <div className="courses-message-icon error-icon">
                <RefreshCw size={30} />
              </div>

              <h3>Something went wrong</h3>
              <p>{error}</p>

              <button
                type="button"
                className="courses-primary-btn"
                onClick={handleRetry}
              >
                Try Again
                <RefreshCw size={16} />
              </button>
            </div>
          )}

          {/* EMPTY DATABASE */}

          {!loading && !error && courses.length === 0 && (
            <div className="courses-message">
              <div className="courses-message-icon">
                <BookOpen size={32} />
              </div>

              <h3>Courses Coming Soon</h3>

              <p>
                No courses are available right now.
                Please check back later.
              </p>
            </div>
          )}

          {/* COURSE CARDS */}

          {!loading && !error && courses.length > 0 && (
            <>
              <div className="courses-results-info">
                <p>
                  Showing <strong>{filteredCourses.length}</strong> of{" "}
                  <strong>{courses.length}</strong> courses
                </p>

                {(search || activeCategory !== "All Courses") && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setActiveCategory("All Courses");
                    }}
                  >
                    Clear Filters
                  </button>
                )}
              </div>

              {filteredCourses.length > 0 ? (
                <div className="courses-grid">

                  {filteredCourses.map((course, index) => {
                    const pricing = getCoursePricing(course);

                    return (
                      <article
                        key={course.id}
                        className="premium-course-card"
                        style={{ "--card-index": index }}
                      >

                        {/* CARD IMAGE */}

                        <div className="course-image-wrapper">

                          {course.thumbnail_url ? (
                            <img
                              src={course.thumbnail_url}
                              alt={course.title}
                              className="course-card-image"
                              loading="lazy"
                            />
                          ) : (
                            <div className="course-image-placeholder">
                              <span>
                                {courseIcons[course.slug] || "🎓"}
                              </span>
                            </div>
                          )}

                          <div className="course-image-overlay" />

                          <span className="course-category-tag">
                            {getCategory(course)}
                          </span>

                          {pricing.hasDiscount && (
                            <span className="course-discount-badge">
                              {pricing.discountPercent}% OFF
                            </span>
                          )}

                          <span className="course-image-number">
                            {String(index + 1).padStart(2, "0")}
                          </span>

                          <div className="course-image-bottom">
                            <span>
                              <PlayCircle size={15} />
                              Online Learning
                            </span>
                          </div>

                        </div>

                        {/* CARD CONTENT */}

                        <div className="course-card-content">

                          <div className="course-card-topline">
                            <span className="course-mini-label">
                              FEATURED LEARNING
                            </span>

                            <Sparkles size={16} />
                          </div>

                          <h3>{course.title}</h3>

                          <p className="course-card-description">
                            {course.description ||
                              "Explore this course and develop valuable creative skills."}
                          </p>

                          {/* COURSE META */}

                          <div className="course-meta">

                            {course.level && (
                              <span>
                                <BarChart3 size={15} />
                                {course.level}
                              </span>
                            )}

                            {course.duration && (
                              <span>
                                <Clock3 size={15} />
                                {course.duration}
                              </span>
                            )}

                          </div>

                          {/* PRICE AND CTA */}

                          <div className="course-card-footer">

                            <div className="course-price">
                              <span>Course Fee</span>

                              <div className="course-price-values">
                                <strong className="course-current-price">
                                  {formatPrice(pricing.sellingPrice)}
                                </strong>

                                {pricing.hasDiscount && (
                                  <del className="course-original-price">
                                    {formatPrice(pricing.originalPrice)}
                                  </del>
                                )}
                              </div>

                              {pricing.hasDiscount && (
                                <div className="course-savings">
                                  <Tag size={13} />
                                  You save {formatPrice(pricing.savings)}
                                </div>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                navigate(`/courses/${course.slug}`)
                              }
                              className="course-view-btn"
                            >
                              View Course
                              <ArrowRight size={17} />
                            </button>

                          </div>

                        </div>

                      </article>
                    );
                  })}

                </div>
              ) : (
                <div className="courses-message no-results">

                  <div className="courses-message-icon">
                    <Search size={30} />
                  </div>

                  <h3>No Matching Courses</h3>

                  <p>
                    Try another search term or select a different category.
                  </p>

                  <button
                    type="button"
                    className="courses-primary-btn"
                    onClick={() => {
                      setSearch("");
                      setActiveCategory("All Courses");
                    }}
                  >
                    Show All Courses
                    <ArrowRight size={17} />
                  </button>

                </div>
              )}
            </>
          )}

        </div>
      </section>

      {/* BOTTOM CTA */}

      <section className="courses-bottom-cta">
        <div className="courses-container">

          <div className="courses-cta-inner">

            <div className="courses-cta-glow" />

            <div className="courses-cta-icon">
              <GraduationCap size={31} />
            </div>

            <span>YOUR CREATIVE FUTURE STARTS HERE</span>

            <h2>
              Ready to Learn
              <strong> Something Amazing?</strong>
            </h2>

            <p>
              Choose your course, learn practical skills and take
              the next step in your creative journey.
            </p>

            <a href="#course-catalog" className="courses-primary-btn">
              Find Your Course
              <ArrowRight size={18} />
            </a>

          </div>

        </div>
      </section>

    </main>
  );
}
