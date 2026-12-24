
import { useEffect, useMemo, useState } from 'react'
import {
  Plus,
  Search,
  FileText,
  Eye,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  IndianRupee,
  CalendarDays,
  UserRound,
} from 'lucide-react'

import { api } from '../lib/api'

type QuotationStatus =
  | 'Draft'
  | 'Sent'
  | 'Accepted'
  | 'Rejected'
  | 'Expired'

interface Client {
  id: number
  client_name: string
  phone?: string | null
  email?: string | null
  client_type?: string
  company_name?: string | null
}

interface Quotation {
  id: number
  quotation_number: string
  client_id: number
  title: string
  service_type: string
  event_date: string | null
  location: string | null
  subtotal: string
  discount: string
  tax_percentage: string
  tax_amount: string
  total_amount: string
  valid_until: string | null
  status: QuotationStatus
  notes: string | null
  created_at: string
  updated_at: string
}

interface QuotationForm {
  client_id: string
  title: string
  service_type: string
  event_date: string
  location: string
  subtotal: string
  discount: string
  tax_percentage: string
  valid_until: string
  notes: string
}

const initialForm: QuotationForm = {
  client_id: '',
  title: '',
  service_type: 'Wedding Photography',
  event_date: '',
  location: '',
  subtotal: '',
  discount: '0',
  tax_percentage: '18',
  valid_until: '',
  notes: '',
}

const statuses: QuotationStatus[] = [
  'Draft',
  'Sent',
  'Accepted',
  'Rejected',
  'Expired',
]

const formatCurrency = (value: number | string) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(value) || 0)

const formatDate = (value: string | null) => {
  if (!value) return 'Not specified'

  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export default function QuotationsPage() {
  const [quotations, setQuotations] = useState<Quotation[]>([])
  const [clients, setClients] = useState<Client[]>([])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  const [showForm, setShowForm] = useState(false)
  const [editingQuotation, setEditingQuotation] =
    useState<Quotation | null>(null)

  const [selectedQuotation, setSelectedQuotation] =
    useState<Quotation | null>(null)

  const [form, setForm] = useState<QuotationForm>(initialForm)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const fetchData = async () => {
    try {
      setLoading(true)

      const [quotationResponse, clientResponse] = await Promise.all([
        api.get('/api/quotations/'),
        api.get('/api/clients/'),
      ])

      setQuotations(quotationResponse.data)
      setClients(clientResponse.data)
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        'Unable to load quotations. Please check your backend connection.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const getClientName = (clientId: number) => {
    const client = clients.find(item => item.id === clientId)
    return client?.client_name || `Client #${clientId}`
  }

  const calculations = useMemo(() => {
    const subtotal = Math.max(0, Number(form.subtotal) || 0)
    const discount = Math.max(0, Number(form.discount) || 0)
    const taxPercentage = Math.max(
      0,
      Math.min(100, Number(form.tax_percentage) || 0)
    )

    const taxableAmount = Math.max(0, subtotal - discount)
    const taxAmount = taxableAmount * taxPercentage / 100
    const total = taxableAmount + taxAmount

    return {
      subtotal,
      discount,
      taxableAmount,
      taxAmount,
      total,
    }
  }, [form.subtotal, form.discount, form.tax_percentage])

  const filteredQuotations = useMemo(() => {
    const term = search.toLowerCase().trim()

    return quotations.filter(item => {
      const matchesSearch =
        item.quotation_number.toLowerCase().includes(term) ||
        item.title.toLowerCase().includes(term) ||
        item.service_type.toLowerCase().includes(term) ||
        getClientName(item.client_id).toLowerCase().includes(term)

      const matchesStatus =
        statusFilter === 'All' || item.status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [quotations, search, statusFilter, clients])

  const stats = useMemo(() => ({
    total: quotations.length,
    draft: quotations.filter(q => q.status === 'Draft').length,
    sent: quotations.filter(q => q.status === 'Sent').length,
    accepted: quotations.filter(q => q.status === 'Accepted').length,
    value: quotations
      .filter(q => q.status === 'Accepted')
      .reduce((sum, q) => sum + Number(q.total_amount), 0),
  }), [quotations])

  const updateField = (
    field: keyof QuotationForm,
    value: string
  ) => {
    setForm(previous => ({
      ...previous,
      [field]: value,
    }))
  }

  const openCreateForm = () => {
    setEditingQuotation(null)
    setForm(initialForm)
    setError('')
    setSuccess('')
    setShowForm(true)
  }

  const openEditForm = (quotation: Quotation) => {
    setEditingQuotation(quotation)

    setForm({
      client_id: String(quotation.client_id),
      title: quotation.title,
      service_type: quotation.service_type,
      event_date: quotation.event_date || '',
      location: quotation.location || '',
      subtotal: String(quotation.subtotal),
      discount: String(quotation.discount),
      tax_percentage: String(quotation.tax_percentage),
      valid_until: quotation.valid_until || '',
      notes: quotation.notes || '',
    })

    setSelectedQuotation(null)
    setError('')
    setSuccess('')
    setShowForm(true)
  }

  const closeForm = () => {
    setShowForm(false)
    setEditingQuotation(null)
    setError('')
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!form.client_id) {
      setError('Please select a client.')
      return
    }

    if (calculations.discount > calculations.subtotal) {
      setError('Discount cannot exceed subtotal.')
      return
    }

    if (
      form.event_date &&
      form.valid_until &&
      form.valid_until < form.event_date
    ) {
      setError('Validity date cannot be before the event date.')
      return
    }

    const payload = {
      client_id: Number(form.client_id),
      title: form.title.trim(),
      service_type: form.service_type,
      event_date: form.event_date || null,
      location: form.location.trim() || null,
      subtotal: calculations.subtotal,
      discount: calculations.discount,
      tax_percentage: Number(form.tax_percentage) || 0,
      valid_until: form.valid_until || null,
      notes: form.notes.trim() || null,
    }

    try {
      setSaving(true)

      if (editingQuotation) {
        await api.put(
          `/api/quotations/${editingQuotation.id}`,
          payload
        )
        setSuccess('Quotation updated successfully.')
      } else {
        await api.post('/api/quotations/', payload)
        setSuccess('Quotation created successfully.')
      }

      closeForm()
      await fetchData()
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        'Unable to save quotation. Please try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  const handleStatusChange = async (
    quotation: Quotation,
    newStatus: QuotationStatus
  ) => {
    try {
      setError('')

      await api.patch(
        `/api/quotations/${quotation.id}/status`,
        { status: newStatus }
      )

      await fetchData()

      if (selectedQuotation?.id === quotation.id) {
        const response = await api.get(
          `/api/quotations/${quotation.id}`
        )
        setSelectedQuotation(response.data)
      }

      setSuccess(`Quotation status changed to ${newStatus}.`)
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        'Unable to update quotation status.'
      )
    }
  }

  const handleDelete = async (quotation: Quotation) => {
    const confirmed = window.confirm(
      `Delete quotation ${quotation.quotation_number}? This action cannot be undone.`
    )

    if (!confirmed) return

    try {
      await api.delete(`/api/quotations/${quotation.id}`)

      setSelectedQuotation(null)
      setSuccess('Quotation deleted successfully.')

      await fetchData()
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        'Unable to delete quotation.'
      )
    }
  }

  return (
    <div className="qt-page">

      {/* PAGE HEADER */}
      <div className="qt-header">
        <div>
          <p className="eyebrow">FINANCIAL MANAGEMENT</p>
          <h1>Quotations <em>& proposals.</em></h1>
          <p className="page-subtitle">
            Create, manage and track your studio quotations.
          </p>
        </div>

        <div className="qt-header-actions">
          <button
            className="qt-secondary-button"
            onClick={fetchData}
            disabled={loading}
          >
            <RefreshCw size={15} />
            Refresh
          </button>

          <button
            className="primary-button"
            onClick={openCreateForm}
          >
            <Plus size={16} />
            Create quotation
          </button>
        </div>
      </div>

      {/* NOTIFICATIONS */}
      {error && !showForm && (
        <div className="qt-alert qt-error">
          {String(error)}
          <button onClick={() => setError('')}>
            <X size={15} />
          </button>
        </div>
      )}

      {success && (
        <div className="qt-alert qt-success">
          {success}
          <button onClick={() => setSuccess('')}>
            <X size={15} />
          </button>
        </div>
      )}

      {/* STATISTICS */}
      <section className="qt-stats">

        <article className="qt-stat-card">
          <div className="qt-stat-icon">
            <FileText size={19} />
          </div>
          <p>Total quotations</p>
          <h2>{stats.total}</h2>
          <span>All recorded quotations</span>
        </article>

        <article className="qt-stat-card">
          <div className="qt-stat-icon">
            <FileText size={19} />
          </div>
          <p>Draft quotations</p>
          <h2>{stats.draft}</h2>
          <span>Awaiting finalisation</span>
        </article>

        <article className="qt-stat-card">
          <div className="qt-stat-icon">
            <CalendarDays size={19} />
          </div>
          <p>Sent quotations</p>
          <h2>{stats.sent}</h2>
          <span>Awaiting client response</span>
        </article>

        <article className="qt-stat-card">
          <div className="qt-stat-icon">
            <IndianRupee size={19} />
          </div>
          <p>Accepted value</p>
          <h2 className="qt-value">
            {formatCurrency(stats.value)}
          </h2>
          <span>Value of accepted quotations</span>
        </article>

      </section>

      {/* QUOTATION TABLE */}
      <section className="panel qt-table-panel">

        <div className="qt-toolbar">
          <div>
            <p className="eyebrow">STUDIO RECORDS</p>
            <h2>All quotations</h2>
          </div>

          <div className="qt-filters">

            <div className="qt-search">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search quotations..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
            >
              <option value="All">All statuses</option>
              {statuses.map(status => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

          </div>
        </div>

        {loading ? (
          <div className="qt-empty">
            <RefreshCw size={24} className="qt-loading-icon" />
            <p>Loading quotations...</p>
          </div>
        ) : filteredQuotations.length === 0 ? (
          <div className="qt-empty">
            <FileText size={34} />
            <h3>No quotations found</h3>
            <p>
              {quotations.length === 0
                ? 'Create your first quotation to get started.'
                : 'Try changing your search or status filter.'}
            </p>

            {quotations.length === 0 && (
              <button
                className="primary-button"
                onClick={openCreateForm}
              >
                <Plus size={15} />
                Create first quotation
              </button>
            )}
          </div>
        ) : (

          <div className="table-wrap">
            <table className="qt-table">
              <thead>
                <tr>
                  <th>QUOTATION</th>
                  <th>CLIENT</th>
                  <th>SERVICE</th>
                  <th>EVENT DATE</th>
                  <th>AMOUNT</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {filteredQuotations.map(quotation => (
                  <tr key={quotation.id}>

                    <td>
                      <strong className="qt-number">
                        {quotation.quotation_number}
                      </strong>
                      <small>{quotation.title}</small>
                    </td>

                    <td>
                      <span className="qt-client">
                        <UserRound size={14} />
                        {getClientName(quotation.client_id)}
                      </span>
                    </td>

                    <td>{quotation.service_type}</td>

                    <td>
                      {formatDate(quotation.event_date)}
                    </td>

                    <td>
                      <strong>
                        {formatCurrency(quotation.total_amount)}
                      </strong>
                    </td>

                    <td>
                      <span
                        className={`qt-status qt-status-${quotation.status.toLowerCase()}`}
                      >
                        {quotation.status}
                      </span>
                    </td>

                    <td>
                      <div className="qt-actions">

                        <button
                          title="View quotation"
                          onClick={() => setSelectedQuotation(quotation)}
                        >
                          <Eye size={15} />
                        </button>

                        {quotation.status === 'Draft' && (
                          <button
                            title="Edit quotation"
                            onClick={() => openEditForm(quotation)}
                          >
                            <Pencil size={15} />
                          </button>
                        )}

                        {quotation.status === 'Draft' && (
                          <button
                            title="Delete quotation"
                            className="qt-delete"
                            onClick={() => handleDelete(quotation)}
                          >
                            <Trash2 size={15} />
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

      {/* CREATE / EDIT MODAL */}
      {showForm && (
        <div className="qt-modal-backdrop">

          <div className="qt-modal">

            <div className="qt-modal-header">
              <div>
                <p className="eyebrow">
                  {editingQuotation ? 'EDIT RECORD' : 'NEW RECORD'}
                </p>

                <h2>
                  {editingQuotation
                    ? 'Edit quotation'
                    : 'Create quotation'}
                </h2>
              </div>

              <button
                className="qt-close"
                onClick={closeForm}
                type="button"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              {error && (
                <div className="qt-alert qt-error">
                  {String(error)}
                </div>
              )}

              <div className="qt-form-grid">

                <div className="qt-form-field qt-full">
                  <label>Client *</label>

                  <select
                    value={form.client_id}
                    onChange={e =>
                      updateField('client_id', e.target.value)
                    }
                    required
                  >
                    <option value="">Select a client</option>

                    {clients.map(client => (
                      <option key={client.id} value={client.id}>
                        {client.client_name}
                        {client.company_name
                          ? ` · ${client.company_name}`
                          : ''}
                      </option>
                    ))}
                  </select>

                  {clients.length === 0 && (
                    <small>
                      No clients found. Add a client before creating a quotation.
                    </small>
                  )}
                </div>

                <div className="qt-form-field qt-full">
                  <label>Quotation title *</label>

                  <input
                    value={form.title}
                    onChange={e =>
                      updateField('title', e.target.value)
                    }
                    placeholder="e.g. Premium Wedding Photography"
                    minLength={2}
                    maxLength={150}
                    required
                  />
                </div>

                <div className="qt-form-field">
                  <label>Service type *</label>

                  <select
                    value={form.service_type}
                    onChange={e =>
                      updateField('service_type', e.target.value)
                    }
                    required
                  >
                    <option>Wedding Photography</option>
                    <option>Pre-Wedding Photography</option>
                    <option>Engagement Photography</option>
                    <option>Event Photography</option>
                    <option>Commercial Photography</option>
                    <option>Product Photography</option>
                    <option>Videography</option>
                    <option>Cinematic Films</option>
                    <option>Other</option>
                  </select>
                </div>

                <div className="qt-form-field">
                  <label>Event date</label>

                  <input
                    type="date"
                    value={form.event_date}
                    onChange={e =>
                      updateField('event_date', e.target.value)
                    }
                  />
                </div>

                <div className="qt-form-field">
                  <label>Event location</label>

                  <input
                    value={form.location}
                    onChange={e =>
                      updateField('location', e.target.value)
                    }
                    placeholder="City or venue"
                    maxLength={200}
                  />
                </div>

                <div className="qt-form-field">
                  <label>Valid until</label>

                  <input
                    type="date"
                    min={form.event_date || undefined}
                    value={form.valid_until}
                    onChange={e =>
                      updateField('valid_until', e.target.value)
                    }
                  />
                </div>

                <div className="qt-form-section qt-full">
                  <h3>Financial breakdown</h3>
                  <p>Enter your service pricing and applicable adjustments.</p>
                </div>

                <div className="qt-form-field">
                  <label>Subtotal (₹) *</label>

                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.subtotal}
                    onChange={e =>
                      updateField('subtotal', e.target.value)
                    }
                    placeholder="50000"
                    required
                  />
                </div>

                <div className="qt-form-field">
                  <label>Discount (₹)</label>

                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.discount}
                    onChange={e =>
                      updateField('discount', e.target.value)
                    }
                  />
                </div>

                <div className="qt-form-field">
                  <label>Tax / GST (%)</label>

                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={form.tax_percentage}
                    onChange={e =>
                      updateField('tax_percentage', e.target.value)
                    }
                  />
                </div>

                <div className="qt-form-field qt-full">
                  <label>Additional notes</label>

                  <textarea
                    value={form.notes}
                    onChange={e =>
                      updateField('notes', e.target.value)
                    }
                    placeholder="Include package details, deliverables, payment terms..."
                    rows={3}
                  />
                </div>

              </div>

              {/* LIVE TOTALS */}
              <div className="qt-calculator">

                <div>
                  <span>Subtotal</span>
                  <strong>{formatCurrency(calculations.subtotal)}</strong>
                </div>

                <div>
                  <span>Discount</span>
                  <strong>- {formatCurrency(calculations.discount)}</strong>
                </div>

                <div>
                  <span>Taxable amount</span>
                  <strong>
                    {formatCurrency(calculations.taxableAmount)}
                  </strong>
                </div>

                <div>
                  <span>GST ({form.tax_percentage || 0}%)</span>
                  <strong>{formatCurrency(calculations.taxAmount)}</strong>
                </div>

                <div className="qt-calculator-total">
                  <span>Total quotation</span>
                  <strong>{formatCurrency(calculations.total)}</strong>
                </div>

              </div>

              <div className="qt-modal-footer">

                <button
                  type="button"
                  className="qt-secondary-button"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={
                    saving ||
                    clients.length === 0 ||
                    calculations.discount > calculations.subtotal
                  }
                >
                  {saving
                    ? 'Saving...'
                    : editingQuotation
                      ? 'Save changes'
                      : 'Create quotation'}
                </button>

              </div>

            </form>

          </div>
        </div>
      )}

      {/* QUOTATION DETAILS MODAL */}
      {selectedQuotation && (
        <div className="qt-modal-backdrop">

          <div className="qt-modal qt-detail-modal">

            <div className="qt-modal-header">
              <div>
                <p className="eyebrow">QUOTATION DETAILS</p>
                <h2>{selectedQuotation.quotation_number}</h2>
              </div>

              <button
                className="qt-close"
                onClick={() => setSelectedQuotation(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="qt-detail-content">

              <div className="qt-detail-title">
                <h3>{selectedQuotation.title}</h3>
                <span
                  className={`qt-status qt-status-${selectedQuotation.status.toLowerCase()}`}
                >
                  {selectedQuotation.status}
                </span>
              </div>

              <div className="qt-detail-grid">

                <div>
                  <span>Client</span>
                  <strong>
                    {getClientName(selectedQuotation.client_id)}
                  </strong>
                </div>

                <div>
                  <span>Service</span>
                  <strong>{selectedQuotation.service_type}</strong>
                </div>

                <div>
                  <span>Event date</span>
                  <strong>
                    {formatDate(selectedQuotation.event_date)}
                  </strong>
                </div>

                <div>
                  <span>Location</span>
                  <strong>
                    {selectedQuotation.location || 'Not specified'}
                  </strong>
                </div>

                <div>
                  <span>Valid until</span>
                  <strong>
                    {formatDate(selectedQuotation.valid_until)}
                  </strong>
                </div>

                <div>
                  <span>Created</span>
                  <strong>
                    {new Date(
                      selectedQuotation.created_at
                    ).toLocaleDateString('en-IN')}
                  </strong>
                </div>

              </div>

              <div className="qt-detail-financials">
                <h3>Financial breakdown</h3>

                <div>
                  <span>Subtotal</span>
                  <strong>
                    {formatCurrency(selectedQuotation.subtotal)}
                  </strong>
                </div>

                <div>
                  <span>Discount</span>
                  <strong>
                    - {formatCurrency(selectedQuotation.discount)}
                  </strong>
                </div>

                <div>
                  <span>
                    Tax ({selectedQuotation.tax_percentage}%)
                  </span>
                  <strong>
                    {formatCurrency(selectedQuotation.tax_amount)}
                  </strong>
                </div>

                <div className="qt-calculator-total">
                  <span>Total amount</span>
                  <strong>
                    {formatCurrency(selectedQuotation.total_amount)}
                  </strong>
                </div>
              </div>

              {selectedQuotation.notes && (
                <div className="qt-detail-notes">
                  <h3>Additional notes</h3>
                  <p>{selectedQuotation.notes}</p>
                </div>
              )}

              <div className="qt-detail-status">
                <label>Update quotation status</label>

                <select
                  value={selectedQuotation.status}
                  onChange={e =>
                    handleStatusChange(
                      selectedQuotation,
                      e.target.value as QuotationStatus
                    )
                  }
                >
                  {statuses.map(status => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

            </div>

            <div className="qt-modal-footer">

              {selectedQuotation.status === 'Draft' && (
                <>
                  <button
                    className="qt-secondary-button qt-danger-button"
                    onClick={() => handleDelete(selectedQuotation)}
                  >
                    <Trash2 size={15} />
                    Delete
                  </button>

                  <button
                    className="primary-button"
                    onClick={() => openEditForm(selectedQuotation)}
                  >
                    <Pencil size={15} />
                    Edit quotation
                  </button>
                </>
              )}

              <button
                className="qt-secondary-button"
                onClick={() => setSelectedQuotation(null)}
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
