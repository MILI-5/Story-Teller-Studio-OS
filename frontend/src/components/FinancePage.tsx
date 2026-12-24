
import { useEffect, useMemo, useState } from 'react'
import {
  Wallet,
  TrendingUp,
  Clock3,
  FileText,
  Download,
  RefreshCw,
  Search,
} from 'lucide-react'
import { api } from '../lib/api'

interface Booking {
  id: number
  booking_number: string
  client_id: number
  title: string
  service_type: string
  event_date: string
  total_amount: number | string
  advance_amount: number | string
  balance_amount: number | string
  status: string
}

interface Quotation {
  id: number
  quotation_number: string
  client_id: number
  title: string
  total_amount: number | string
  status: string
  created_at: string
}

const money = (value: number) =>
  `₹${value.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const amount = (value: number | string | undefined) =>
  Number(value ?? 0) || 0

const formatDate = (value: string) => {
  if (!value) return '—'

  const date = new Date(`${value.slice(0, 10)}T00:00:00`)

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
}

export default function FinancePage() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [quotations, setQuotations] = useState<Quotation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  const loadData = async () => {
    setLoading(true)
    setError('')

    try {
      const [bookingResponse, quotationResponse] =
        await Promise.all([
          api.get('/api/bookings/'),
          api.get('/api/quotations/'),
        ])

      setBookings(bookingResponse.data)
      setQuotations(quotationResponse.data)
    } catch (err) {
      console.error('Finance data loading failed:', err)
      setError(
        'Unable to load financial records. Please check the backend connection.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const activeBookings = useMemo(
    () => bookings.filter(
      booking => booking.status !== 'Cancelled',
    ),
    [bookings],
  )

  const totalRevenue = activeBookings.reduce(
    (sum, booking) => sum + amount(booking.total_amount),
    0,
  )

  const received = activeBookings.reduce(
    (sum, booking) => sum + amount(booking.advance_amount),
    0,
  )

  const outstanding = activeBookings.reduce(
    (sum, booking) => sum + amount(booking.balance_amount),
    0,
  )

  const completedRevenue = activeBookings
    .filter(booking => booking.status === 'Completed')
    .reduce(
      (sum, booking) => sum + amount(booking.total_amount),
      0,
    )

  const acceptedQuotations = quotations.filter(
    quotation => quotation.status === 'Accepted',
  ).length

  const pendingQuotations = quotations.filter(
    quotation =>
      quotation.status === 'Draft' ||
      quotation.status === 'Sent',
  ).length

  const rejectedQuotations = quotations.filter(
    quotation => quotation.status === 'Rejected',
  ).length

  const filteredBookings = useMemo(() => {
    const term = search.trim().toLowerCase()

    return activeBookings.filter(booking => {
      const matchesSearch =
        !term ||
        booking.booking_number.toLowerCase().includes(term) ||
        booking.title.toLowerCase().includes(term) ||
        booking.service_type.toLowerCase().includes(term) ||
        String(booking.client_id).includes(term)

      const matchesStatus =
        statusFilter === 'All' ||
        booking.status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [activeBookings, search, statusFilter])

  const exportCSV = () => {
    const headers = [
      'Booking Number',
      'Client ID',
      'Title',
      'Service',
      'Event Date',
      'Status',
      'Total Amount',
      'Advance Received',
      'Outstanding Balance',
    ]

    const rows = filteredBookings.map(booking => [
      booking.booking_number,
      booking.client_id,
      booking.title,
      booking.service_type,
      booking.event_date,
      booking.status,
      amount(booking.total_amount).toFixed(2),
      amount(booking.advance_amount).toFixed(2),
      amount(booking.balance_amount).toFixed(2),
    ])

    const escapeCSV = (value: unknown) =>
      `"${String(value ?? '').replace(/"/g, '""')}"`

    const csv = [
      headers.map(escapeCSV).join(','),
      ...rows.map(row => row.map(escapeCSV).join(',')),
    ].join('\n')

    const blob = new Blob(
      ['\uFEFF' + csv],
      { type: 'text/csv;charset=utf-8;' },
    )

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'story-teller-financial-report.csv'
    link.click()

    URL.revokeObjectURL(url)
  }

  const cardStyle: React.CSSProperties = {
    padding: '22px',
    borderRadius: '14px',
    border: '1px solid var(--border-color, #30343d)',
    background: 'var(--card-background, #171a21)',
  }

  const statGrid: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
    gap: '16px',
    marginBottom: '24px',
  }

  const statLabel: React.CSSProperties = {
    color: 'var(--text-secondary, #a1a1aa)',
    fontSize: '13px',
    marginBottom: '12px',
  }

  const statValue: React.CSSProperties = {
    fontSize: 'clamp(20px, 3vw, 27px)',
    fontWeight: 700,
    margin: 0,
    overflowWrap: 'anywhere',
  }

  const buttonStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 14px',
    borderRadius: '9px',
    cursor: 'pointer',
  }

  if (loading) {
    return (
      <div className="page-content finance-page">
        <p>Loading financial reports...</p>
      </div>
    )
  }

  return (
    <div className="page-content finance-page">

      {/* HEADER */}
      <div className="page-heading">
        <div>
          <p className="eyebrow">BUSINESS PERFORMANCE</p>
          <h1>Finance & Reports</h1>
          <p className="page-subtitle">
            Track booking value, advances and outstanding balances.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            className="secondary-button"
            style={buttonStyle}
            onClick={loadData}
          >
            <RefreshCw size={15} />
            Refresh
          </button>

          <button
            className="primary-button"
            style={buttonStyle}
            onClick={exportCSV}
          >
            <Download size={15} />
            Export CSV
          </button>
        </div>
      </div>

      {error && (
        <div className="panel" style={{ padding: '18px', marginBottom: '20px' }}>
          <p style={{ color: '#f87171', margin: 0 }}>{error}</p>
          <button
            className="secondary-button"
            style={{ ...buttonStyle, marginTop: '12px' }}
            onClick={loadData}
          >
            Try again
          </button>
        </div>
      )}

      {/* FINANCIAL STATISTICS */}
      <section style={statGrid}>

        <article style={cardStyle}>
          <Wallet size={21} />
          <p style={statLabel}>Total booked value</p>
          <h2 style={statValue}>{money(totalRevenue)}</h2>
          <small>Excludes cancelled bookings</small>
        </article>

        <article style={cardStyle}>
          <TrendingUp size={21} />
          <p style={statLabel}>Advances recorded</p>
          <h2 style={statValue}>{money(received)}</h2>
          <small>Recorded against active bookings</small>
        </article>

        <article style={cardStyle}>
          <Clock3 size={21} />
          <p style={statLabel}>Outstanding balance</p>
          <h2 style={statValue}>{money(outstanding)}</h2>
          <small>Remaining booking balances</small>
        </article>

        <article style={cardStyle}>
          <FileText size={21} />
          <p style={statLabel}>Completed booking value</p>
          <h2 style={statValue}>{money(completedRevenue)}</h2>
          <small>Value of completed bookings</small>
        </article>

      </section>

      {/* QUOTATION SUMMARY */}
      <section style={{ ...cardStyle, marginBottom: '24px' }}>

        <div className="panel-heading">
          <div>
            <p className="eyebrow">SALES PIPELINE</p>
            <h2>Quotation overview</h2>
          </div>
        </div>

        <div style={statGrid}>
          <div>
            <p style={statLabel}>Total quotations</p>
            <h2 style={statValue}>{quotations.length}</h2>
          </div>

          <div>
            <p style={statLabel}>Accepted</p>
            <h2 style={statValue}>{acceptedQuotations}</h2>
          </div>

          <div>
            <p style={statLabel}>Pending</p>
            <h2 style={statValue}>{pendingQuotations}</h2>
          </div>

          <div>
            <p style={statLabel}>Rejected</p>
            <h2 style={statValue}>{rejectedQuotations}</h2>
          </div>
        </div>

        <p className="page-subtitle">
          Quotation figures are tracked separately and are not added
          to booked revenue.
        </p>
      </section>

      {/* BOOKING FINANCIAL REPORT */}
      <section style={cardStyle}>

        <div className="panel-heading">
          <div>
            <p className="eyebrow">BOOKING LEDGER</p>
            <h2>Financial records</h2>
          </div>

          <span className="period-chip">
            {filteredBookings.length} RECORDS
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            gap: '12px',
            flexWrap: 'wrap',
            margin: '20px 0',
          }}
        >
          <div style={{ position: 'relative', flex: '1 1 240px' }}>
            <Search
              size={16}
              style={{
                position: 'absolute',
                left: '12px',
                top: '13px',
              }}
            />

            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search booking, service or client ID..."
              style={{
                width: '100%',
                padding: '11px 12px 11px 36px',
                borderRadius: '9px',
                border: '1px solid var(--border-color, #30343d)',
                background: 'var(--surface-color, #171a21)',
                color: 'inherit',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            style={{
              padding: '10px 14px',
              borderRadius: '9px',
              border: '1px solid var(--border-color, #30343d)',
              background: 'var(--surface-color, #171a21)',
              color: 'inherit',
            }}
          >
            <option value="All">All statuses</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Tentative">Tentative</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>BOOKING</th>
                <th>CLIENT ID</th>
                <th>EVENT DATE</th>
                <th>STATUS</th>
                <th>TOTAL</th>
                <th>ADVANCE</th>
                <th>BALANCE</th>
              </tr>
            </thead>

            <tbody>
              {filteredBookings.map(booking => (
                <tr key={booking.id}>
                  <td>
                    <strong>{booking.booking_number}</strong>
                    <br />
                    <small>{booking.title}</small>
                  </td>

                  <td>{booking.client_id}</td>

                  <td>{formatDate(booking.event_date)}</td>

                  <td>
                    <span
                      className={`status status-${booking.status
                        .toLowerCase()
                        .replaceAll(' ', '-')}`}
                    >
                      {booking.status}
                    </span>
                  </td>

                  <td>{money(amount(booking.total_amount))}</td>

                  <td>{money(amount(booking.advance_amount))}</td>

                  <td>{money(amount(booking.balance_amount))}</td>
                </tr>
              ))}

              {filteredBookings.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '30px' }}>
                    No matching financial records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            marginTop: '20px',
            paddingTop: '16px',
            borderTop: '1px solid var(--border-color, #30343d)',
          }}
        >
          <span className="page-subtitle">
            Financial figures are calculated from booking records.
          </span>

          <strong>
            Outstanding: {money(
              filteredBookings.reduce(
                (sum, booking) =>
                  sum + amount(booking.balance_amount),
                0,
              ),
            )}
          </strong>
        </div>

      </section>

      <p
        className="page-subtitle"
        style={{ marginTop: '18px', paddingBottom: '20px' }}
      >
        Note: Advances are recorded booking amounts, not independently
        verified payment transactions. This report does not represent
        accounting statements or bank reconciliation.
      </p>

    </div>
  )
}

