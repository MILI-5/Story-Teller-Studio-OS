
import { useEffect, useMemo, useState } from 'react'
import { api } from '../lib/api'

interface Booking {
  id: number
  booking_number: string
  client_id: number
  title: string
  service_type: string
  event_date: string
  start_time?: string | null
  end_time?: string | null
  venue?: string | null
  location?: string | null
  status: string
  total_amount?: number | string
}

interface Project {
  id: number
  project_number: string
  client_id: number
  title: string
  project_type: string
  shoot_date?: string | null
  deadline?: string | null
  location?: string | null
  status: string
  priority: string
  progress_percentage: number
}

type CalendarEventType = 'booking' | 'shoot' | 'deadline'

interface CalendarEvent {
  id: string
  type: CalendarEventType
  title: string
  date: string
  status: string
  reference: string
  location?: string | null
  details: string
}

const weekdays = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]

function formatDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function parseDate(value: string): Date {
  return new Date(`${value}T00:00:00`)
}

function formatLongDate(value: string): string {
  return parseDate(value).toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function getMonthName(date: Date): string {
  return date.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  })
}

function getCalendarDays(date: Date): Date[] {
  const firstDay = new Date(
    date.getFullYear(),
    date.getMonth(),
    1
  )

  const lastDay = new Date(
    date.getFullYear(),
    date.getMonth() + 1,
    0
  )

  const mondayOffset = (firstDay.getDay() + 6) % 7

  const startDate = new Date(
    firstDay.getFullYear(),
    firstDay.getMonth(),
    firstDay.getDate() - mondayOffset
  )

  const totalDays = Math.ceil(
    (mondayOffset + lastDay.getDate()) / 7
  ) * 7

  return Array.from({ length: totalDays }, (_, index) => {
    return new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      startDate.getDate() + index
    )
  })
}

function CalendarPage() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [projects, setProjects] = useState<Project[]>([])

  const [currentMonth, setCurrentMonth] = useState(
    () => new Date()
  )

  const [selectedEvent, setSelectedEvent] =
    useState<CalendarEvent | null>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [activeFilter, setActiveFilter] = useState('All')

  useEffect(() => {
    loadCalendarData()
  }, [])

  async function loadCalendarData() {
    try {
      setLoading(true)
      setError('')

      const [bookingResponse, projectResponse] =
        await Promise.all([
          api.get('/api/bookings/'),
          api.get('/api/projects/'),
        ])

      setBookings(
        Array.isArray(bookingResponse.data)
          ? bookingResponse.data
          : []
      )

      setProjects(
        Array.isArray(projectResponse.data)
          ? projectResponse.data
          : []
      )
    } catch (err) {
      console.error('Calendar loading error:', err)

      setError(
        'Unable to load calendar information. Please check your backend connection and try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  const events = useMemo<CalendarEvent[]>(() => {
    const bookingEvents: CalendarEvent[] = bookings
      .filter(
        booking =>
          booking.event_date &&
          booking.status !== 'Cancelled'
      )
      .map(booking => ({
        id: `booking-${booking.id}`,
        type: 'booking',
        title: booking.title,
        date: booking.event_date,
        status: booking.status,
        reference: booking.booking_number,
        location: booking.venue || booking.location,
        details: booking.service_type,
      }))

    const projectEvents: CalendarEvent[] = []

    projects.forEach(project => {
      if (
        project.shoot_date &&
        project.status !== 'Cancelled'
      ) {
        projectEvents.push({
          id: `shoot-${project.id}`,
          type: 'shoot',
          title: project.title,
          date: project.shoot_date,
          status: project.status,
          reference: project.project_number,
          location: project.location,
          details: 'Project shoot date',
        })
      }

      if (
        project.deadline &&
        project.status !== 'Cancelled' &&
        project.status !== 'Completed'
      ) {
        projectEvents.push({
          id: `deadline-${project.id}`,
          type: 'deadline',
          title: project.title,
          date: project.deadline,
          status: project.status,
          reference: project.project_number,
          location: project.location,
          details: 'Project delivery deadline',
        })
      }
    })

    return [...bookingEvents, ...projectEvents].sort(
      (a, b) => a.date.localeCompare(b.date)
    )
  }, [bookings, projects])

  const filteredEvents = useMemo(() => {
    if (activeFilter === 'All') {
      return events
    }

    return events.filter(
      event => event.type === activeFilter.toLowerCase()
    )
  }, [events, activeFilter])

  const calendarDays = useMemo(
    () => getCalendarDays(currentMonth),
    [currentMonth]
  )

  const today = formatDate(new Date())

  const monthEvents = filteredEvents.filter(event => {
    const eventDate = parseDate(event.date)

    return (
      eventDate.getMonth() === currentMonth.getMonth() &&
      eventDate.getFullYear() === currentMonth.getFullYear()
    )
  })

  const bookingsThisMonth = monthEvents.filter(
    event => event.type === 'booking'
  ).length

  const shootsThisMonth = monthEvents.filter(
    event => event.type === 'shoot'
  ).length

  const deadlinesThisMonth = monthEvents.filter(
    event => event.type === 'deadline'
  ).length

  function changeMonth(direction: number) {
    setCurrentMonth(previous => {
      return new Date(
        previous.getFullYear(),
        previous.getMonth() + direction,
        1
      )
    })
  }

  function goToToday() {
    setCurrentMonth(new Date())
  }

  function getEventsForDay(date: Date) {
    const dateString = formatDate(date)

    return filteredEvents.filter(
      event => event.date === dateString
    )
  }

  function getEventClass(type: CalendarEventType) {
    if (type === 'booking') return 'booking-event'
    if (type === 'shoot') return 'shoot-event'
    return 'deadline-event'
  }

  if (loading) {
    return (
      <div className="calendar-page">
        <div className="calendar-loading">
          Loading studio calendar...
        </div>
      </div>
    )
  }

  return (
    <div className="calendar-page">

      {/* PAGE HEADER */}
      <div className="calendar-header">
        <div>
          <p className="eyebrow">STUDIO SCHEDULING</p>

          <h1>Studio Calendar</h1>

          <p className="calendar-subtitle">
            Manage bookings, photography shoots and project deadlines.
          </p>
        </div>

        <button
          className="calendar-today-button"
          onClick={goToToday}
        >
          Today
        </button>
      </div>

      {error && (
        <div className="calendar-error">
          {error}

          <button onClick={loadCalendarData}>
            Retry
          </button>
        </div>
      )}

      {!error && (
        <>
          {/* SUMMARY CARDS */}
          <section className="calendar-stats-grid">

            <article className="calendar-stat-card">
              <span>Bookings this month</span>
              <strong>{bookingsThisMonth}</strong>
              <small>Confirmed and tentative events</small>
            </article>

            <article className="calendar-stat-card">
              <span>Scheduled shoots</span>
              <strong>{shootsThisMonth}</strong>
              <small>Project photography dates</small>
            </article>

            <article className="calendar-stat-card">
              <span>Project deadlines</span>
              <strong>{deadlinesThisMonth}</strong>
              <small>Upcoming delivery targets</small>
            </article>

            <article className="calendar-stat-card">
              <span>Total events</span>
              <strong>{monthEvents.length}</strong>
              <small>Events scheduled this month</small>
            </article>

          </section>

          {/* CALENDAR PANEL */}
          <section className="calendar-main-panel">

            <div className="calendar-toolbar">

              <div className="calendar-month-navigation">

                <button
                  className="calendar-nav-button"
                  onClick={() => changeMonth(-1)}
                  aria-label="Previous month"
                >
                  &#8249;
                </button>

                <h2>{getMonthName(currentMonth)}</h2>

                <button
                  className="calendar-nav-button"
                  onClick={() => changeMonth(1)}
                  aria-label="Next month"
                >
                  &#8250;
                </button>

              </div>

              <div className="calendar-filters">

                {['All', 'Booking', 'Shoot', 'Deadline'].map(
                  filter => (
                    <button
                      key={filter}
                      className={
                        activeFilter === filter
                          ? 'calendar-filter active'
                          : 'calendar-filter'
                      }
                      onClick={() => setActiveFilter(filter)}
                    >
                      {filter}
                    </button>
                  )
                )}

              </div>

            </div>

            {/* LEGEND */}
            <div className="calendar-legend">

              <span>
                <i className="legend-dot booking-dot" />
                Bookings
              </span>

              <span>
                <i className="legend-dot shoot-dot" />
                Shoots
              </span>

              <span>
                <i className="legend-dot deadline-dot" />
                Deadlines
              </span>

            </div>

            {/* WEEKDAY HEADINGS */}
            <div className="calendar-grid">

              {weekdays.map(day => (
                <div
                  key={day}
                  className="calendar-weekday"
                >
                  {day}
                </div>
              ))}

              {/* DATE CELLS */}
              {calendarDays.map(date => {
                const dateString = formatDate(date)

                const dayEvents = getEventsForDay(date)

                const isCurrentMonth =
                  date.getMonth() === currentMonth.getMonth()

                const isToday = dateString === today

                return (
                  <div
                    key={dateString}
                    className={[
                      'calendar-day',
                      !isCurrentMonth ? 'outside-month' : '',
                      isToday ? 'today' : '',
                    ].join(' ')}
                  >

                    <div className="calendar-day-number">
                      {date.getDate()}
                    </div>

                    <div className="calendar-day-events">

                      {dayEvents.slice(0, 3).map(event => (
                        <button
                          key={event.id}
                          className={`calendar-event ${getEventClass(event.type)}`}
                          title={`${event.title} - ${event.details}`}
                          onClick={() => setSelectedEvent(event)}
                        >
                          {event.title}
                        </button>
                      ))}

                      {dayEvents.length > 3 && (
                        <span className="calendar-more-events">
                          +{dayEvents.length - 3} more
                        </span>
                      )}

                    </div>

                  </div>
                )
              })}

            </div>

            {filteredEvents.length === 0 && (
              <div className="calendar-empty">
                No calendar events found.
              </div>
            )}

          </section>

          {/* UPCOMING EVENTS */}
          <section className="calendar-upcoming-panel">

            <div className="calendar-section-heading">
              <div>
                <p className="eyebrow">STUDIO SCHEDULE</p>
                <h2>Upcoming events</h2>
              </div>

              <span>{filteredEvents.length} events</span>
            </div>

            {filteredEvents
              .filter(event => event.date >= today)
              .slice(0, 8)
              .map(event => (
                <button
                  key={event.id}
                  className="calendar-upcoming-item"
                  onClick={() => setSelectedEvent(event)}
                >

                  <div className="calendar-upcoming-date">
                    <strong>
                      {parseDate(event.date).getDate()}
                    </strong>

                    <span>
                      {parseDate(event.date).toLocaleDateString(
                        'en-IN',
                        { month: 'short' }
                      )}
                    </span>
                  </div>

                  <div className="calendar-upcoming-info">
                    <strong>{event.title}</strong>

                    <span>
                      {event.reference} · {event.details}
                    </span>
                  </div>

                  <span
                    className={`calendar-upcoming-type ${getEventClass(event.type)}`}
                  >
                    {event.type}
                  </span>

                </button>
              ))}

            {filteredEvents.filter(
              event => event.date >= today
            ).length === 0 && (
              <div className="calendar-empty">
                No upcoming events.
              </div>
            )}

          </section>
        </>
      )}

      {/* EVENT DETAILS MODAL */}
      {selectedEvent && (
        <div
          className="calendar-modal-backdrop"
          onClick={() => setSelectedEvent(null)}
        >

          <div
            className="calendar-event-modal"
            onClick={event => event.stopPropagation()}
          >

            <div className="calendar-modal-header">

              <div>
                <p className="eyebrow">EVENT DETAILS</p>
                <h2>{selectedEvent.title}</h2>
              </div>

              <button
                className="calendar-modal-close"
                onClick={() => setSelectedEvent(null)}
                aria-label="Close event details"
              >
                ×
              </button>

            </div>

            <div className="calendar-event-details">

              <div>
                <span>Event type</span>
                <strong>{selectedEvent.type}</strong>
              </div>

              <div>
                <span>Reference number</span>
                <strong>{selectedEvent.reference}</strong>
              </div>

              <div>
                <span>Date</span>
                <strong>
                  {formatLongDate(selectedEvent.date)}
                </strong>
              </div>

              <div>
                <span>Status</span>
                <strong>{selectedEvent.status}</strong>
              </div>

              <div>
                <span>Details</span>
                <strong>{selectedEvent.details}</strong>
              </div>

              <div>
                <span>Location</span>
                <strong>
                  {selectedEvent.location || 'Not specified'}
                </strong>
              </div>

            </div>

            <div className="calendar-modal-actions">
              <button
                onClick={() => setSelectedEvent(null)}
              >
                Close
              </button>
            </div>

          </div>

        </div>
      )}

    </div>
  )
}

export default CalendarPage
