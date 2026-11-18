
import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'

import {
  Home as HomeIcon,
  ChevronDown,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  UserRound,
  Sparkles,
} from 'lucide-react'

import logo from '../assets/logo.png'
import InteractiveBrandText from './InteractiveBrandText'

const links = [
  { to: '/', label: 'Home' },
  { to: '/services', label: 'Services' },
  { to: '/courses', label: 'Courses' },
  { to: '/portfolio', label: 'Portfolio' },
  { to: '/blog', label: 'Blog' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/contact', label: 'Contact' },
  { to: '/about', label: 'About' },
]

export default function Navbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const profileRef = useRef(null)

  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [profileOpen, setProfileOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const isAdmin =
    String(user?.role || '').toLowerCase() === 'admin'

  const isStudent =
    String(user?.role || '').toLowerCase() === 'student'

  const isPaymentPage =
    new URLSearchParams(location.search).get('type') === 'payment'

  // Check login session without hiding account buttons
  useEffect(() => {
    let isMounted = true

    const checkUser = async () => {
      try {
        const response = await fetch('/api/auth/me.php', {
          method: 'GET',
          credentials: 'include',
          cache: 'no-store',
        })

        const data = await response.json()

        if (!isMounted) return

        if (response.ok && data.success && data.user) {
          setUser(data.user)
        } else if (response.status === 401) {
          setUser(null)
        }
      } catch (error) {
        console.error('Session check error:', error)

        // Preserve the existing user state on temporary network errors.
      } finally {
        if (isMounted) {
          setAuthLoading(false)
        }
      }
    }

    // Do not reset authLoading on every route change.
    // This prevents Login/Get Started from disappearing.
    checkUser()

    return () => {
      isMounted = false
    }
  }, [location.pathname])

  // Close dropdown when navigating to another page
  useEffect(() => {
    setProfileOpen(false)
  }, [location.pathname])

  // Close dropdown outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setProfileOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('touchstart', handleClickOutside)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('touchstart', handleClickOutside)
    }
  }, [])

  const isActive = (to) => {
    if (to === '/') return location.pathname === '/'
    return location.pathname === to
  }

  const getLinkClass = (to) => {
    const active =
      isActive(to) && !(to === '/contact' && isPaymentPage)

    return active
      ? 'text-white font-semibold'
      : 'text-white/60 hover:text-white'
  }

  // Logout
  const handleLogout = async () => {
    if (loggingOut) return

    setLoggingOut(true)

    try {
      const response = await fetch('/api/auth/logout.php', {
        method: 'POST',
        credentials: 'include',
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Logout failed')
      }

      setUser(null)
      setProfileOpen(false)

      navigate('/', { replace: true })
    } catch (error) {
      alert(error.message || 'Unable to logout')
    } finally {
      setLoggingOut(false)
    }
  }

  const initials =
    user?.name?.trim()?.charAt(0)?.toUpperCase() || 'U'

  return (
    <header
      ref={profileRef}
      className="sticky top-0 z-50 border-b border-white/[0.06] bg-[#080914]/85 text-white shadow-[0_8px_35px_rgba(0,0,0,0.25)] backdrop-blur-2xl"
    >
      {/* TOP NAVBAR */}

      <div className="container-x">
        <div className="flex min-h-[72px] items-center justify-between gap-3 lg:min-h-[82px]">

          {/* BRAND LOGO */}

          <NavLink
            to="/"
            aria-label="NGAnimationCR Academy Home"
            className="group flex min-w-0 shrink-0 items-center gap-3"
          >
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-400/20 bg-gradient-to-br from-violet-500/20 to-sky-500/10 shadow-[0_0_25px_rgba(128,103,255,0.12)] transition duration-300 group-hover:scale-105 group-hover:border-violet-400/50 sm:h-11 sm:w-11">
              <img
                src={logo}
                alt="NGAnimationCR Logo"
                className="h-8 w-8 object-contain sm:h-9 sm:w-9"
              />

              <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-[#080914] bg-emerald-400" />
            </div>

            <div className="flex min-w-0 flex-col">
              <span className="truncate font-display text-sm font-bold tracking-tight text-white sm:text-base lg:text-lg">
                <InteractiveBrandText />
              </span>

              <span className="flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.22em] text-violet-300 sm:text-[10px]">
                <Sparkles size={10} />
                Creative Academy
              </span>
            </div>
          </NavLink>

          {/* DESKTOP NAVIGATION */}

          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-3 lg:flex xl:gap-5"
          >
            {links.map((link) => {
              const active =
                isActive(link.to) &&
                !(link.to === '/contact' && isPaymentPage)

              return (
                <NavLink
                  key={link.to}
                  to={link.to}
                  aria-current={active ? 'page' : undefined}
                  className={() =>
                    `group relative flex h-[82px] shrink-0 items-center text-[13px] font-medium transition-colors duration-300 xl:text-sm ${getLinkClass(link.to)}`
                  }
                >
                  {link.label}

                  <span
                    className={`absolute bottom-[21px] left-0 h-[2px] rounded-full bg-gradient-to-r from-violet-400 to-sky-400 transition-all duration-300 ${
                      active
                        ? 'w-full opacity-100'
                        : 'w-0 opacity-0 group-hover:w-full group-hover:opacity-100'
                    }`}
                  />
                </NavLink>
              )
            })}
          </nav>

          {/* ACCOUNT SECTION */}

          <div className="relative flex shrink-0 items-center gap-2 sm:gap-3">

            {/* LOGGED OUT */}

            {!authLoading && !user && (
              <>
                <NavLink
                  to="/login"
                  className="rounded-full px-3 py-2 text-xs font-semibold text-white/75 transition duration-300 hover:bg-white/5 hover:text-white sm:px-4 sm:text-sm"
                >
                  Login
                </NavLink>

                <NavLink
                  to="/register"
                  className="group relative overflow-hidden rounded-full bg-gradient-to-r from-violet-600 to-sky-500 px-4 py-2.5 text-xs font-bold text-white shadow-[0_5px_20px_rgba(128,103,255,0.25)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_8px_30px_rgba(128,103,255,0.4)] sm:px-5 sm:text-sm"
                >
                  <span className="relative z-10 flex items-center gap-1.5">
                    Get Started
                    <Sparkles size={13} />
                  </span>
                </NavLink>
              </>
            )}

            {/* LOGGED IN */}

            {!authLoading && user && (
              <>
                <button
                  type="button"
                  onClick={() => setProfileOpen((prev) => !prev)}
                  aria-expanded={profileOpen}
                  aria-label="Open profile menu"
                  className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] p-1.5 pr-2.5 transition duration-300 hover:border-violet-400/50 hover:bg-violet-500/10 sm:pr-3"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 via-purple-600 to-sky-500 text-sm font-bold text-white shadow-lg">
                    {initials}
                  </span>

                  <span className="hidden max-w-[100px] truncate text-sm font-semibold text-white sm:block">
                    {user.name}
                  </span>

                  <ChevronDown
                    size={15}
                    className={`text-white/60 transition-transform duration-300 ${
                      profileOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {/* PROFILE DROPDOWN */}

                {profileOpen && (
                  <div className="absolute right-0 top-full z-[100] mt-3 w-64 overflow-hidden rounded-2xl border border-white/10 bg-[#111326]/95 shadow-[0_20px_60px_rgba(0,0,0,0.55)] backdrop-blur-2xl animate-fade-up">

                    <div className="border-b border-white/10 bg-gradient-to-br from-violet-500/10 to-sky-500/5 px-4 py-5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-sky-500 text-base font-bold">
                          {initials}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-white">
                            {user.name}
                          </p>

                          <p className="mt-1 truncate text-xs text-white/50">
                            {user.email}
                          </p>
                        </div>
                      </div>

                      <span className="mt-3 inline-flex rounded-full border border-violet-400/20 bg-violet-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-violet-300">
                        {user.role}
                      </span>
                    </div>

                    <div className="space-y-1 p-2">
                      <NavLink
                        to="/profile"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-white/70 transition hover:bg-white/[0.07] hover:text-white"
                      >
                        <UserRound size={18} />
                        My Profile
                      </NavLink>

                      {isStudent && (
                        <NavLink
                          to="/my-learning"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-white/70 transition hover:bg-white/[0.07] hover:text-white"
                        >
                          <GraduationCap size={18} />
                          My Learning
                        </NavLink>
                      )}

                      {isAdmin && (
                        <NavLink
                          to="/admin/dashboard"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-violet-300 transition hover:bg-violet-500/10 hover:text-violet-200"
                        >
                          <LayoutDashboard size={18} />
                          Admin Dashboard
                        </NavLink>
                      )}

                      <div className="my-1 border-t border-white/[0.07]" />

                      <button
                        type="button"
                        onClick={handleLogout}
                        disabled={loggingOut}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-red-400 transition hover:bg-red-500/10 disabled:opacity-50"
                      >
                        <LogOut size={18} />
                        {loggingOut ? 'Logging out...' : 'Logout'}
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* INITIAL AUTH LOADING */}

            {authLoading && (
              <div className="h-10 w-10 animate-pulse rounded-full border border-white/10 bg-white/10" />
            )}
          </div>
        </div>
      </div>

      {/* MOBILE NAVIGATION */}

      <nav
        aria-label="Mobile navigation"
        className="border-t border-white/[0.06] bg-white/[0.015] lg:hidden"
      >
        <div className="scrollbar-hide flex h-12 items-center gap-6 overflow-x-auto px-5 sm:gap-8">
          {links.map((link) => {
            const active =
              isActive(link.to) &&
              !(link.to === '/contact' && isPaymentPage)

            return (
              <NavLink
                key={link.to}
                to={link.to}
                aria-current={active ? 'page' : undefined}
                className={() =>
                  `relative flex h-full shrink-0 items-center text-xs font-medium transition-colors duration-300 sm:text-sm ${getLinkClass(link.to)}`
                }
              >
                {link.to === '/' ? (
                  <HomeIcon size={18} strokeWidth={2} />
                ) : (
                  link.label
                )}

                <span
                  className={`absolute bottom-0 left-0 h-[2px] rounded-full bg-gradient-to-r from-violet-400 to-sky-400 transition-all duration-300 ${
                    active
                      ? 'w-full opacity-100'
                      : 'w-0 opacity-0'
                  }`}
                />
              </NavLink>
            )
          })}
        </div>
      </nav>
    </header>
  )
}
