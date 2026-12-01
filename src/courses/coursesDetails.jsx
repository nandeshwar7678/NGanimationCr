
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Clock,
  BookOpen,
  BarChart3,
  CheckCircle2,
  PlayCircle,
  ArrowLeft,
  ShoppingCart,
  GraduationCap,
  Sparkles,
  Video,
  ShieldCheck,
  LockKeyhole,
  X,
  User,
  Mail,
  Phone,
  KeyRound,
  Tag,
} from "lucide-react";

import "../styles/course-details.css";
import "../styles/course-checkout.css";

const courseCategories = {
  "ai-video-creation": "Artificial Intelligence",
  "ai-animation-masterclass": "Animation",
  "instagram-reels-creation": "Content Creation",
};

const courseIcons = {
  "ai-video-creation": "🎬",
  "ai-animation-masterclass": "🎨",
  "instagram-reels-creation": "📱",
};

const courseSEO = {
  "ai-video-creation": {
    title: "AI Video Creation Course for Beginners | NGAnimationCR Academy",
    description:
      "Learn AI video creation from beginner to advanced. Create cinematic AI videos, creative content and professional videos with practical step-by-step lessons.",
  },

  "ai-animation-masterclass": {
    title: "AI Animation Course | NGAnimationCR Academy",
    description:
      "Learn AI animation and create animated videos, characters and visual stories with practical AI animation tools and step-by-step lessons.",
  },

  "instagram-reels-creation": {
    title: "Instagram Reels Creation Course | NGAnimationCR Academy",
    description:
      "Learn to create engaging Instagram Reels using AI tools, video editing, storytelling and creative techniques for social media content.",
  },
};

const initialCustomer = {
  name: "",
  email: "",
  mobile: "",
  password: "",
};

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existingScript = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );

    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(true), {
        once: true,
      });
      existingScript.addEventListener("error", () => resolve(false), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);

    document.body.appendChild(script);
  });

const getCoursePricing = (course) => {
  const sellingPricePaise = Number(
    course?.price_paise ?? Number(course?.price || 0) * 100
  );

  const originalPricePaise = Number(
    course?.original_price_paise ??
      Number(course?.original_price || course?.price || 0) * 100
  );

  const sellingPrice = Math.max(0, sellingPricePaise / 100);
  const originalPrice = Math.max(0, originalPricePaise / 100);

  const hasDiscount =
    originalPrice > sellingPrice && sellingPrice > 0;

  const discountPercent = hasDiscount
    ? Math.round(
        ((originalPrice - sellingPrice) / originalPrice) * 100
      )
    : 0;

  const savings = hasDiscount
    ? originalPrice - sellingPrice
    : 0;

  return {
    sellingPrice,
    originalPrice,
    discountPercent,
    savings,
    hasDiscount,
  };
};

const formatPrice = (price) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(price || 0));

/*
|--------------------------------------------------------------------------
| DYNAMIC SEO HELPER
|--------------------------------------------------------------------------
*/

const setMetaTag = (attribute, key, content) => {
  if (!content) return;

  let element = document.head.querySelector(
    `meta[${attribute}="${key}"]`
  );

  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }

  element.setAttribute("content", content);
};

const setCanonicalURL = (url) => {
  let canonical = document.head.querySelector(
    'link[rel="canonical"]'
  );

  if (!canonical) {
    canonical = document.createElement("link");
    canonical.rel = "canonical";
    document.head.appendChild(canonical);
  }

  canonical.href = url;
};

export default function CourseDetails() {
  const { slug: routeSlug } = useParams();

  // Support the short course URL while keeping the original backend slug.
  const isShortCourseURL =
    window.location.pathname.replace(/\/+$/, "") === "/course/AIvideo";

  const slug = isShortCourseURL
    ? "complete-ai-content-creation-course-hindi"
    : routeSlug;

  const navigate = useNavigate();

  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);

  const [loading, setLoading] = useState(true);
  const [lessonsLoading, setLessonsLoading] = useState(true);
  const [enrollmentLoading, setEnrollmentLoading] = useState(true);
  const [authLoading, setAuthLoading] = useState(true);

  const [error, setError] = useState("");
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState("");

  const [isEnrolled, setIsEnrolled] = useState(false);

  const [loggedInUser, setLoggedInUser] = useState(null);
  const isLoggedIn = Boolean(loggedInUser?.id);

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [customer, setCustomer] = useState(initialCustomer);
  const [checkoutError, setCheckoutError] = useState("");

  const [couponInput, setCouponInput] = useState("");
  const [appliedCouponCode, setAppliedCouponCode] = useState("");
  const [couponMessage, setCouponMessage] = useState("");
  const [couponError, setCouponError] = useState("");

  const [serverPricing, setServerPricing] = useState(null);

  /*
  |--------------------------------------------------------------------------
  | 1. DYNAMIC COURSE SEO
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (!course || !slug) return;

    const seo = courseSEO[slug] || {
      title: `${course.title} | NGAnimationCR Academy`,
      description:
        course.description ||
        "Explore online creative courses at NGAnimationCR Academy.",
    };

    const pageUrl =
      slug === "complete-ai-content-creation-course-hindi"
        ? "https://aicloudetools.com/course/AIvideo"
        : `https://aicloudetools.com/courses/${encodeURIComponent(slug)}`;

    const imageUrl = course.thumbnail_url
      ? new URL(course.thumbnail_url, window.location.origin).href
      : "https://aicloudetools.com/logo.png";

    // Browser title
    document.title = seo.title;

    // Basic SEO
    setMetaTag("name", "description", seo.description);
    setMetaTag(
      "name",
      "robots",
      "index, follow, max-image-preview:large"
    );

    // Canonical URL
    setCanonicalURL(pageUrl);

    // Open Graph - Facebook / WhatsApp
    setMetaTag("property", "og:type", "website");
    setMetaTag("property", "og:title", seo.title);
    setMetaTag("property", "og:description", seo.description);
    setMetaTag("property", "og:url", pageUrl);
    setMetaTag(
      "property",
      "og:site_name",
      "NGAnimationCR Academy"
    );
    setMetaTag("property", "og:image", imageUrl);

    // Twitter
    setMetaTag(
      "name",
      "twitter:card",
      "summary_large_image"
    );
    setMetaTag("name", "twitter:title", seo.title);
    setMetaTag("name", "twitter:description", seo.description);
    setMetaTag("name", "twitter:image", imageUrl);

    // Course structured data
    let schemaScript = document.getElementById(
      "course-seo-schema"
    );

    if (!schemaScript) {
      schemaScript = document.createElement("script");
      schemaScript.id = "course-seo-schema";
      schemaScript.type = "application/ld+json";
      document.head.appendChild(schemaScript);
    }

    const courseSchema = {
      "@context": "https://schema.org",
      "@type": "Course",
      "@id": `${pageUrl}#course`,
      name: course.title,
      description: seo.description,
      url: pageUrl,
      provider: {
        "@type": "Organization",
        name: "NGAnimationCR Academy",
        sameAs: "https://aicloudetools.com/",
      },
      educationalLevel: course.level || "Beginner",
      inLanguage: "en",
      courseMode: "online",
      image: imageUrl,
    };

    schemaScript.textContent = JSON.stringify(courseSchema);

    return () => {
      // Remove course-specific schema when leaving this page
      const existingSchema = document.getElementById(
        "course-seo-schema"
      );

      if (existingSchema) {
        existingSchema.remove();
      }
    };
  }, [course, slug]);

  /*
  |--------------------------------------------------------------------------
  | 2. CHECK LOGIN STATUS
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    let cancelled = false;

    const checkLogin = async () => {
      try {
        const response = await fetch("/api/auth/me.php", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        const data = await response.json();

        const user =
          data.user ||
          data.data?.user ||
          data.data ||
          null;

        if (
          !cancelled &&
          response.ok &&
          data.success &&
          user &&
          Number(user.id) > 0
        ) {
          setLoggedInUser(user);

          setCustomer({
            name: user.name || "",
            email: user.email || "",
            mobile: String(user.mobile || "")
              .replace(/\D/g, "")
              .slice(-10),
            password: "",
          });
        } else if (!cancelled) {
          setLoggedInUser(null);
          setCustomer(initialCustomer);
        }
      } catch (err) {
        console.error("Login status error:", err);

        if (!cancelled) {
          setLoggedInUser(null);
          setCustomer(initialCustomer);
        }
      } finally {
        if (!cancelled) {
          setAuthLoading(false);
        }
      }
    };

    checkLogin();

    return () => {
      cancelled = true;
    };
  }, []);

  /*
  |--------------------------------------------------------------------------
  | 3. LOAD COURSE, ENROLLMENT AND LESSONS
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    let cancelled = false;

    const fetchCourseData = async () => {
      setLoading(true);
      setLessonsLoading(true);
      setEnrollmentLoading(true);

      setError("");
      setCourse(null);
      setLessons([]);
      setIsEnrolled(false);
      setPaymentMessage("");

      try {
        const response = await fetch("/api/courses/list.php", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error("Unable to load course details.");
        }

        const foundCourse = (data.courses || []).find(
          (item) => item.slug === slug
        );

        if (cancelled) return;

        if (!foundCourse) {
          setError("Course not found or currently unavailable.");
          setEnrollmentLoading(false);
          setLoading(false);
        } else {
          setCourse(foundCourse);

          try {
            const enrollmentResponse = await fetch(
              "/api/courses/my-courses.php",
              {
                method: "GET",
                credentials: "include",
                cache: "no-store",
              }
            );

            const enrollmentData =
              await enrollmentResponse.json();

            const enrolled =
              enrollmentResponse.ok &&
              enrollmentData.success &&
              (enrollmentData.courses || []).some(
                (item) =>
                  Number(item.id) === Number(foundCourse.id)
              );

            if (!cancelled) {
              setIsEnrolled(Boolean(enrolled));
            }
          } catch (enrollmentError) {
            console.error(
              "Enrollment check error:",
              enrollmentError
            );

            if (!cancelled) {
              setIsEnrolled(false);
            }
          } finally {
            if (!cancelled) {
              setEnrollmentLoading(false);
            }
          }

          if (!cancelled) {
            setLoading(false);
          }
        }
      } catch (err) {
        console.error("Course loading error:", err);

        if (!cancelled) {
          setError(
            "Unable to load course details. Please try again."
          );
          setEnrollmentLoading(false);
          setLoading(false);
        }
      }

      // Load lessons
      try {
        const response = await fetch(
          `/api/courses/lessons.php?slug=${encodeURIComponent(slug)}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error("Unable to load lessons.");
        }

        if (!cancelled) {
          setLessons(data.lessons || []);
        }
      } catch (err) {
        if (!cancelled) {
          setLessons([]);
          console.error("Lessons loading error:", err);
        }
      } finally {
        if (!cancelled) {
          setLessonsLoading(false);
        }
      }
    };

    fetchCourseData();

    return () => {
      cancelled = true;
    };
  }, [slug]);

  /*
  |--------------------------------------------------------------------------
  | 4. CUSTOMER FORM HANDLING
  |--------------------------------------------------------------------------
  */

  const updateCustomer = (event) => {
    const { name, value } = event.target;

    setCustomer((previous) => ({
      ...previous,
      [name]: name === "email" ? value.trimStart() : value,
    }));
  };

  /*
  |--------------------------------------------------------------------------
  | 5. OPEN CHECKOUT
  |--------------------------------------------------------------------------
  */

  const openCheckout = () => {
    if (authLoading || enrollmentLoading) return;

    setCheckoutError("");
    setPaymentMessage("");

    setCouponInput("");
    setAppliedCouponCode("");
    setCouponMessage("");
    setCouponError("");
    setServerPricing(null);

    if (isLoggedIn) {
      setCustomer((previous) => ({
        ...previous,
        name: loggedInUser.name || "",
        email: loggedInUser.email || "",
        mobile: String(loggedInUser.mobile || "")
          .replace(/\D/g, "")
          .slice(-10),
        password: "",
      }));
    }

    setCheckoutOpen(true);
  };

  /*
  |--------------------------------------------------------------------------
  | 6. CLOSE CHECKOUT
  |--------------------------------------------------------------------------
  */

  const closeCheckout = () => {
    if (paymentLoading) return;

    setCheckoutOpen(false);
    setCheckoutError("");
  };

  /*
  |--------------------------------------------------------------------------
  | 7. APPLY COUPON
  |--------------------------------------------------------------------------
  */

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();

    setCouponError("");
    setCouponMessage("");
    setServerPricing(null);

    if (!code) {
      setAppliedCouponCode("");
      setCouponError("Please enter a coupon code.");
      return;
    }

    if (!/^[A-Z0-9_-]{1,50}$/.test(code)) {
      setAppliedCouponCode("");
      setCouponError("Please enter a valid coupon code.");
      return;
    }

    setAppliedCouponCode(code);
    setCouponInput(code);

    setCouponMessage(
      `${code} selected. Coupon validity will be checked at checkout.`
    );
  };

  /*
  |--------------------------------------------------------------------------
  | 8. REMOVE COUPON
  |--------------------------------------------------------------------------
  */

  const handleRemoveCoupon = () => {
    setCouponInput("");
    setAppliedCouponCode("");
    setCouponMessage("");
    setCouponError("");
    setServerPricing(null);
  };

  /*
  |--------------------------------------------------------------------------
  | 9. CREATE ORDER AND OPEN RAZORPAY
  |--------------------------------------------------------------------------
  */

  const handleEnroll = async (event) => {
    if (event) {
      event.preventDefault();
    }

    if (paymentLoading || !course) return;

    const name = customer.name.trim();
    const email = customer.email.trim().toLowerCase();
    const mobile = customer.mobile.replace(/\D/g, "");
    const password = customer.password;

    if (!isLoggedIn) {
      if (name.length < 2) {
        setCheckoutError("Please enter your full name.");
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setCheckoutError("Please enter a valid email address.");
        return;
      }

      if (!/^[6-9]\d{9}$/.test(mobile)) {
        setCheckoutError(
          "Please enter a valid 10-digit Indian mobile number."
        );
        return;
      }

      if (password.length < 8) {
        setCheckoutError(
          "Password must be at least 8 characters."
        );
        return;
      }
    }

    setPaymentLoading(true);
    setCheckoutError("");
    setCouponError("");
    setPaymentMessage("");

    try {
      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded) {
        throw new Error(
          "Unable to load Razorpay. Please try again."
        );
      }

      const requestBody = {
        course_id: course.id,
        coupon_code: appliedCouponCode,
      };

      if (!isLoggedIn) {
        requestBody.customer = {
          name,
          email,
          mobile,
          password,
        };
      }

      const orderResponse = await fetch(
        "/api/payments/create-order.php",
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestBody),
        }
      );

      const orderData = await orderResponse.json();

      if (!orderResponse.ok || !orderData.success) {
        if (orderData.already_enrolled) {
          setCheckoutOpen(false);
          setIsEnrolled(true);
          setCheckoutError("");
          setPaymentMessage(
            "You are already enrolled in this course."
          );
          return;
        }

        throw new Error(
          orderData.message ||
            "Unable to create payment order. Please try again."
        );
      }

      if (orderData.pricing) {
        setServerPricing(orderData.pricing);
      }

      setCouponMessage(
        orderData.pricing?.coupon_code
          ? `Coupon ${orderData.pricing.coupon_code} applied successfully!`
          : ""
      );

      setCouponError("");

      const razorpayCustomer = orderData.customer || {};

      if (
        !razorpayCustomer.name ||
        !razorpayCustomer.email
      ) {
        throw new Error(
          "Customer account details are missing. Please login again."
        );
      }

      if (
        !orderData.key_id ||
        !orderData.order_id ||
        !Number(orderData.amount)
      ) {
        throw new Error("Invalid payment order response.");
      }

      const currentMobile = String(
        razorpayCustomer.mobile || ""
      )
        .replace(/\D/g, "")
        .slice(-10);

      const prefill = {
        name: String(razorpayCustomer.name),
        email: String(razorpayCustomer.email),
        contact: currentMobile,
      };

      console.log("Razorpay prefill customer:", {
        name: prefill.name,
        email: prefill.email,
        contact: prefill.contact
          ? "Current backend mobile loaded"
          : "No mobile received from backend",
      });

      const options = {
        key: orderData.key_id,
        amount: orderData.amount,
        currency: orderData.currency || "INR",
        name: "NGAnimationCR Academy",
        description: orderData.course_title || course.title,
        order_id: orderData.order_id,

        prefill,

        notes: {
          course_id: String(course.id),
          course_slug: course.slug,
          coupon_code: appliedCouponCode || "",
        },

        handler: async function (paymentResponse) {
          setPaymentMessage("Verifying your payment...");

          try {
            const verifyResponse = await fetch(
              "/api/payments/verify-payment.php",
              {
                method: "POST",
                credentials: "include",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  razorpay_order_id:
                    paymentResponse.razorpay_order_id,
                  razorpay_payment_id:
                    paymentResponse.razorpay_payment_id,
                  razorpay_signature:
                    paymentResponse.razorpay_signature,
                }),
              }
            );

            const verifyData = await verifyResponse.json();

            if (!verifyResponse.ok || !verifyData.success) {
              throw new Error(
                verifyData.message ||
                  "Payment verification failed."
              );
            }

            setIsEnrolled(true);
            setCheckoutOpen(false);
            setCustomer(initialCustomer);

            setPaymentMessage(
              "Payment successful! Your enrollment is activated."
            );

            alert(
              "Payment successful! Welcome to NGAnimationCR Academy."
            );

            navigate("/my-learning");
          } catch (err) {
            console.error(
              "Payment verification error:",
              err
            );

            setPaymentMessage(
              err.message ||
                "Payment verification is pending. Please contact support."
            );
          }
        },

        modal: {
          ondismiss: () => {
            setPaymentMessage("Payment window closed.");
          },
        },

        theme: {
          color: "#7865f5",
        },
      };

      const razorpay = new window.Razorpay(options);

      razorpay.on("payment.failed", (response) => {
        console.error("Payment failed:", response.error);

        setPaymentMessage(
          response.error?.description ||
            "Payment failed. Please try again."
        );
      });

      setCheckoutOpen(false);
      razorpay.open();

    } catch (err) {
      console.error("Enrollment error:", err);

      const message =
        err.message || "Something went wrong. Please try again.";

      setCheckoutError(message);

      if (appliedCouponCode) {
        setCouponError(message);
      }
    } finally {
      setPaymentLoading(false);
    }
  };

  /*
  |--------------------------------------------------------------------------
  | 10. LOADING STATE
  |--------------------------------------------------------------------------
  */

  if (loading) {
    return (
      <main className="cd-state-page">
        <div className="cd-loader" />
        <p>Preparing your learning experience...</p>
      </main>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | 11. ERROR STATE
  |--------------------------------------------------------------------------
  */

  if (error || !course) {
    return (
      <main className="cd-state-page">
        <div className="cd-state-icon">📚</div>

        <h1>Course Unavailable</h1>

        <p>{error || "This course could not be found."}</p>

        <button
          className="cd-primary-btn"
          onClick={() => navigate("/courses")}
        >
          <ArrowLeft size={18} />
          Back to Courses
        </button>
      </main>
    );
  }

  const category =
    courseCategories[course.slug] || "Online Course";

  const icon =
    courseIcons[course.slug] || "🎓";

  const pricing = getCoursePricing(course);

  /*
  |--------------------------------------------------------------------------
  | 12. COURSE PRICING DISPLAY
  |--------------------------------------------------------------------------
  */

  const pricingDisplay = (
    <div className="cd-pricing-block">
      <div className="cd-price-row">
        <strong className="cd-current-price">
          {formatPrice(pricing.sellingPrice)}
        </strong>

        {pricing.hasDiscount && (
          <>
            <span className="cd-original-price">
              {formatPrice(pricing.originalPrice)}
            </span>

            <span className="cd-discount-badge">
              {pricing.discountPercent}% OFF
            </span>
          </>
        )}
      </div>

      {pricing.hasDiscount && (
        <div className="cd-savings-text">
          <Tag size={15} />
          You save {formatPrice(pricing.savings)}
        </div>
      )}
    </div>
  );

  /*
  |--------------------------------------------------------------------------
  | 13. ENROLL BUTTON
  |--------------------------------------------------------------------------
  */

  const enrollButton = (
    <button
      onClick={openCheckout}
      disabled={
        paymentLoading ||
        enrollmentLoading ||
        authLoading
      }
      className="cd-primary-btn cd-action-btn"
    >
      <ShoppingCart size={19} />
      Enroll Now
    </button>
  );

  /*
  |--------------------------------------------------------------------------
  | 14. START LEARNING BUTTON
  |--------------------------------------------------------------------------
  */

  const startLearningButton = (
    <button
      onClick={() => navigate(`/learn/${course.slug}`)}
      className="cd-primary-btn cd-start-btn cd-action-btn"
    >
      <PlayCircle size={20} />
      Start Learning
    </button>
  );

  const courseAction = enrollmentLoading ? (
    <span className="cd-checking">
      Checking enrollment...
    </span>
  ) : isEnrolled ? (
    startLearningButton
  ) : (
    enrollButton
  );

  /*
  |--------------------------------------------------------------------------
  | 15. MAIN PAGE
  |--------------------------------------------------------------------------
  */

  return (
    <main className="cd-page">

      <section className="cd-hero">
        <div className="cd-hero-glow cd-glow-one" />
        <div className="cd-hero-glow cd-glow-two" />

        <div className="cd-container">
          <button
            onClick={() => navigate("/courses")}
            className="cd-back-btn"
          >
            <ArrowLeft size={17} />
            Back to Courses
          </button>

          <div className="cd-hero-grid">
            <div className="cd-hero-content">
              <div className="cd-eyebrow">
                <Sparkles size={15} />
                NGAnimationCR Academy
              </div>

              <span className="cd-category">
                {category}
              </span>

              <h1>{course.title}</h1>

              <p className="cd-description">
                {course.description}
              </p>

              <div className="cd-meta-row">
                <div className="cd-meta-item">
                  <Clock size={18} />
                  <span>{course.duration}</span>
                </div>

                <div className="cd-meta-item">
                  <BarChart3 size={18} />
                  <span>{course.level}</span>
                </div>

                <div className="cd-meta-item">
                  <BookOpen size={18} />
                  <span>
                    {lessonsLoading
                      ? "Loading..."
                      : `${lessons.length} Lessons`}
                  </span>
                </div>
              </div>

              <div className="cd-hero-action">
                {!enrollmentLoading && !isEnrolled && (
                  <div className="cd-hero-pricing">
                    {pricingDisplay}
                  </div>
                )}

                {courseAction}
              </div>

              {isEnrolled && !enrollmentLoading && (
                <div className="cd-enrolled-note">
                  <CheckCircle2 size={18} />
                  You are enrolled in this course.
                </div>
              )}

              {paymentMessage && (
                <div
                  className="cd-payment-message"
                  role="status"
                >
                  <ShieldCheck size={18} />
                  <span>{paymentMessage}</span>
                </div>
              )}
            </div>

            <div className="cd-preview-wrap">
              <div className="cd-preview-card">
                {course.thumbnail_url ? (
                  <img
                    src={course.thumbnail_url}
                    alt={course.title}
                    className="cd-preview-image"
                  />
                ) : (
                  <div className="cd-preview-placeholder">
                    {icon}
                  </div>
                )}

                <div className="cd-preview-overlay">
                  <span className="cd-preview-play">
                    <PlayCircle size={30} />
                  </span>
                  <span>Course Preview</span>
                </div>
              </div>

              <div className="cd-floating-tag">
                <GraduationCap size={19} />
                <span>Learn. Create. Grow.</span>
              </div>
            </div>
          </div>

          <div className="cd-hero-bottom">
            <div>
              <Video size={19} />
              <span>Video lessons</span>
            </div>

            <div>
              <BookOpen size={19} />
              <span>Structured curriculum</span>
            </div>

            <div>
              <LockKeyhole size={19} />
              <span>Secure course access</span>
            </div>
          </div>
        </div>
      </section>

      <section className="cd-content-section">
        <div className="cd-container cd-content-grid">

          <div className="cd-main-content">
            <div className="cd-section-heading">
              <span className="cd-section-kicker">
                YOUR LEARNING JOURNEY
              </span>

              <h2>What You Will Learn</h2>

              <p>
                Explore the lessons and topics included in this course.
              </p>
            </div>

            {lessonsLoading ? (
              <div className="cd-lessons-loading">
                <div className="cd-loader cd-small-loader" />
                Loading course lessons...
              </div>
            ) : lessons.length > 0 ? (
              <div className="cd-lesson-list">
                {lessons.map((lesson, index) => (
                  <article
                    className="cd-lesson-card"
                    key={lesson.id}
                  >
                    <div className="cd-lesson-number">
                      {String(index + 1).padStart(2, "0")}
                    </div>

                    <div className="cd-lesson-icon">
                      <PlayCircle size={20} />
                    </div>

                    <div className="cd-lesson-info">
                      <span className="cd-lesson-label">
                        LESSON {index + 1}
                      </span>

                      <h3>{lesson.title}</h3>

                      {lesson.description && (
                        <p>{lesson.description}</p>
                      )}
                    </div>

                    <CheckCircle2
                      className="cd-lesson-check"
                      size={20}
                    />
                  </article>
                ))}
              </div>
            ) : (
              <div className="cd-empty-lessons">
                <BookOpen size={30} />
                <h3>Course topics coming soon</h3>
                <p>
                  Course lessons will be available here shortly.
                </p>
              </div>
            )}
          </div>

          <aside className="cd-sidebar">
            <div className="cd-sidebar-card">
              <div className="cd-sidebar-top">
                <span className="cd-sidebar-icon">
                  <GraduationCap size={24} />
                </span>

                <div>
                  <span>YOUR COURSE</span>
                  <h3>Course Includes</h3>
                </div>
              </div>

              <div className="cd-sidebar-divider" />

              <ul className="cd-includes-list">
                <li>
                  <span><PlayCircle size={18} /></span>
                  Recorded video lessons
                </li>

                <li>
                  <span><Clock size={18} /></span>
                  Lifetime access
                </li>

                <li>
                  <span><BookOpen size={18} /></span>
                  {lessonsLoading
                    ? "Loading lessons..."
                    : `${lessons.length} learning lessons`}
                </li>

                <li>
                  <span><CheckCircle2 size={18} /></span>
                  Practical learning
                </li>
              </ul>

              <div className="cd-sidebar-divider" />

              {!enrollmentLoading && !isEnrolled && (
                <div className="cd-sidebar-price">
                  <span>Course Price</span>
                  {pricingDisplay}
                </div>
              )}

              <div className="cd-sidebar-action">
                {courseAction}
              </div>

              <p className="cd-secure-note">
                <ShieldCheck size={15} />
                Secure checkout powered by Razorpay
              </p>
            </div>

            <div className="cd-help-card">
              <Sparkles size={20} />

              <h3>Ready to get started?</h3>

              <p>
                Take the next step in your creative learning journey.
              </p>

              <button onClick={() => navigate("/courses")}>
                Explore Courses <ArrowLeft size={15} />
              </button>
            </div>
          </aside>
        </div>
      </section>

      {/* Checkout modal */}
      {checkoutOpen && (
        <div
          className="cd-checkout-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeCheckout();
            }
          }}
        >
          <div
            className="cd-checkout-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cd-checkout-title"
          >
            <button
              type="button"
              className="cd-checkout-close"
              onClick={closeCheckout}
              disabled={paymentLoading}
              aria-label="Close checkout"
            >
              <X size={19} />
            </button>

            <div className="cd-checkout-heading">
              <div className="cd-checkout-heading-icon">
                <GraduationCap size={24} />
              </div>

              <div>
                <h2 id="cd-checkout-title">
                  Complete Your Enrollment
                </h2>
              </div>
            </div>

            <p className="cd-checkout-subtitle">
              {isLoggedIn
                ? "Your account is verified. Continue directly to secure payment."
                : "Enter your details to create your student account and continue to secure payment."}
            </p>

            <div className="cd-checkout-course">
              <div>
                <small>You're enrolling in</small>
                <strong>{course.title}</strong>
              </div>

              <div className="cd-checkout-pricing">
                {pricingDisplay}
              </div>
            </div>

            {/* Coupon */}
            <div className="cd-coupon-section">
              <label htmlFor="checkout-coupon">
                <Tag size={16} />
                Have a coupon code?
              </label>

              <div className="cd-coupon-input-row">
                <input
                  id="checkout-coupon"
                  type="text"
                  placeholder="Enter coupon code"
                  value={couponInput}
                  onChange={(event) => {
                    setCouponInput(
                      event.target.value.toUpperCase()
                    );

                    setCouponMessage("");
                    setCouponError("");
                    setCheckoutError("");
                    setServerPricing(null);
                    setAppliedCouponCode("");
                  }}
                  maxLength={50}
                  disabled={paymentLoading}
                />

                {appliedCouponCode ? (
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    disabled={paymentLoading}
                    className="cd-coupon-remove"
                  >
                    Remove
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    disabled={paymentLoading}
                    className="cd-coupon-apply"
                  >
                    Apply
                  </button>
                )}
              </div>

              {couponMessage && (
                <p className="cd-coupon-success">
                  <CheckCircle2 size={15} />
                  {couponMessage}
                </p>
              )}

              {couponError && (
                <p className="cd-coupon-error">
                  {couponError}
                </p>
              )}
            </div>

            {/* Server-confirmed pricing */}
            {serverPricing && (
              <div className="cd-coupon-breakdown">
                <div>
                  <span>Original price</span>
                  <strong>
                    {formatPrice(
                      Number(serverPricing.original_price_paise) / 100
                    )}
                  </strong>
                </div>

                <div>
                  <span>Course selling price</span>
                  <strong>
                    {formatPrice(
                      Number(serverPricing.selling_price_paise) / 100
                    )}
                  </strong>
                </div>

                {Number(serverPricing.coupon_discount_paise) > 0 && (
                  <div>
                    <span>
                      Coupon discount
                      {serverPricing.coupon_code
                        ? ` (${serverPricing.coupon_code})`
                        : ""}
                    </span>

                    <strong className="cd-coupon-discount">
                      -
                      {formatPrice(
                        Number(serverPricing.coupon_discount_paise) / 100
                      )}
                    </strong>
                  </div>
                )}

                <div className="cd-coupon-total">
                  <span>Final payable amount</span>
                  <strong>
                    {formatPrice(
                      Number(serverPricing.final_amount_paise) / 100
                    )}
                  </strong>
                </div>

                {Number(serverPricing.total_discount_paise) > 0 && (
                  <p className="cd-coupon-savings">
                    You save{" "}
                    {formatPrice(
                      Number(serverPricing.total_discount_paise) / 100
                    )}{" "}
                    in total!
                  </p>
                )}
              </div>
            )}

            {/* Logged-in customer */}
            {isLoggedIn ? (
              <div className="cd-logged-in-checkout">
                <div className="cd-logged-in-user">
                  <div className="cd-logged-in-avatar">
                    <User size={22} />
                  </div>

                  <div>
                    <strong>{loggedInUser.name}</strong>
                    <span>{loggedInUser.email}</span>

                    {loggedInUser.mobile && (
                      <span>{loggedInUser.mobile}</span>
                    )}
                  </div>

                  <CheckCircle2
                    size={20}
                    className="cd-logged-in-check"
                  />
                </div>

                {checkoutError && (
                  <div
                    className="cd-checkout-error"
                    role="alert"
                  >
                    {checkoutError}
                  </div>
                )}

                <button
                  type="button"
                  className="cd-checkout-submit"
                  disabled={paymentLoading || authLoading}
                  onClick={handleEnroll}
                >
                  <LockKeyhole size={17} />

                  {paymentLoading
                    ? "Preparing secure payment..."
                    : `Continue to Payment ${
                        serverPricing
                          ? formatPrice(
                              Number(serverPricing.final_amount_paise) / 100
                            )
                          : formatPrice(pricing.sellingPrice)
                      }`}
                </button>
              </div>
            ) : (
              /* Guest registration form */
              <form onSubmit={handleEnroll}>
                <div className="cd-checkout-field">
                  <label htmlFor="checkout-name">
                    Full name
                  </label>

                  <div className="cd-checkout-input-wrap">
                    <User size={17} />

                    <input
                      id="checkout-name"
                      name="name"
                      type="text"
                      placeholder="Enter your full name"
                      value={customer.name}
                      onChange={updateCustomer}
                      autoComplete="name"
                      maxLength={100}
                      required
                    />
                  </div>
                </div>

                <div className="cd-checkout-field">
                  <label htmlFor="checkout-email">
                    Email address
                  </label>

                  <div className="cd-checkout-input-wrap">
                    <Mail size={17} />

                    <input
                      id="checkout-email"
                      name="email"
                      type="email"
                      placeholder="you@example.com"
                      value={customer.email}
                      onChange={updateCustomer}
                      autoComplete="email"
                      maxLength={150}
                      required
                    />
                  </div>
                </div>

                <div className="cd-checkout-field">
                  <label htmlFor="checkout-mobile">
                    Mobile number
                  </label>

                  <div className="cd-checkout-input-wrap">
                    <Phone size={17} />

                    <input
                      id="checkout-mobile"
                      name="mobile"
                      type="tel"
                      inputMode="numeric"
                      placeholder="10-digit mobile number"
                      value={customer.mobile}
                      onChange={(event) => {
                        const value = event.target.value
                          .replace(/\D/g, "")
                          .slice(0, 10);

                        setCustomer((previous) => ({
                          ...previous,
                          mobile: value,
                        }));
                      }}
                      autoComplete="tel-national"
                      maxLength={10}
                      required
                    />
                  </div>
                </div>

                <div className="cd-checkout-field">
                  <label htmlFor="checkout-password">
                    Create account password
                  </label>

                  <div className="cd-checkout-input-wrap">
                    <KeyRound size={17} />

                    <input
                      id="checkout-password"
                      name="password"
                      type="password"
                      placeholder="Create a password (minimum 8 characters)"
                      value={customer.password}
                      onChange={updateCustomer}
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={200}
                      required
                    />
                  </div>
                </div>

                {checkoutError && (
                  <div
                    className="cd-checkout-error"
                    role="alert"
                  >
                    {checkoutError}
                  </div>
                )}

                <button
                  type="submit"
                  className="cd-checkout-submit"
                  disabled={paymentLoading}
                >
                  <LockKeyhole size={17} />

                  {paymentLoading
                    ? "Preparing secure payment..."
                    : `Create Account & Pay ${
                        serverPricing
                          ? formatPrice(
                              Number(serverPricing.final_amount_paise) / 100
                            )
                          : formatPrice(pricing.sellingPrice)
                      }`}
                </button>
              </form>
            )}

            <p className="cd-checkout-safe">
              <ShieldCheck size={15} />
              Your details are used to secure your student account.
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
