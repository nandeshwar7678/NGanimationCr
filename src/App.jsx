
import { useEffect } from 'react'
import {
  Routes,
  Route,
  useLocation,
} from 'react-router-dom'

import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import MagicalParticles from './components/MagicalParticles.jsx'

// Main Pages
import Home from './pages/Home.jsx'
import About from './pages/About.jsx'
import Services from './pages/Services.jsx'
import Portfolio from './pages/Portfolio.jsx'
import Blog from './pages/Blog.jsx'
import BlogDetail from './pages/BlogDetail.jsx'
import Pricing from './pages/Pricing.jsx'
import Contact from './pages/Contact.jsx'

// Course Pages
import Courses from './courses/courses.jsx'
import CourseDetails from './courses/coursesDetails.jsx'
import Register from './courses/register.jsx'
import Login from './courses/login.jsx'
import ForgotPassword from './courses/forgotPassword.jsx'
import MyLearning from './courses/myLearning.jsx'
import LessonPlayer from './courses/lessonPlayer.jsx'
import Profile from './courses/profile.jsx'

// Admin Pages
import AdminDashboard from './admin/AdminDashboard.jsx'
import AdminCourses from './admin/AdminCourses.jsx'
import AdminLessons from './admin/AdminLessons.jsx'
import AdminStudents from './admin/AdminStudents.jsx'
import AdminOrders from './admin/AdminOrders.jsx'
import AdminEnrollments from './admin/AdminEnrollments.jsx'

export default function App() {
  const location = useLocation()

  const isAdminRoute = location.pathname.startsWith('/admin')

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant',
    })
  }, [location.pathname])

  return (
    <div className="min-h-screen flex flex-col">

      {!isAdminRoute && <MagicalParticles />}

      {!isAdminRoute && <Navbar />}

      <main className="flex-1">

        <Routes>

          {/* Main Website */}
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/services" element={<Services />} />
          <Route path="/portfolio" element={<Portfolio />} />

          {/* Courses */}
          <Route path="/courses" element={<Courses />} />
          <Route path="/courses/:slug" element={<CourseDetails />} />

          {/* Short Course URL */}
          <Route path="/course/AIvideo" element={<CourseDetails />} />

          {/* Authentication */}
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          {/* Student Pages */}
          <Route path="/my-learning" element={<MyLearning />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/learn/:slug" element={<LessonPlayer />} />

          {/* Blog */}
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<BlogDetail />} />

          {/* Other Pages */}
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/contact" element={<Contact />} />

          {/* Admin Routes */}
          <Route path="/admin">
            <Route index element={<AdminDashboard />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="courses" element={<AdminCourses />} />
            <Route path="lessons" element={<AdminLessons />} />
            <Route path="students" element={<AdminStudents />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="enrollments" element={<AdminEnrollments />} />
          </Route>

        </Routes>

      </main>

      {!isAdminRoute && <Footer />}

    </div>
  )
}
