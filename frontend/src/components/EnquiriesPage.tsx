
import { useEffect, useMemo, useState } from 'react'
import {
  Plus,
  Search,
  RefreshCw,
  Eye,
  Pencil,
  Trash2,
  X,
  Users,
  Phone,
  Mail,
  CalendarDays,
  MapPin,
  IndianRupee,
  UserPlus,
  MessageSquare,
  Filter,
  CheckCircle2,
  Clock,
  AlertCircle,
} from 'lucide-react'

import { api } from '../lib/api'

type EnquiryStatus =
  | 'New'
  | 'Contacted'
  | 'Discussion'
  | 'Quotation Sent'
  | 'Converted'
  | 'Lost'

interface Enquiry {
  id: number
  client_name: string
  phone: string
  email: string | null
  service_type: string
  event_date: string | null
  location: string | null
  budget: number | null
  message: string | null
  status: EnquiryStatus
  source: string
  created_at: string
}

interface EnquiryForm {
  client_name: string
  phone: string
  email: string
  service_type: string
  event_date: string
  location: string
  budget: string
  message: string
  source: string
}

const EMPTY_FORM: EnquiryForm = {
  client_name: '',
  phone: '',
  email: '',
  service_type: 'Wedding Photography',
  event_date: '',
  location: '',
  budget: '',
  message: '',
  source: 'Website',
}

const STATUSES: EnquiryStatus[] = [
  'New',
  'Contacted',
  'Discussion',
  'Quotation Sent',
  'Converted',
  'Lost',
]

const STATUS_CLASS: Record<EnquiryStatus, string> = {
  New: 'enquiry-status-new',
  Contacted: 'enquiry-status-contacted',
  Discussion: 'enquiry-status-discussion',
  'Quotation Sent': 'enquiry-status-quotation',
  Converted: 'enquiry-status-converted',
  Lost: 'enquiry-status-lost',
}

const formatDate = (value: string | null) => {
  if (!value) return 'Not specified'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

const formatCurrency = (value: number | null) => {
  if (value === null || value === undefined) return 'Not specified'

  return `₹${value.toLocaleString('en-IN')}`
}

export default function EnquiriesPage() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<EnquiryForm>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  const [selectedEnquiry, setSelectedEnquiry] =
    useState<Enquiry | null>(null)

  const [actionLoading, setActionLoading] = useState<number | null>(null)

  const [notice, setNotice] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)

  const showNotice = (
    message: string,
    type: 'success' | 'error' = 'success',
  ) => {
    setNotice({ message, type })
    window.setTimeout(() => setNotice(null), 3500)
  }

  const loadEnquiries = async () => {
    try {
      setLoading(true)

      const response = await api.get('/api/enquiries/')
      setEnquiries(response.data)
    } catch (error) {
      console.error('Failed to load enquiries:', error)
      showNotice('Unable to load enquiries.', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadEnquiries()
  }, [])

  const filteredEnquiries = useMemo(() => {
    const term = search.trim().toLowerCase()

    return enquiries.filter((item) => {
      const matchesSearch =
        !term ||
        item.client_name.toLowerCase().includes(term) ||
        item.phone.toLowerCase().includes(term) ||
        (item.email || '').toLowerCase().includes(term) ||
        item.service_type.toLowerCase().includes(term)

      const matchesStatus =
        statusFilter === 'All' || item.status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [enquiries, search, statusFilter])

  const stats = useMemo(() => ({
    total: enquiries.length,
    new: enquiries.filter((e) => e.status === 'New').length,
    active: enquiries.filter(
      (e) => ['Contacted', 'Discussion', 'Quotation Sent'].includes(e.status),
    ).length,
    converted: enquiries.filter((e) => e.status === 'Converted').length,
    lost: enquiries.filter((e) => e.status === 'Lost').length,
  }), [enquiries])

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setShowForm(true)
  }

  const openEdit = (item: Enquiry) => {
    setEditingId(item.id)

    setForm({
      client_name: item.client_name,
      phone: item.phone,
      email: item.email || '',
      service_type: item.service_type,
      event_date: item.event_date || '',
      location: item.location || '',
      budget: item.budget?.toString() || '',
      message: item.message || '',
      source: item.source || 'Website',
    })

    setSelectedEnquiry(null)
    setShowForm(true)
  }

  const updateField = (
    field: keyof EnquiryForm,
    value: string,
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }))
  }

  const saveEnquiry = async (event: React.FormEvent) => {
    event.preventDefault()

    if (!form.client_name.trim() || !form.phone.trim()) {
      showNotice('Client name and phone are required.', 'error')
      return
    }

    if (!form.service_type.trim()) {
      showNotice('Please select a service.', 'error')
      return
    }

    const payload = {
      client_name: form.client_name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim() || null,
      service_type: form.service_type,
      event_date: form.event_date || null,
      location: form.location.trim() || null,
      budget: form.budget ? Number(form.budget) : null,
      message: form.message.trim() || null,
      source: form.source,
    }

    try {
      setSaving(true)

      if (editingId !== null) {
        await api.put(`/api/enquiries/${editingId}`, payload)
        showNotice('Enquiry updated successfully.')
      } else {
        await api.post('/api/enquiries/', payload)
        showNotice('New enquiry created successfully.')
      }

      setShowForm(false)
      setForm(EMPTY_FORM)
      setEditingId(null)

      await loadEnquiries()
    } catch (error: any) {
      console.error('Save enquiry failed:', error)
      showNotice(
        error?.response?.data?.detail || 'Unable to save enquiry.',
        'error',
      )
    } finally {
      setSaving(false)
    }
  }

  const changeStatus = async (
    item: Enquiry,
    status: EnquiryStatus,
  ) => {
    try {
      setActionLoading(item.id)

      await api.patch(`/api/enquiries/${item.id}/status`, {
        status,
      })

      showNotice(`Enquiry marked as ${status}.`)
      await loadEnquiries()

      if (selectedEnquiry?.id === item.id) {
        setSelectedEnquiry({
          ...item,
          status,
        })
      }
    } catch (error: any) {
      showNotice(
        error?.response?.data?.detail || 'Unable to update status.',
        'error',
      )
    } finally {
      setActionLoading(null)
    }
  }

  const convertEnquiry = async (item: Enquiry) => {
    const confirmed = window.confirm(
      `Convert ${item.client_name}'s enquiry into a client?`,
    )

    if (!confirmed) return

    try {
      setActionLoading(item.id)

      const response = await api.post(
        `/api/enquiries/${item.id}/convert`,
      )

      showNotice(
        response.data?.created_new_client
          ? 'Enquiry converted. New client created!'
          : 'Enquiry converted. Existing client reused!',
      )

      setSelectedEnquiry(null)
      await loadEnquiries()
    } catch (error: any) {
      showNotice(
        error?.response?.data?.detail || 'Conversion failed.',
        'error',
      )
    } finally {
      setActionLoading(null)
    }
  }

  const deleteEnquiry = async (item: Enquiry) => {
    const confirmed = window.confirm(
      `Delete enquiry from ${item.client_name}? This cannot be undone.`,
    )

    if (!confirmed) return

    try {
      setActionLoading(item.id)

      await api.delete(`/api/enquiries/${item.id}`)

      showNotice('Enquiry deleted successfully.')
      setSelectedEnquiry(null)
      await loadEnquiries()
    } catch (error: any) {
      showNotice(
        error?.response?.data?.detail || 'Unable to delete enquiry.',
        'error',
      )
    } finally {
      setActionLoading(null)
    }
  }

  return (
    <div className="enquiries-page">

      <style>{`
        .enquiries-page {
          color: var(--text-primary, #252525);
          width: 100%;
        }
        .enquiries-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          margin-bottom: 24px;
          flex-wrap: wrap;
        }
        .enquiries-header h1 {
          margin: 0 0 6px;
          font-size: 25px;
          font-weight: 700;
        }
        .enquiries-header p {
          margin: 0;
          color: var(--text-secondary, #777);
          font-size: 13px;
        }
        .enquiry-primary-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          border: 0;
          border-radius: 9px;
          padding: 11px 16px;
          background: var(--accent, #a77b50);
          color: white;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
        }
        .enquiry-stats {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 14px;
          margin-bottom: 22px;
        }
        .enquiry-stat {
          background: var(--surface, #fff);
          border: 1px solid var(--border, #e9e6e2);
          border-radius: 12px;
          padding: 17px;
        }
        .enquiry-stat-label {
          color: var(--text-secondary, #777);
          font-size: 12px;
          margin-bottom: 10px;
        }
        .enquiry-stat-value {
          font-size: 25px;
          font-weight: 700;
        }
        .enquiry-toolbar {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 16px;
          flex-wrap: wrap;
        }
        .enquiry-search {
          display: flex;
          align-items: center;
          gap: 9px;
          flex: 1;
          min-width: 220px;
          border: 1px solid var(--border, #e9e6e2);
          background: var(--surface, #fff);
          border-radius: 9px;
          padding: 0 12px;
        }
        .enquiry-search input {
          width: 100%;
          min-width: 0;
          border: 0;
          outline: none;
          background: transparent;
          padding: 12px 0;
          color: inherit;
          font-size: 13px;
        }
        .enquiry-select {
          border: 1px solid var(--border, #e9e6e2);
          background: var(--surface, #fff);
          color: inherit;
          border-radius: 9px;
          padding: 11px;
          font-size: 13px;
        }
        .enquiry-table-wrap {
          overflow-x: auto;
          background: var(--surface, #fff);
          border: 1px solid var(--border, #e9e6e2);
          border-radius: 12px;
        }
        .enquiry-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 780px;
          text-align: left;
        }
        .enquiry-table th {
          padding: 14px 16px;
          color: var(--text-secondary, #777);
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: .04em;
          border-bottom: 1px solid var(--border, #e9e6e2);
        }
        .enquiry-table td {
          padding: 15px 16px;
          border-bottom: 1px solid var(--border, #eee);
          font-size: 13px;
          vertical-align: middle;
        }
        .enquiry-table tr:last-child td {
          border-bottom: 0;
        }
        .enquiry-client-name {
          font-weight: 650;
          margin-bottom: 4px;
        }
        .enquiry-muted {
          color: var(--text-secondary, #888);
          font-size: 11px;
        }
        .enquiry-status {
          display: inline-flex;
          padding: 5px 9px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 650;
          white-space: nowrap;
        }
        .enquiry-status-new { background: #eaf2ff; color: #3266a8; }
        .enquiry-status-contacted { background: #f0eaff; color: #7650a9; }
        .enquiry-status-discussion { background: #fff3dc; color: #9b6b18; }
        .enquiry-status-quotation { background: #e7f5f3; color: #287c70; }
        .enquiry-status-converted { background: #e4f5e8; color: #278044; }
        .enquiry-status-lost { background: #fceaea; color: #a34b4b; }
        .enquiry-action-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border: 1px solid var(--border, #e5e5e5);
          background: transparent;
          color: inherit;
          border-radius: 7px;
          padding: 7px;
          cursor: pointer;
          margin-right: 5px;
        }
        .enquiry-action-btn:disabled {
          opacity: .45;
          cursor: not-allowed;
        }
        .enquiry-empty {
          text-align: center;
          padding: 50px 20px;
          color: var(--text-secondary, #888);
        }
        .enquiry-modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 1000;
          background: rgba(0,0,0,.48);
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 20px;
        }
        .enquiry-modal {
          width: min(650px, 100%);
          max-height: 90vh;
          overflow-y: auto;
          background: var(--surface, white);
          color: var(--text-primary, #222);
          border-radius: 14px;
          padding: 24px;
          box-shadow: 0 20px 60px rgba(0,0,0,.2);
        }
        .enquiry-modal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 20px;
        }
        .enquiry-modal-header h2 {
          margin: 0;
          font-size: 19px;
        }
        .enquiry-form-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 15px;
        }
        .enquiry-field {
          display: flex;
          flex-direction: column;
          gap: 7px;
          min-width: 0;
        }
        .enquiry-field.full {
          grid-column: 1 / -1;
        }
        .enquiry-field label {
          font-size: 12px;
          font-weight: 600;
        }
        .enquiry-field input,
        .enquiry-field select,
        .enquiry-field textarea {
          width: 100%;
          box-sizing: border-box;
          border: 1px solid var(--border, #ddd);
          border-radius: 8px;
          background: var(--surface, white);
          color: inherit;
          padding: 11px;
          font-size: 13px;
          outline-color: var(--accent, #a77b50);
        }
        .enquiry-field textarea {
          min-height: 85px;
          resize: vertical;
        }
        .enquiry-form-actions {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          margin-top: 22px;
        }
        .enquiry-secondary-btn {
          padding: 10px 15px;
          border-radius: 8px;
          border: 1px solid var(--border, #ddd);
          background: transparent;
          color: inherit;
          cursor: pointer;
        }
        .enquiry-detail-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 18px;
        }
        .enquiry-detail-item {
          display: flex;
          gap: 10px;
          align-items: flex-start;
          font-size: 13px;
        }
        .enquiry-detail-item svg {
          color: var(--accent, #a77b50);
          flex-shrink: 0;
        }
        .enquiry-detail-item strong {
          display: block;
          margin-bottom: 4px;
        }
        .enquiry-detail-message {
          margin-top: 20px;
          padding: 14px;
          border-radius: 9px;
          background: var(--background, #f7f6f4);
          font-size: 13px;
          line-height: 1.6;
        }
        .enquiry-notice {
          position: fixed;
          right: 22px;
          bottom: 22px;
          z-index: 1200;
          padding: 13px 17px;
          border-radius: 9px;
          background: #252525;
          color: white;
          font-size: 13px;
          box-shadow: 0 6px 25px rgba(0,0,0,.18);
        }
        .enquiry-notice.error {
          background: #a33d3d;
        }
        @media(max-width: 1000px) {
          .enquiry-stats { grid-template-columns: repeat(3, 1fr); }
        }
        @media(max-width: 600px) {
          .enquiry-stats { grid-template-columns: repeat(2, 1fr); }
          .enquiry-form-grid, .enquiry-detail-grid { grid-template-columns: 1fr; }
          .enquiry-field.full { grid-column: auto; }
          .enquiry-modal { padding: 18px; }
        }

        /* STORY TELLER STUDIO OS - DARK THEME */
        .enquiries-page {
          --surface: #151419;
          --background: #0d0c0f;
          --text-primary: #F5F1E8;
          --text-secondary: #A49DA0;
          --border: #302B2A;
          --accent: #C5A15E;
          color: var(--text-primary);
        }

        .enquiry-stat,
        .enquiry-table-wrap,
        .enquiry-modal {
          background: #151419 !important;
          border-color: #302B2A !important;
          color: #F5F1E8 !important;
        }

        .enquiry-search,
        .enquiry-select,
        .enquiry-field input,
        .enquiry-field select,
        .enquiry-field textarea {
          background: #19171B !important;
          color: #F5F1E8 !important;
          border-color: #38312C !important;
        }

        .enquiry-search input {
          color: #F5F1E8 !important;
        }

        .enquiry-table th,
        .enquiry-table td {
          border-color: #302B2A !important;
        }

        .enquiry-table th {
          color: #B9A77F !important;
        }

        .enquiry-table tbody tr:hover {
          background: #211E1B;
        }

        .enquiry-muted,
        .enquiry-stat-label,
        .enquiries-header p {
          color: #A49DA0 !important;
        }

        .enquiry-status-new {
          background: #202B3B;
          color: #91B9F0;
        }

        .enquiry-status-contacted {
          background: #30243B;
          color: #C7A5ED;
        }

        .enquiry-status-discussion {
          background: #382D1C;
          color: #E5BC72;
        }

        .enquiry-status-quotation {
          background: #1C3431;
          color: #83C9BA;
        }

        .enquiry-status-converted {
          background: #203529;
          color: #8CD6A1;
        }

        .enquiry-status-lost {
          background: #3A2425;
          color: #E69A9A;
        }

        .enquiry-action-btn,
        .enquiry-secondary-btn {
          border-color: #40372E;
          color: #E9DFC9;
        }

        .enquiry-detail-message {
          background: #211E1B;
          color: #F5F1E8;
        }

        .enquiry-field label,
        .enquiry-modal-header h2 {
          color: #F5F1E8;
        }

        .enquiry-primary-btn {
          background: #B9955C;
          color: #17130F;
        }

        .enquiry-primary-btn:hover {
          background: #D0AE73;
        }
      `}</style>

      <div className="enquiries-header">
        <div>
          <h1 style={{ color: "#F5F1E8" }}>Enquiries</h1>
          <p>Manage potential clients and turn enquiries into bookings.</p>
        </div>

        <button className="enquiry-primary-btn" onClick={openCreate}>
          <Plus size={17} />
          New Enquiry
        </button>
      </div>

      <div className="enquiry-stats">
        <div className="enquiry-stat">
          <div className="enquiry-stat-label">Total Enquiries</div>
          <div className="enquiry-stat-value">{stats.total}</div>
        </div>

        <div className="enquiry-stat">
          <div className="enquiry-stat-label">New</div>
          <div className="enquiry-stat-value">{stats.new}</div>
        </div>

        <div className="enquiry-stat">
          <div className="enquiry-stat-label">In Progress</div>
          <div className="enquiry-stat-value">{stats.active}</div>
        </div>

        <div className="enquiry-stat">
          <div className="enquiry-stat-label">Converted</div>
          <div className="enquiry-stat-value">{stats.converted}</div>
        </div>

        <div className="enquiry-stat">
          <div className="enquiry-stat-label">Lost</div>
          <div className="enquiry-stat-value">{stats.lost}</div>
        </div>
      </div>

      <div className="enquiry-toolbar">
        <div className="enquiry-search">
          <Search size={17} />
          <input
            placeholder="Search name, phone, email or service..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="enquiry-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All statuses</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>

        <button
          className="enquiry-action-btn"
          onClick={loadEnquiries}
          title="Refresh"
          disabled={loading}
        >
          <RefreshCw size={16} />
        </button>
      </div>

      <div className="enquiry-table-wrap">
        <table className="enquiry-table">
          <thead>
            <tr>
              <th>Potential Client</th>
              <th>Service</th>
              <th>Event Date</th>
              <th>Budget</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6}>
                  <div className="enquiry-empty">Loading enquiries...</div>
                </td>
              </tr>
            ) : filteredEnquiries.length === 0 ? (
              <tr>
                <td colSpan={6}>
                  <div className="enquiry-empty">
                    <Users size={30} />
                    <p>No enquiries found.</p>
                    <span>Try changing your search or create a new enquiry.</span>
                  </div>
                </td>
              </tr>
            ) : (
              filteredEnquiries.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="enquiry-client-name">
                      {item.client_name}
                    </div>
                    <div className="enquiry-muted">{item.phone}</div>
                    <div className="enquiry-muted">{item.email || ''}</div>
                  </td>

                  <td>{item.service_type}</td>
                  <td>{formatDate(item.event_date)}</td>
                  <td>{formatCurrency(item.budget)}</td>

                  <td>
                    <span className={`enquiry-status ${STATUS_CLASS[item.status]}`}>
                      {item.status}
                    </span>
                  </td>

                  <td>
                    <button
                      className="enquiry-action-btn"
                      title="View details"
                      onClick={() => setSelectedEnquiry(item)}
                    >
                      <Eye size={15} />
                    </button>

                    <button
                      className="enquiry-action-btn"
                      title="Edit enquiry"
                      disabled={item.status === 'Converted'}
                      onClick={() => openEdit(item)}
                    >
                      <Pencil size={15} />
                    </button>

                    <button
                      className="enquiry-action-btn"
                      title="Delete enquiry"
                      disabled={
                        item.status === 'Converted' ||
                        actionLoading === item.id
                      }
                      onClick={() => deleteEnquiry(item)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="enquiry-muted" style={{ marginTop: 12 }}>
        Showing {filteredEnquiries.length} of {enquiries.length} enquiries
      </div>

      {showForm && (
        <div className="enquiry-modal-backdrop">
          <div className="enquiry-modal">
            <div className="enquiry-modal-header">
              <h2>{editingId ? 'Edit Enquiry' : 'Create New Enquiry'}</h2>
              <button
                className="enquiry-action-btn"
                onClick={() => setShowForm(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={saveEnquiry}>
              <div className="enquiry-form-grid">
                <div className="enquiry-field">
                  <label>Client Name *</label>
                  <input
                    required
                    value={form.client_name}
                    onChange={(e) => updateField('client_name', e.target.value)}
                    placeholder="Enter client name"
                  />
                </div>

                <div className="enquiry-field">
                  <label>Phone Number *</label>
                  <input
                    required
                    value={form.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    placeholder="Enter phone number"
                  />
                </div>

                <div className="enquiry-field">
                  <label>Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    placeholder="client@example.com"
                  />
                </div>

                <div className="enquiry-field">
                  <label>Service Required *</label>
                  <select
                    value={form.service_type}
                    onChange={(e) => updateField('service_type', e.target.value)}
                  >
                    <option>Wedding Photography</option>
                    <option>Pre-Wedding Photography</option>
                    <option>Engagement Photography</option>
                    <option>Portrait Photography</option>
                    <option>Event Photography</option>
                    <option>Wedding Films</option>
                    <option>Commercial Photography</option>
                    <option>Other</option>
                  </select>
                </div>

                <div className="enquiry-field">
                  <label>Event Date</label>
                  <input
                    type="date"
                    value={form.event_date}
                    onChange={(e) => updateField('event_date', e.target.value)}
                  />
                </div>

                <div className="enquiry-field">
                  <label>Location</label>
                  <input
                    value={form.location}
                    onChange={(e) => updateField('location', e.target.value)}
                    placeholder="Event location"
                  />
                </div>

                <div className="enquiry-field">
                  <label>Estimated Budget (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.budget}
                    onChange={(e) => updateField('budget', e.target.value)}
                    placeholder="e.g. 50000"
                  />
                </div>

                <div className="enquiry-field">
                  <label>Source</label>
                  <select
                    value={form.source}
                    onChange={(e) => updateField('source', e.target.value)}
                  >
                    <option>Website</option>
                    <option>Instagram</option>
                    <option>WhatsApp</option>
                    <option>Phone Call</option>
                    <option>Referral</option>
                    <option>Walk-in</option>
                    <option>Other</option>
                  </select>
                </div>

                <div className="enquiry-field full">
                  <label>Message / Requirements</label>
                  <textarea
                    value={form.message}
                    onChange={(e) => updateField('message', e.target.value)}
                    placeholder="Describe the client's requirements..."
                  />
                </div>
              </div>

              <div className="enquiry-form-actions">
                <button
                  type="button"
                  className="enquiry-secondary-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="enquiry-primary-btn"
                  disabled={saving}
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Enquiry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedEnquiry && (
        <div className="enquiry-modal-backdrop">
          <div className="enquiry-modal">
            <div className="enquiry-modal-header">
              <div>
                <h2>{selectedEnquiry.client_name}</h2>
                <span className={`enquiry-status ${STATUS_CLASS[selectedEnquiry.status]}`}>
                  {selectedEnquiry.status}
                </span>
              </div>

              <button
                className="enquiry-action-btn"
                onClick={() => setSelectedEnquiry(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="enquiry-detail-grid">
              <div className="enquiry-detail-item">
                <Phone size={17} />
                <div>
                  <strong>Phone</strong>
                  {selectedEnquiry.phone}
                </div>
              </div>

              <div className="enquiry-detail-item">
                <Mail size={17} />
                <div>
                  <strong>Email</strong>
                  {selectedEnquiry.email || 'Not provided'}
                </div>
              </div>

              <div className="enquiry-detail-item">
                <CalendarDays size={17} />
                <div>
                  <strong>Event Date</strong>
                  {formatDate(selectedEnquiry.event_date)}
                </div>
              </div>

              <div className="enquiry-detail-item">
                <MapPin size={17} />
                <div>
                  <strong>Location</strong>
                  {selectedEnquiry.location || 'Not provided'}
                </div>
              </div>

              <div className="enquiry-detail-item">
                <IndianRupee size={17} />
                <div>
                  <strong>Estimated Budget</strong>
                  {formatCurrency(selectedEnquiry.budget)}
                </div>
              </div>

              <div className="enquiry-detail-item">
                <MessageSquare size={17} />
                <div>
                  <strong>Service</strong>
                  {selectedEnquiry.service_type}
                </div>
              </div>

              <div className="enquiry-detail-item">
                <Clock size={17} />
                <div>
                  <strong>Received On</strong>
                  {formatDate(selectedEnquiry.created_at)}
                </div>
              </div>

              <div className="enquiry-detail-item">
                <Filter size={17} />
                <div>
                  <strong>Source</strong>
                  {selectedEnquiry.source}
                </div>
              </div>
            </div>

            <div className="enquiry-detail-message">
              <strong>Client Requirements</strong>
              <p>{selectedEnquiry.message || 'No additional requirements provided.'}</p>
            </div>

            <div className="enquiry-field" style={{ marginTop: 20 }}>
              <label>Update Enquiry Status</label>
              <select
                className="enquiry-select"
                value={selectedEnquiry.status}
                disabled={selectedEnquiry.status === 'Converted' || actionLoading === selectedEnquiry.id}
                onChange={(e) => changeStatus(
                  selectedEnquiry,
                  e.target.value as EnquiryStatus,
                )}
              >
                {STATUSES.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>

            <div className="enquiry-form-actions">
              {selectedEnquiry.status !== 'Converted' && (
                <>
                  <button
                    className="enquiry-secondary-btn"
                    onClick={() => openEdit(selectedEnquiry)}
                  >
                    <Pencil size={14} /> Edit
                  </button>

                  <button
                    className="enquiry-primary-btn"
                    disabled={actionLoading === selectedEnquiry.id}
                    onClick={() => convertEnquiry(selectedEnquiry)}
                  >
                    <UserPlus size={15} />
                    {actionLoading === selectedEnquiry.id ? 'Processing...' : 'Convert to Client'}
                  </button>
                </>
              )}

              {selectedEnquiry.status === 'Converted' && (
                <span className="enquiry-muted">
                  <CheckCircle2 size={15} /> Already converted to a client
                </span>
              )}

              <button
                className="enquiry-secondary-btn"
                onClick={() => setSelectedEnquiry(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {notice && (
        <div className={`enquiry-notice ${notice.type}`}>
          {notice.type === 'success' ? (
            <CheckCircle2 size={16} />
          ) : (
            <AlertCircle size={16} />
          )}
          {' '}{notice.message}
        </div>
      )}
    </div>
  )
}


