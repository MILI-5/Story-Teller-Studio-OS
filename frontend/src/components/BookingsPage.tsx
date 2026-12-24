
import { useEffect, useMemo, useState } from 'react'
import { api } from '../lib/api'

type BookingStatus =
  | 'Confirmed'
  | 'Tentative'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled'

interface Client {
  id: number
  client_name: string
  phone?: string
  email?: string
}

interface Quotation {
  id: number
  quotation_number: string
  client_id: number
  title: string
  total_amount: number | string
  status: string
}

interface Booking {
  id: number
  booking_number: string
  client_id: number
  quotation_id: number | null
  title: string
  service_type: string
  event_date: string
  start_time: string | null
  end_time: string | null
  venue: string | null
  location: string | null
  total_amount: number | string
  advance_amount: number | string
  balance_amount: number | string
  status: BookingStatus
  notes: string | null
  created_at: string
  updated_at: string
}

interface BookingForm {
  client_id: string
  quotation_id: string
  title: string
  service_type: string
  event_date: string
  start_time: string
  end_time: string
  venue: string
  location: string
  total_amount: string
  advance_amount: string
  notes: string
}

const emptyForm: BookingForm = {
  client_id: '',
  quotation_id: '',
  title: '',
  service_type: 'Wedding Photography',
  event_date: '',
  start_time: '',
  end_time: '',
  venue: '',
  location: '',
  total_amount: '0',
  advance_amount: '0',
  notes: '',
}

const statuses: BookingStatus[] = [
  'Confirmed',
  'Tentative',
  'In Progress',
  'Completed',
  'Cancelled',
]

const formatCurrency = (value: number | string) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value || 0))

const formatDate = (value: string) =>
  value
    ? new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—'

const getErrorMessage = (error: any) =>
  error?.response?.data?.detail ||
  error?.message ||
  'Something went wrong. Please try again.'

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [quotations, setQuotations] = useState<Quotation[]>([])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  const [showForm, setShowForm] = useState(false)
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null)
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null)

  const [form, setForm] = useState<BookingForm>(emptyForm)
  const [error, setError] = useState('')

  const loadData = async () => {
    try {
      setLoading(true)

      const [bookingResponse, clientResponse, quotationResponse] =
        await Promise.all([
          api.get('/api/bookings/'),
          api.get('/api/clients/'),
          api.get('/api/quotations/'),
        ])

      setBookings(bookingResponse.data)
      setClients(clientResponse.data)
      setQuotations(quotationResponse.data)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const filteredBookings = useMemo(() => {
    const term = search.trim().toLowerCase()

    return bookings.filter((booking) => {
      const client = clients.find((item) => item.id === booking.client_id)

      const matchesSearch =
        !term ||
        booking.booking_number.toLowerCase().includes(term) ||
        booking.title.toLowerCase().includes(term) ||
        booking.service_type.toLowerCase().includes(term) ||
        (booking.venue || '').toLowerCase().includes(term) ||
        (client?.client_name || '').toLowerCase().includes(term)

      const matchesStatus =
        statusFilter === 'All' || booking.status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [bookings, clients, search, statusFilter])

  const totalBookings = bookings.length
  const confirmedBookings = bookings.filter(
    (booking) => booking.status === 'Confirmed',
  ).length
  const upcomingBookings = bookings.filter(
    (booking) =>
      ['Confirmed', 'Tentative'].includes(booking.status) &&
      booking.event_date >= new Date().toISOString().slice(0, 10),
  ).length

  const totalRevenue = bookings
    .filter((booking) => booking.status !== 'Cancelled')
    .reduce((sum, booking) => sum + Number(booking.total_amount || 0), 0)

  const totalBalance = bookings
    .filter((booking) => booking.status !== 'Cancelled')
    .reduce((sum, booking) => sum + Number(booking.balance_amount || 0), 0)

  const balance = Math.max(
    0,
    Number(form.total_amount || 0) - Number(form.advance_amount || 0),
  )

  const selectedClientQuotations = quotations.filter(
    (quotation) =>
      quotation.client_id === Number(form.client_id) &&
      quotation.status !== 'Rejected' &&
      quotation.status !== 'Expired',
  )

  const updateField = (
    field: keyof BookingForm,
    value: string,
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
      ...(field === 'client_id' ? { quotation_id: '' } : {}),
    }))
  }

  const openCreateForm = () => {
    setEditingBooking(null)
    setForm(emptyForm)
    setError('')
    setShowForm(true)
  }

  const openEditForm = (booking: Booking) => {
    setEditingBooking(booking)

    setForm({
      client_id: String(booking.client_id),
      quotation_id: booking.quotation_id
        ? String(booking.quotation_id)
        : '',
      title: booking.title,
      service_type: booking.service_type,
      event_date: booking.event_date,
      start_time: booking.start_time?.slice(0, 5) || '',
      end_time: booking.end_time?.slice(0, 5) || '',
      venue: booking.venue || '',
      location: booking.location || '',
      total_amount: String(booking.total_amount),
      advance_amount: String(booking.advance_amount),
      notes: booking.notes || '',
    })

    setError('')
    setShowForm(true)
  }

  const closeForm = () => {
    setShowForm(false)
    setEditingBooking(null)
    setForm(emptyForm)
    setError('')
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')

    if (!form.client_id) {
      setError('Please select a client.')
      return
    }

    if (!form.title.trim() || !form.event_date) {
      setError('Please enter the booking title and event date.')
      return
    }

    if (Number(form.advance_amount) > Number(form.total_amount)) {
      setError('Advance amount cannot exceed total amount.')
      return
    }

    if (
      form.start_time &&
      form.end_time &&
      form.end_time <= form.start_time
    ) {
      setError('End time must be later than start time.')
      return
    }

    const payload = {
      client_id: Number(form.client_id),
      quotation_id: form.quotation_id
        ? Number(form.quotation_id)
        : null,
      title: form.title.trim(),
      service_type: form.service_type,
      event_date: form.event_date,
      start_time: form.start_time || null,
      end_time: form.end_time || null,
      venue: form.venue || null,
      location: form.location || null,
      total_amount: Number(form.total_amount || 0),
      advance_amount: Number(form.advance_amount || 0),
      notes: form.notes || null,
    }

    try {
      setSaving(true)

      if (editingBooking) {
        await api.put(
          `/api/bookings/${editingBooking.id}`,
          payload,
        )
      } else {
        await api.post('/api/bookings/', payload)
      }

      closeForm()
      await loadData()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const changeStatus = async (
    booking: Booking,
    status: BookingStatus,
  ) => {
    try {
      setError('')

      await api.patch(`/api/bookings/${booking.id}/status`, {
        status,
      })

      await loadData()

      if (selectedBooking?.id === booking.id) {
        const response = await api.get(`/api/bookings/${booking.id}`)
        setSelectedBooking(response.data)
      }
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const deleteBooking = async (booking: Booking) => {
    if (booking.status !== 'Cancelled') {
      setError('Only cancelled bookings can be deleted.')
      return
    }

    if (!window.confirm(`Delete ${booking.booking_number}?`)) {
      return
    }

    try {
      await api.delete(`/api/bookings/${booking.id}`)
      setSelectedBooking(null)
      await loadData()
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const getClientName = (clientId: number) =>
    clients.find((client) => client.id === clientId)?.client_name ||
    'Unknown client'

  const getStatusClass = (status: BookingStatus) =>
    `booking-status booking-status-${status
      .toLowerCase()
      .replaceAll(' ', '-')}`

  return (
    <div className="page-content bookings-page">

      <div className="page-heading">
        <div>
          <p className="eyebrow">EVENT OPERATIONS</p>
          <h1>Bookings</h1>
          <p className="page-description">
            Manage confirmed events, schedules and client commitments.
          </p>
        </div>

        <button className="primary-button" onClick={openCreateForm}>
          + Create Booking
        </button>
      </div>

      {error && !showForm && (
        <div className="booking-alert">
          {String(error)}
          <button onClick={() => setError('')}>Dismiss</button>
        </div>
      )}

      <div className="booking-stats-grid">

        <article className="booking-stat-card">
          <p>Total bookings</p>
          <h2>{totalBookings}</h2>
          <span>All recorded events</span>
        </article>

        <article className="booking-stat-card">
          <p>Confirmed bookings</p>
          <h2>{confirmedBookings}</h2>
          <span>Confirmed events</span>
        </article>

        <article className="booking-stat-card">
          <p>Upcoming events</p>
          <h2>{upcomingBookings}</h2>
          <span>Confirmed and tentative</span>
        </article>

        <article className="booking-stat-card">
          <p>Booking value</p>
          <h2>{formatCurrency(totalRevenue)}</h2>
          <span>Excluding cancelled bookings</span>
        </article>

      </div>

      <div className="booking-financial-strip">
        <div>
          <span>Outstanding balance</span>
          <strong>{formatCurrency(totalBalance)}</strong>
        </div>

        <div>
          <span>Showing bookings</span>
          <strong>{filteredBookings.length}</strong>
        </div>
      </div>

      <section className="booking-table-panel">

        <div className="booking-toolbar">
          <div>
            <p className="eyebrow">STUDIO SCHEDULE</p>
            <h2>All bookings</h2>
          </div>

          <div className="booking-filters">
            <input
              type="text"
              placeholder="Search bookings..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="All">All statuses</option>
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="booking-empty-state">
            Loading bookings...
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="booking-empty-state">
            <h3>No bookings found</h3>
            <p>Create a booking or adjust your search filters.</p>
          </div>
        ) : (
          <div className="booking-table-wrapper">
            <table className="booking-table">
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Client</th>
                  <th>Event date</th>
                  <th>Service</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredBookings.map((booking) => (
                  <tr key={booking.id}>
                    <td>
                      <strong>{booking.booking_number}</strong>
                      <span>{booking.title}</span>
                    </td>

                    <td>{getClientName(booking.client_id)}</td>

                    <td>{formatDate(booking.event_date)}</td>

                    <td>{booking.service_type}</td>

                    <td>
                      <strong>
                        {formatCurrency(booking.total_amount)}
                      </strong>
                      <span>
                        Balance: {formatCurrency(booking.balance_amount)}
                      </span>
                    </td>

                    <td>
                      <span className={getStatusClass(booking.status)}>
                        {booking.status}
                      </span>
                    </td>

                    <td>
                      <div className="booking-actions">
                        <button
                          onClick={() => setSelectedBooking(booking)}
                        >
                          View
                        </button>

                        {!['Completed', 'Cancelled'].includes(
                          booking.status,
                        ) && (
                          <button onClick={() => openEditForm(booking)}>
                            Edit
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </section>

      {showForm && (
        <div className="booking-modal-backdrop">
          <div className="booking-modal">

            <div className="booking-modal-heading">
              <div>
                <p className="eyebrow">
                  {editingBooking ? 'UPDATE EVENT' : 'NEW EVENT'}
                </p>

                <h2>
                  {editingBooking ? 'Edit booking' : 'Create booking'}
                </h2>
              </div>

              <button onClick={closeForm}>✕</button>
            </div>

            {error && (
              <div className="booking-alert">
                {String(error)}
              </div>
            )}

            <form onSubmit={handleSubmit}>

              <div className="booking-form-grid">

                <label>
                  Client *
                  <select
                    required
                    value={form.client_id}
                    onChange={(event) =>
                      updateField('client_id', event.target.value)
                    }
                  >
                    <option value="">Select client</option>
                    {clients.map((client) => (
                      <option key={client.id} value={client.id}>
                        {client.client_name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Related quotation
                  <select
                    value={form.quotation_id}
                    onChange={(event) =>
                      updateField('quotation_id', event.target.value)
                    }
                    disabled={!form.client_id}
                  >
                    <option value="">No quotation linked</option>

                    {selectedClientQuotations.map((quotation) => (
                      <option key={quotation.id} value={quotation.id}>
                        {quotation.quotation_number} — {quotation.title}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="booking-form-full">
                  Booking title *
                  <input
                    required
                    value={form.title}
                    onChange={(event) =>
                      updateField('title', event.target.value)
                    }
                    placeholder="e.g. Premium Wedding Photography"
                  />
                </label>

                <label>
                  Service type *
                  <select
                    value={form.service_type}
                    onChange={(event) =>
                      updateField('service_type', event.target.value)
                    }
                  >
                    <option>Wedding Photography</option>
                    <option>Pre-Wedding Photography</option>
                    <option>Engagement Photography</option>
                    <option>Event Photography</option>
                    <option>Corporate Photography</option>
                    <option>Product Photography</option>
                    <option>Cinematic Videography</option>
                    <option>Other</option>
                  </select>
                </label>

                <label>
                  Event date *
                  <input
                    type="date"
                    required
                    value={form.event_date}
                    onChange={(event) =>
                      updateField('event_date', event.target.value)
                    }
                  />
                </label>

                <label>
                  Start time
                  <input
                    type="time"
                    value={form.start_time}
                    onChange={(event) =>
                      updateField('start_time', event.target.value)
                    }
                  />
                </label>

                <label>
                  End time
                  <input
                    type="time"
                    value={form.end_time}
                    onChange={(event) =>
                      updateField('end_time', event.target.value)
                    }
                  />
                </label>

                <label>
                  Venue
                  <input
                    value={form.venue}
                    onChange={(event) =>
                      updateField('venue', event.target.value)
                    }
                    placeholder="Event venue"
                  />
                </label>

                <label>
                  Location
                  <input
                    value={form.location}
                    onChange={(event) =>
                      updateField('location', event.target.value)
                    }
                    placeholder="City or area"
                  />
                </label>

                <label>
                  Total amount (₹) *
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.total_amount}
                    onChange={(event) =>
                      updateField('total_amount', event.target.value)
                    }
                  />
                </label>

                <label>
                  Advance received (₹) *
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.advance_amount}
                    onChange={(event) =>
                      updateField('advance_amount', event.target.value)
                    }
                  />
                </label>

                <div className="booking-balance-preview booking-form-full">
                  <span>Remaining balance</span>
                  <strong>{formatCurrency(balance)}</strong>
                </div>

                <label className="booking-form-full">
                  Notes
                  <textarea
                    rows={3}
                    value={form.notes}
                    onChange={(event) =>
                      updateField('notes', event.target.value)
                    }
                    placeholder="Additional event requirements..."
                  />
                </label>

              </div>

              <div className="booking-form-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving}
                >
                  {saving
                    ? 'Saving...'
                    : editingBooking
                      ? 'Save changes'
                      : 'Create booking'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {selectedBooking && (
        <div className="booking-modal-backdrop">
          <div className="booking-modal booking-details-modal">

            <div className="booking-modal-heading">
              <div>
                <p className="eyebrow">BOOKING DETAILS</p>
                <h2>{selectedBooking.booking_number}</h2>
              </div>

              <button onClick={() => setSelectedBooking(null)}>
                ✕
              </button>
            </div>

            <div className="booking-detail-title">
              <h3>{selectedBooking.title}</h3>
              <span className={getStatusClass(selectedBooking.status)}>
                {selectedBooking.status}
              </span>
            </div>

            <div className="booking-detail-grid">

              <div>
                <span>Client</span>
                <strong>
                  {getClientName(selectedBooking.client_id)}
                </strong>
              </div>

              <div>
                <span>Service</span>
                <strong>{selectedBooking.service_type}</strong>
              </div>

              <div>
                <span>Event date</span>
                <strong>{formatDate(selectedBooking.event_date)}</strong>
              </div>

              <div>
                <span>Schedule</span>
                <strong>
                  {selectedBooking.start_time || '—'}
                  {' – '}
                  {selectedBooking.end_time || '—'}
                </strong>
              </div>

              <div>
                <span>Venue</span>
                <strong>{selectedBooking.venue || '—'}</strong>
              </div>

              <div>
                <span>Location</span>
                <strong>{selectedBooking.location || '—'}</strong>
              </div>

              <div>
                <span>Total amount</span>
                <strong>
                  {formatCurrency(selectedBooking.total_amount)}
                </strong>
              </div>

              <div>
                <span>Advance received</span>
                <strong>
                  {formatCurrency(selectedBooking.advance_amount)}
                </strong>
              </div>

              <div>
                <span>Outstanding balance</span>
                <strong>
                  {formatCurrency(selectedBooking.balance_amount)}
                </strong>
              </div>

              <div className="booking-form-full">
                <span>Notes</span>
                <strong>{selectedBooking.notes || 'No additional notes.'}</strong>
              </div>

            </div>

            <div className="booking-detail-status-control">
              <label>
                Update booking status
                <select
                  value={selectedBooking.status}
                  onChange={(event) =>
                    changeStatus(
                      selectedBooking,
                      event.target.value as BookingStatus,
                    )
                  }
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="booking-form-actions">

              {selectedBooking.status === 'Cancelled' && (
                <button
                  className="danger-button"
                  onClick={() => deleteBooking(selectedBooking)}
                >
                  Delete booking
                </button>
              )}

              <button
                className="secondary-button"
                onClick={() => setSelectedBooking(null)}
              >
                Close
              </button>

              {!['Completed', 'Cancelled'].includes(
                selectedBooking.status,
              ) && (
                <button
                  className="primary-button"
                  onClick={() => {
                    const booking = selectedBooking
                    setSelectedBooking(null)
                    openEditForm(booking)
                  }}
                >
                  Edit booking
                </button>
              )}

            </div>

          </div>
        </div>
      )}

    </div>
  )
}
