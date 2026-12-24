import { useEffect, useState } from 'react'
import {
  Bell,
  ChevronRight,
  Plus,
  Search,
  ChevronRight as ArrowRight,
} from 'lucide-react'

import Sidebar from './components/Sidebar'
import StatCard from './components/StatCard'
import EnquiriesPage from './components/EnquiriesPage'
import ClientsPage from './components/ClientsPage'
import QuotationsPage from './components/QuotationsPage'
import BookingsPage from './components/BookingsPage'
import ProjectsPage from './components/ProjectsPage'
import CalendarPage from './components/CalendarPage'
import TeamPage from './components/TeamPage'
import EditingPage from './components/EditingPage'
import GalleriesPage from './components/GalleriesPage'
import SettingsPage from './components/SettingsPage'
import FinancePage from './components/FinancePage'
import CommercialPage from './components/CommercialPage'
import ApprovalsPage from './components/ApprovalsPage'
import DeliveriesPage from './components/DeliveriesPage'
import ClientGalleryPortal from './components/ClientGalleryPortal'
import LoginPage from './components/LoginPage'

import { api } from './lib/api'
import type { ModuleId } from './types'

const pageNames: Record<ModuleId, string> = {
  dashboard: 'Studio overview',
  enquiries: 'Enquiry management',
  clients: 'Client directory',
  quotations: 'Quotations',
  bookings: 'Bookings',
  projects: 'Project management',
  calendar: 'Shoot calendar',
  team: 'Team management',
  editing: 'Editing & production',
  galleries: 'Client galleries',
  approvals: 'Client approvals',
  commercial: 'Commercial projects',
  deliveries: 'Final deliveries',
  finance: 'Finance & reports',
  settings: 'Studio settings',
}


interface DashboardBooking {
  id: number
  client_id: number
  title: string
  event_date: string
  location?: string | null
  total_amount: number | string
  balance_amount: number | string
  status: string
}

interface DashboardProject {
  id: number
  client_id: number
  title: string
  status: string
  progress_percentage: number
  deadline?: string | null
}

interface DashboardEnquiry {
  id: number
  client_name: string
  service_type: string
  event_date?: string | null
  location?: string | null
  status: string
}

interface DashboardDelivery {
  id: number
  client_id: number
  project_id: number
  title: string
  status: string
  delivery_date?: string | null
}

interface DashboardGallery {
  id: number
  client_id: number
  title: string
  status: string
  cover_image_url?: string | null
}

export default function App() {
  const [active, setActive] = useState<ModuleId>('dashboard')
  const [isAuthenticated, setIsAuthenticated] = useState(() => sessionStorage.getItem('studio-demo-auth') === 'true')

  const [dashboardBookings, setDashboardBookings] = useState<DashboardBooking[]>([])
  const [dashboardProjects, setDashboardProjects] = useState<DashboardProject[]>([])
  const [dashboardEnquiries, setDashboardEnquiries] = useState<DashboardEnquiry[]>([])
  const [dashboardDeliveries, setDashboardDeliveries] = useState<DashboardDelivery[]>([])
  const [dashboardGalleries, setDashboardGalleries] = useState<DashboardGallery[]>([])
  const [dashboardLoading, setDashboardLoading] = useState(true)

  const [apiStatus, setApiStatus] = useState<
    'checking' | 'online' | 'offline'
  >('checking')

  useEffect(() => {
    api.get('/health')
      .then(() => setApiStatus('online'))
      .catch(() => setApiStatus('offline'))
  }, [])
  useEffect(() => {
    const loadDashboardData = async () => {
      const results = await Promise.allSettled([
        api.get('/api/bookings/'),
        api.get('/api/projects/'),
        api.get('/api/enquiries/'),
        api.get('/api/deliveries/'),
        api.get('/api/galleries/'),
      ])

      const getRows = (result: PromiseSettledResult<any>) => {
        if (result.status !== 'fulfilled') return []
        const data = result.value?.data
        if (Array.isArray(data)) return data
        if (Array.isArray(data?.items)) return data.items
        if (Array.isArray(data?.data)) return data.data
        return []
      }

      setDashboardBookings(getRows(results[0]) as DashboardBooking[])
      setDashboardProjects(getRows(results[1]) as DashboardProject[])
      setDashboardEnquiries(getRows(results[2]) as DashboardEnquiry[])
      setDashboardDeliveries(getRows(results[3]) as DashboardDelivery[])
      setDashboardGalleries(getRows(results[4]) as DashboardGallery[])
      setDashboardLoading(false)
    }

    loadDashboardData().catch((error) => {
      console.error('Dashboard data loading failed:', error)
      setDashboardLoading(false)
    })
  }, [])

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount)

  const totalRevenue = dashboardBookings.reduce(
    (sum, booking) => sum + Number(booking.total_amount || 0), 0
  )

  const outstandingAmount = dashboardBookings.reduce(
    (sum, booking) => sum + Number(booking.balance_amount || 0), 0
  )

  const confirmedBookings = dashboardBookings.filter(
    booking => booking.status?.toLowerCase() === 'confirmed'
  ).length

  const activeProjects = dashboardProjects.filter(
    project => !['completed', 'cancelled'].includes(project.status?.toLowerCase())
  ).length

  const pendingApprovals =
    dashboardDeliveries.filter(delivery =>
      /pending|approval/i.test(delivery.status || '')
    ).length +
    dashboardGalleries.filter(gallery =>
      /pending|approval/i.test(gallery.status || '')
    ).length

  const recentEnquiries = [...dashboardEnquiries]
    .sort((a, b) => b.id - a.id)
    .slice(0, 5)

  const todayLabel = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date()).toUpperCase()
  // CLIENT GALLERY PORTAL
  // A gallery token in the URL opens the client-facing gallery.
  const galleryToken = new URLSearchParams(
    window.location.search,
  ).get('gallery')

  if (galleryToken) {
    return <ClientGalleryPortal shareToken={galleryToken} />
  }

  if (!isAuthenticated) {
    return (
      <LoginPage
        onLogin={() => {
          sessionStorage.setItem('studio-demo-auth', 'true')
          setIsAuthenticated(true)
        }}
      />
    )
  }

  return (
    <div className="app-shell">

      {/* SIDEBAR */}
      <Sidebar
        active={active}
        onNavigate={setActive}
        onLogout={() => { sessionStorage.removeItem("studio-demo-auth"); setIsAuthenticated(false) }}
      />

      {/* MAIN CONTENT */}
      <main className="main-panel">

        {/* TOP NAVIGATION */}
        <header className="topbar">

          <div className="breadcrumb">
            STUDIO OS
            <ChevronRight size={13} />
            <span>{pageNames[active]}</span>
          </div>

          <div className="topbar-actions">

            <div className={`api-indicator ${apiStatus}`}>
              <span />
              API {apiStatus}
            </div>

            <button
              className="icon-button"
              aria-label="Search"
            >
              <Search size={17} />
            </button>

            <button
              className="icon-button notification-button"
              aria-label="Notifications"
            >
              <Bell size={17} />
              <i />
            </button>

            <div className="avatar small">RD</div>

          </div>
        </header>

        {/* DASHBOARD */}
        {active === 'dashboard' && (
          <div className="page-content dashboard-page">

            <div className="page-heading">
              <div>
                <p className="eyebrow">{todayLabel}</p>
                <h1>Welcome back, <em>Rohan.</em></h1>
                <p className="page-subtitle">
                  Your studio at a glance. Here's what needs your attention today.
                </p>
              </div>
              <button className="primary-button" onClick={() => setActive('enquiries')}>
                <Plus size={15} /> New enquiry
              </button>
            </div>

            <section className="dashboard-hero">
              <div className="dashboard-hero-copy">
                <span className="hero-kicker">STORY TELLER PHOTOGRAPHY</span>
                <h2>Every moment.<br /><em>Beautifully told.</em></h2>
                <p>One workspace for your enquiries, bookings, projects and client memories.</p>
                <button className="hero-button" onClick={() => setActive('projects')}>
                  Explore your projects <ArrowRight size={15} />
                </button>
              </div>
              <div className="dashboard-hero-caption">
                <span>THE ART OF PRESERVING MOMENTS</span>
              </div>
            </section>

            <section className="stats-grid dashboard-stats">
              <StatCard
                label="Total enquiries"
                value={dashboardLoading ? '—' : String(dashboardEnquiries.length)}
                note="Enquiries in your workspace"
              />
              <StatCard
                label="Confirmed bookings"
                value={dashboardLoading ? '—' : String(confirmedBookings)}
                note="Successfully confirmed"
              />
              <StatCard
                label="Active projects"
                value={dashboardLoading ? '—' : String(activeProjects)}
                note="Currently in progress"
              />
              <StatCard
                label="Pending approvals"
                value={dashboardLoading ? '—' : String(pendingApprovals)}
                note="Awaiting review"
              />
            </section>

            <section className="dashboard-grid dashboard-finance-grid">
              <article className="panel finance-panel">
                <div className="panel-heading">
                  <div>
                    <p className="eyebrow">BOOKING OVERVIEW</p>
                    <h2>Studio finances</h2>
                  </div>
                  <span className="period-chip">ALL BOOKINGS</span>
                </div>
                <div className="finance-metrics">
                  <div>
                    <span className="finance-label">Total booking value</span>
                    <strong>{dashboardLoading ? '—' : formatCurrency(totalRevenue)}</strong>
                  </div>
                  <div>
                    <span className="finance-label">Outstanding balance</span>
                    <strong className="outstanding-value">
                      {dashboardLoading ? '—' : formatCurrency(outstandingAmount)}
                    </strong>
                  </div>
                </div>
                <div className="finance-footnote">
                  Calculated from {dashboardBookings.length} booking records.
                </div>
              </article>

              <article className="panel studio-pulse">
                <div className="panel-heading">
                  <div>
                    <p className="eyebrow">WORKSPACE STATUS</p>
                    <h2>Your studio pulse</h2>
                  </div>
                  <span className={`live-label ${apiStatus}`}>
                    {apiStatus === 'online' ? 'CONNECTED' : apiStatus.toUpperCase()}
                  </span>
                </div>
                <div className="pulse-list">
                  <div><span>Bookings</span><strong>{dashboardBookings.length}</strong></div>
                  <div><span>Projects</span><strong>{dashboardProjects.length}</strong></div>
                  <div><span>Client galleries</span><strong>{dashboardGalleries.length}</strong></div>
                  <div><span>Deliveries</span><strong>{dashboardDeliveries.length}</strong></div>
                </div>
              </article>
            </section>

            <section className="panel enquiries-panel dashboard-enquiries">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">CLIENT RELATIONSHIPS</p>
                  <h2>Recent enquiries</h2>
                </div>
                <button className="text-button" onClick={() => setActive('enquiries')}>
                  View all enquiries <ArrowRight size={14} />
                </button>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>CLIENT</th>
                      <th>SERVICE</th>
                      <th>LOCATION</th>
                      <th>EVENT DATE</th>
                      <th>STATUS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboardLoading ? (
                      <tr><td colSpan={5} className="dashboard-empty">Loading enquiries...</td></tr>
                    ) : recentEnquiries.length === 0 ? (
                      <tr><td colSpan={5} className="dashboard-empty">
                        No enquiries yet. New client enquiries will appear here.
                      </td></tr>
                    ) : recentEnquiries.map(item => (
                      <tr key={item.id}>
                        <td className="client-name">{item.client_name}</td>
                        <td>{item.service_type || '—'}</td>
                        <td>{item.location || '—'}</td>
                        <td>{item.event_date
                          ? new Date(item.event_date).toLocaleDateString('en-IN')
                          : '—'}</td>
                        <td>
                          <span className={`status status-${(item.status || 'new')
                            .toLowerCase().replaceAll(' ', '-')}`}>
                            {item.status || 'New'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

          </div>
        )}
        {/* ENQUIRIES MODULE */}
        {active === 'enquiries' && (
          <div className="page-content">
            <EnquiriesPage />
          </div>
        )}

        {/* CLIENTS MODULE */}
        {active === 'clients' && (
          <div className="page-content">
            <ClientsPage />
          </div>
        )}

        {/* QUOTATIONS MODULE */}
        {active === 'quotations' && (
          <div className="page-content">
            <QuotationsPage />
          </div>
        )}

        {/* BOOKINGS MODULE */}
        {active === 'bookings' && (
          <div className="page-content">
            <BookingsPage />
          </div>
        )}

        {/* PROJECTS MODULE */}
        {active === 'projects' && (
          <div className="page-content">
            <ProjectsPage />
          </div>
        )}

        {/* CALENDAR MODULE */}
        {active === 'calendar' && (
          <div className="page-content">
            <CalendarPage />
          </div>
        )}

        {/* TEAM MANAGEMENT MODULE */}
        {active === 'team' && (
          <div className="page-content">
            <TeamPage />
          </div>
        )}

        {/* EDITING WORKFLOW MODULE */}
        {active === 'editing' && (
          <div className="page-content">
            <EditingPage />
          </div>
        )}

        {/* CLIENT GALLERIES MODULE */}
        {active === 'galleries' && (
          <div className="page-content">
            <GalleriesPage />
          </div>
        )}

        {/* CLIENT APPROVALS MODULE */}
        {active === 'approvals' && (
          <div className="page-content">
            <ApprovalsPage />
          </div>
        )}

        {/* STUDIO SETTINGS MODULE */}
        {active === 'settings' && (
          <SettingsPage />
        )}

        {/* FINANCE & REPORTS MODULE */}
        {active === 'finance' && (
          <FinancePage />
        )}

        {/* CLIENT DELIVERIES MODULE */}
        {active === 'deliveries' && (
          <div className="page-content">
            <DeliveriesPage />
          </div>
        )}

        {/* COMMERCIAL MODULE */}
        {active === 'commercial' && (
          <CommercialPage />
        )}

        {/* OTHER MODULES */}
        {active !== 'dashboard' &&
          active !== 'enquiries' &&
          active !== 'clients' &&
          active !== 'quotations' &&
          active !== 'bookings' &&
          active !== 'projects' &&
          active !== 'calendar' &&
          active !== 'team' &&
          active !== 'editing' &&
          active !== 'galleries' &&
          active !== 'approvals' &&
          active !== 'deliveries' &&
          active !== 'settings' &&
          active !== 'finance' &&
          active !== 'commercial' && (

            <div className="page-content placeholder-page">

              <p className="eyebrow">
                STORY TELLER Â· STUDIO OS
              </p>

              <h1>{pageNames[active]}</h1>

              <p className="page-subtitle">
                This workspace is part of the implementation roadmap.
                The module will be built and connected to the API
                in the next development steps.
              </p>

              <div className="panel module-placeholder">

                <h2>{pageNames[active]}</h2>

                <p>
                  Module scaffold ready. We will implement
                  this workflow next.
                </p>

                <span className="period-chip">
                  DEVELOPMENT IN PROGRESS
                </span>

              </div>

            </div>

          )}

      </main>

    </div>
  )
}










