
import { useEffect, useMemo, useState } from 'react'
import {
  BriefcaseBusiness,
  Wallet,
  TrendingUp,
  Clock3,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  IndianRupee,
} from 'lucide-react'
import { api } from '../lib/api'

interface Booking {
  id: number
  booking_number: string
  client_id: number
  title: string
  event_date: string
  total_amount: number | string
  advance_amount: number | string
  balance_amount: number | string
  status: string
}

interface Client {
  id: number
  client_name: string
}

interface Payment {
  id: number
  payment_number: string
  booking_id: number
  client_id: number
  amount: number | string
  payment_method: string
  payment_date: string
  transaction_reference: string | null
  status: string
  notes: string | null
}

interface PaymentForm {
  booking_id: string
  amount: string
  payment_method: string
  payment_date: string
  transaction_reference: string
  status: string
  notes: string
}

const emptyForm: PaymentForm = {
  booking_id: '',
  amount: '',
  payment_method: 'UPI',
  payment_date: new Date().toISOString().slice(0, 10),
  transaction_reference: '',
  status: 'Completed',
  notes: '',
}

const amount = (value: number | string | undefined) =>
  Number(value ?? 0) || 0

const money = (value: number) =>
  `INR ${value.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const formatDate = (value: string) => {
  if (!value) return 'â€”'
  const date = new Date(`${value.slice(0, 10)}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
}

export default function CommercialPage() {
  const [payments, setPayments] = useState<Payment[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<PaymentForm>(emptyForm)

  const loadData = async () => {
    setLoading(true)
    setError('')

    try {
      const [paymentRes, bookingRes, clientRes] = await Promise.all([
        api.get('/api/payments/'),
        api.get('/api/bookings/'),
        api.get('/api/clients/'),
      ])

      setPayments(paymentRes.data)
      setBookings(bookingRes.data)
      setClients(clientRes.data)
    } catch (err) {
      console.error(err)
      setError('Unable to load commercial records. Please check the backend connection.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  const clientName = (clientId: number) =>
    clients.find(client => client.id === clientId)?.client_name ?? 'Unknown client'

  const bookingName = (bookingId: number) =>
    bookings.find(booking => booking.id === bookingId)?.title ?? 'Unknown booking'

  const completedPayments = payments.filter(
    payment => payment.status === 'Completed'
  )

  const totalCollected = completedPayments.reduce(
    (sum, payment) => sum + amount(payment.amount),
    0
  )

  const totalOutstanding = bookings.reduce(
    (sum, booking) => sum + amount(booking.balance_amount),
    0
  )

  const totalBookingValue = bookings.reduce(
    (sum, booking) => sum + amount(booking.total_amount),
    0
  )

  const filteredPayments = useMemo(() => {
    const term = search.toLowerCase()

    return payments.filter(payment => {
      const matchesSearch =
        payment.payment_number.toLowerCase().includes(term) ||
        payment_methodLabel(payment.payment_method).toLowerCase().includes(term) ||
        bookingName(payment.booking_id).toLowerCase().includes(term) ||
        clientName(payment.client_id).toLowerCase().includes(term) ||
        (payment.transaction_reference ?? '').toLowerCase().includes(term)

      const matchesStatus =
        statusFilter === 'All' || payment.status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [payments, bookings, clients, search, statusFilter])

  function payment_methodLabel(value: string) {
    return value
  }

  const openCreate = () => {
    setEditingId(null)
    setForm(emptyForm)
    setShowForm(true)
  }

  const openEdit = (payment: Payment) => {
    setEditingId(payment.id)
    setForm({
      booking_id: String(payment.booking_id),
      amount: String(payment.amount),
      payment_method: payment.payment_method,
      payment_date: payment.payment_date.slice(0, 10),
      transaction_reference: payment.transaction_reference ?? '',
      status: payment.status,
      notes: payment.notes ?? '',
    })
    setShowForm(true)
  }

  const savePayment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setError('')

    try {
      const payload = {
        booking_id: Number(form.booking_id),
        amount: Number(form.amount),
        payment_method: form.payment_method,
        payment_date: form.payment_date,
        transaction_reference: form.transaction_reference || null,
        status: form.status,
        notes: form.notes || null,
      }

      if (editingId) {
        const { booking_id: _bookingId, ...updatePayload } = payload
        await api.put(`/api/payments/${editingId}`, updatePayload)
      } else {
        await api.post('/api/payments/', payload)
      }

      setShowForm(false)
      setForm(emptyForm)
      setEditingId(null)
      await loadData()
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ??
        'Unable to save payment. Please check the entered details.'
      )
    } finally {
      setSaving(false)
    }
  }

  const deletePayment = async (payment: Payment) => {
    if (!window.confirm(`Delete ${payment.payment_number}?`)) return

    try {
      await api.delete(`/api/payments/${payment.id}`)
      await loadData()
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ?? 'Unable to delete payment.'
      )
    }
  }

  const selectedBooking = bookings.find(
    booking => booking.id === Number(form.booking_id)
  )

  return (
    <div className="page-content commercial-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">BUSINESS OPERATIONS</p>
          <h1>Commercial Management</h1>
          <p className="page-subtitle">
            Manage collections, payment transactions and outstanding balances.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="secondary-button" onClick={() => void loadData()}>
            <RefreshCw size={16} /> Refresh
          </button>
          <button className="primary-button" onClick={openCreate}>
            <Plus size={17} /> Record Payment
          </button>
        </div>
      </div>

      {error && (
        <div className="alert" style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-icon"><BriefcaseBusiness size={20} /></div>
          <p>Total Booking Value</p>
          <h2>{money(totalBookingValue)}</h2>
          <span>Across all bookings</span>
        </div>

        <div className="stat-card">
          <div className="stat-card-icon"><TrendingUp size={20} /></div>
          <p>Total Collected</p>
          <h2>{money(totalCollected)}</h2>
          <span>Recorded completed transactions</span>
        </div>

        <div className="stat-card">
          <div className="stat-card-icon"><Clock3 size={20} /></div>
          <p>Outstanding Balance</p>
          <h2>{money(totalOutstanding)}</h2>
          <span>Remaining booking balances</span>
        </div>

        <div className="stat-card">
          <div className="stat-card-icon"><Wallet size={20} /></div>
          <p>Transactions</p>
          <h2>{payments.length}</h2>
          <span>All recorded payment entries</span>
        </div>
      </div>

      <div className="panel" style={{ marginTop: 22 }}>
        <div className="panel-heading">
          <div>
            <p className="eyebrow">COLLECTION LEDGER</p>
            <h2>Payment Transactions</h2>
          </div>
        </div>

        <div
          className="toolbar"
          style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}
        >
          <div className="search-box">
            <Search size={17} />
            <input
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search payments, clients or bookings..."
            />
          </div>

          <select
            value={statusFilter}
            onChange={event => setStatusFilter(event.target.value)}
            className="secondary-button"
          >
            <option value="All">All statuses</option>
            <option value="Completed">Completed</option>
            <option value="Pending">Pending</option>
            <option value="Failed">Failed</option>
          </select>
        </div>

        {loading ? (
          <div className="empty-state">Loading commercial records...</div>
        ) : filteredPayments.length === 0 ? (
          <div className="empty-state">
            <IndianRupee size={30} />
            <h3>No payment transactions found</h3>
            <p>Record your first payment to start tracking collections.</p>
            <button className="primary-button" onClick={openCreate}>
              <Plus size={16} /> Record Payment
            </button>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Payment ID</th>
                  <th>Client</th>
                  <th>Booking</th>
                  <th>Date</th>
                  <th>Method</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPayments.map(payment => (
                  <tr key={payment.id}>
                    <td><strong>{payment.payment_number}</strong></td>
                    <td>{clientName(payment.client_id)}</td>
                    <td>{bookingName(payment.booking_id)}</td>
                    <td>{formatDate(payment.payment_date)}</td>
                    <td>{payment.payment_method}</td>
                    <td><strong>{money(amount(payment.amount))}</strong></td>
                    <td>
                      <span className={`status status-${payment.status.toLowerCase()}`}>
                        {payment.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          className="secondary-button"
                          title="Edit payment"
                          onClick={() => openEdit(payment)}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="secondary-button"
                          title="Delete payment"
                          onClick={() => void deletePayment(payment)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="panel" style={{ marginTop: 22 }}>
        <div className="panel-heading">
          <div>
            <p className="eyebrow">BOOKING FINANCIALS</p>
            <h2>Outstanding Balances</h2>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Booking</th>
                <th>Client</th>
                <th>Total Value</th>
                <th>Advance</th>
                <th>Outstanding</th>
                <th>Booking Status</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map(booking => (
                <tr key={booking.id}>
                  <td>
                    <strong>{booking.booking_number}</strong>
                    <div>{booking.title}</div>
                  </td>
                  <td>{clientName(booking.client_id)}</td>
                  <td>{money(amount(booking.total_amount))}</td>
                  <td>{money(amount(booking.advance_amount))}</td>
                  <td>
                    <strong>{money(amount(booking.balance_amount))}</strong>
                  </td>
                  <td>{booking.status}</td>
                </tr>
              ))}
              {bookings.length === 0 && (
                <tr>
                  <td colSpan={6}>No bookings available.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 650 }}>
            <div className="panel-heading">
              <div>
                <p className="eyebrow">PAYMENT MANAGEMENT</p>
                <h2>{editingId ? 'Edit Payment' : 'Record New Payment'}</h2>
              </div>
              <button
                className="secondary-button"
                onClick={() => setShowForm(false)}
                type="button"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={savePayment}>
              <div className="form-grid">
                <label>
                  Booking *
                  <select
                    required
                    value={form.booking_id}
                    disabled={Boolean(editingId)}
                    onChange={event =>
                      setForm({ ...form, booking_id: event.target.value })
                    }
                  >
                    <option value="">Select booking</option>
                    {bookings.map(booking => (
                      <option key={booking.id} value={booking.id}>
                        {booking.booking_number} â€” {booking.title}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Payment Amount (?) *
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    value={form.amount}
                    onChange={event =>
                      setForm({ ...form, amount: event.target.value })
                    }
                  />
                </label>

                <label>
                  Payment Method *
                  <select
                    value={form.payment_method}
                    onChange={event =>
                      setForm({ ...form, payment_method: event.target.value })
                    }
                  >
                    <option>UPI</option>
                    <option>Cash</option>
                    <option>Bank Transfer</option>
                    <option>Card</option>
                  </select>
                </label>

                <label>
                  Payment Date *
                  <input
                    type="date"
                    required
                    value={form.payment_date}
                    onChange={event =>
                      setForm({ ...form, payment_date: event.target.value })
                    }
                  />
                </label>

                <label>
                  Transaction Reference
                  <input
                    value={form.transaction_reference}
                    onChange={event =>
                      setForm({
                        ...form,
                        transaction_reference: event.target.value,
                      })
                    }
                    placeholder="UPI / bank reference"
                  />
                </label>

                <label>
                  Payment Status *
                  <select
                    value={form.status}
                    onChange={event =>
                      setForm({ ...form, status: event.target.value })
                    }
                  >
                    <option>Completed</option>
                    <option>Pending</option>
                    <option>Failed</option>
                  </select>
                </label>

                <label style={{ gridColumn: '1 / -1' }}>
                  Notes
                  <textarea
                    value={form.notes}
                    onChange={event =>
                      setForm({ ...form, notes: event.target.value })
                    }
                    rows={3}
                    placeholder="Additional payment details..."
                  />
                </label>
              </div>

              {selectedBooking && (
                <div className="panel" style={{ padding: 14, marginTop: 16 }}>
                  <p>
                    Booking total: <strong>{money(amount(selectedBooking.total_amount))}</strong>
                  </p>
                  <p>
                    Current outstanding: <strong>{money(amount(selectedBooking.balance_amount))}</strong>
                  </p>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving}
                >
                  {saving ? 'Saving...' : editingId ? 'Update Payment' : 'Save Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}



