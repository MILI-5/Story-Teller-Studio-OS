import { useEffect, useMemo, useState } from 'react'
import {
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  PackageCheck,
  Clock,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  CalendarDays,
  UserRound,
} from 'lucide-react'
import { api } from '../lib/api'

type DeliveryStatus = 'Preparing' | 'Ready' | 'Delivered'

interface Delivery {
  id: number
  delivery_number: string
  client_id: number
  project_id: number
  title: string
  description: string | null
  delivery_url: string | null
  status: DeliveryStatus
  delivery_date: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

interface Client {
  id: number
  client_name: string
}

interface Project {
  id: number
  project_number: string
  title: string
  client_id: number
}

interface DeliveryForm {
  client_id: string
  project_id: string
  title: string
  description: string
  delivery_url: string
  status: DeliveryStatus
  delivery_date: string
  notes: string
}

const emptyForm: DeliveryForm = {
  client_id: '',
  project_id: '',
  title: '',
  description: '',
  delivery_url: '',
  status: 'Preparing',
  delivery_date: '',
  notes: '',
}

const statuses: DeliveryStatus[] = [
  'Preparing',
  'Ready',
  'Delivered',
]

export default function DeliveriesPage() {
  const [deliveries, setDeliveries] = useState<Delivery[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<DeliveryForm>(emptyForm)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadData = async () => {
    setLoading(true)
    setError('')

    try {
      const [deliveryRes, clientRes, projectRes] = await Promise.all([
        api.get('/api/deliveries/'),
        api.get('/api/clients/'),
        api.get('/api/projects/'),
      ])

      setDeliveries(deliveryRes.data)
      setClients(clientRes.data)
      setProjects(projectRes.data)
    } catch (err: any) {
      setError(
        err.response?.data?.detail || 'Unable to load delivery records.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const clientName = (id: number) =>
    clients.find(client => client.id === id)?.client_name || 'Unknown client'

  const projectName = (id: number) =>
    projects.find(project => project.id === id)?.title || 'Unknown project'

  const filteredProjects = projects.filter(
    project => !form.client_id || project.client_id === Number(form.client_id)
  )

  const filteredDeliveries = useMemo(() => {
    const term = search.toLowerCase()

    return deliveries.filter(delivery => {
      const matchesSearch =
        delivery.title.toLowerCase().includes(term) ||
        delivery.delivery_number.toLowerCase().includes(term) ||
        clientName(delivery.client_id).toLowerCase().includes(term) ||
        projectName(delivery.project_id).toLowerCase().includes(term)

      const matchesStatus =
        filter === 'All' || delivery.status === filter

      return matchesSearch && matchesStatus
    })
  }, [deliveries, clients, projects, search, filter])

  const counts = {
    total: deliveries.length,
    preparing: deliveries.filter(d => d.status === 'Preparing').length,
    ready: deliveries.filter(d => d.status === 'Ready').length,
    delivered: deliveries.filter(d => d.status === 'Delivered').length,
  }

  const openCreate = () => {
    setEditingId(null)
    setForm(emptyForm)
    setError('')
    setMessage('')
    setShowForm(true)
  }

  const openEdit = (delivery: Delivery) => {
    setEditingId(delivery.id)
    setForm({
      client_id: String(delivery.client_id),
      project_id: String(delivery.project_id),
      title: delivery.title,
      description: delivery.description || '',
      delivery_url: delivery.delivery_url || '',
      status: delivery.status,
      delivery_date: delivery.delivery_date || '',
      notes: delivery.notes || '',
    })
    setError('')
    setMessage('')
    setShowForm(true)
  }

  const saveDelivery = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')

    try {
      const payload = {
        client_id: Number(form.client_id),
        project_id: Number(form.project_id),
        title: form.title.trim(),
        description: form.description || null,
        delivery_url: form.delivery_url.trim() || null,
        status: form.status,
        delivery_date: form.delivery_date || null,
        notes: form.notes || null,
      }

      if (editingId) {
        const { client_id, project_id, ...updates } = payload
        await api.put(`/api/deliveries/${editingId}`, updates)
        setMessage('Delivery updated successfully.')
      } else {
        await api.post('/api/deliveries/', payload)
        setMessage('Delivery created successfully.')
      }

      setShowForm(false)
      setForm(emptyForm)
      await loadData()
    } catch (err: any) {
      setError(
        err.response?.data?.detail || 'Unable to save delivery.'
      )
    } finally {
      setSaving(false)
    }
  }

  const deleteDelivery = async (id: number) => {
    if (!window.confirm('Delete this delivery record?')) return

    try {
      await api.delete(`/api/deliveries/${id}`)
      setDeliveries(previous => previous.filter(item => item.id !== id))
      setMessage('Delivery deleted successfully.')
    } catch (err: any) {
      setError(
        err.response?.data?.detail || 'Unable to delete delivery.'
      )
    }
  }

  const updateField = (
    field: keyof DeliveryForm,
    value: string
  ) => {
    setForm(previous => ({
      ...previous,
      [field]: value,
      ...(field === 'client_id' ? { project_id: '' } : {}),
    }))
  }

  const statusClass = (status: DeliveryStatus) =>
    `delivery-status delivery-${status.toLowerCase()}`

  return (
    <div className="page-content delivery-page">

      <div className="page-heading">
        <div>
          <p className="eyebrow">CLIENT EXPERIENCE</p>
          <h1>Final Deliveries</h1>
          <p className="page-subtitle">
            Manage final project files and client handovers.
          </p>
        </div>

        <button className="primary-button" onClick={openCreate}>
          <Plus size={17} /> New Delivery
        </button>
      </div>

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={17} /> {error}
        </div>
      )}

      {message && (
        <div className="alert alert-success">
          <CheckCircle2 size={17} /> {message}
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <span>Total Deliveries</span>
          <strong>{counts.total}</strong>
          <PackageCheck size={20} />
        </div>

        <div className="stat-card">
          <span>Preparing</span>
          <strong>{counts.preparing}</strong>
          <Clock size={20} />
        </div>

        <div className="stat-card">
          <span>Ready</span>
          <strong>{counts.ready}</strong>
          <PackageCheck size={20} />
        </div>

        <div className="stat-card">
          <span>Delivered</span>
          <strong>{counts.delivered}</strong>
          <CheckCircle2 size={20} />
        </div>
      </div>

      <div className="panel">
        <div className="toolbar">
          <div className="search-box">
            <Search size={17} />
            <input
              placeholder="Search deliveries, clients or projects..."
              value={search}
              onChange={event => setSearch(event.target.value)}
            />
          </div>

          <select
            value={filter}
            onChange={event => setFilter(event.target.value)}
          >
            <option value="All">All statuses</option>
            {statuses.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>

          <button
            className="secondary-button"
            onClick={loadData}
            disabled={loading}
          >
            <RefreshCw size={16} /> Refresh
          </button>
        </div>

        {loading ? (
          <div className="empty-state">Loading deliveries...</div>
        ) : filteredDeliveries.length === 0 ? (
          <div className="empty-state">
            <PackageCheck size={34} />
            <h3>No deliveries found</h3>
            <p>Create a delivery record to get started.</p>
          </div>
        ) : (
          <div className="delivery-list">
            {filteredDeliveries.map(delivery => (
              <div className="delivery-card" key={delivery.id}>
                <div className="delivery-card-main">
                  <div className="delivery-icon">
                    <PackageCheck size={22} />
                  </div>

                  <div className="delivery-info">
                    <div className="delivery-title-row">
                      <h3>{delivery.title}</h3>
                      <span className={statusClass(delivery.status)}>
                        {delivery.status}
                      </span>
                    </div>

                    <p className="delivery-number">
                      {delivery.delivery_number}
                    </p>

                    <div className="delivery-meta">
                      <span>
                        <UserRound size={14} />
                        {clientName(delivery.client_id)}
                      </span>
                      <span>
                        <PackageCheck size={14} />
                        {projectName(delivery.project_id)}
                      </span>
                      {delivery.delivery_date && (
                        <span>
                          <CalendarDays size={14} />
                          {delivery.delivery_date}
                        </span>
                      )}
                    </div>

                    {delivery.description && (
                      <p className="delivery-description">
                        {delivery.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="delivery-actions">
                  {delivery.delivery_url && (
                    <a
                      className="secondary-button"
                      href={delivery.delivery_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink size={15} /> Open Files
                    </a>
                  )}

                  <button
                    className="icon-button"
                    title="Edit delivery"
                    onClick={() => openEdit(delivery)}
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    className="icon-button danger"
                    title="Delete delivery"
                    onClick={() => deleteDelivery(delivery.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <div>
                <p className="eyebrow">CLIENT EXPERIENCE</p>
                <h2>{editingId ? 'Edit Delivery' : 'Create Delivery'}</h2>
              </div>

              <button
                className="icon-button"
                onClick={() => setShowForm(false)}
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={saveDelivery}>
              <div className="form-grid">

                <label>
                  Client *
                  <select
                    required
                    value={form.client_id}
                    disabled={Boolean(editingId)}
                    onChange={event =>
                      updateField('client_id', event.target.value)
                    }
                  >
                    <option value="">Select client</option>
                    {clients.map(client => (
                      <option key={client.id} value={client.id}>
                        {client.client_name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Project *
                  <select
                    required
                    value={form.project_id}
                    disabled={Boolean(editingId)}
                    onChange={event =>
                      updateField('project_id', event.target.value)
                    }
                  >
                    <option value="">Select project</option>
                    {filteredProjects.map(project => (
                      <option key={project.id} value={project.id}>
                        {project.project_number} — {project.title}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="full-width">
                  Delivery title *
                  <input
                    required
                    minLength={2}
                    maxLength={150}
                    value={form.title}
                    onChange={event =>
                      updateField('title', event.target.value)
                    }
                    placeholder="e.g. Wedding Final Photos"
                  />
                </label>

                <label className="full-width">
                  Description
                  <textarea
                    value={form.description}
                    onChange={event =>
                      updateField('description', event.target.value)
                    }
                    rows={3}
                  />
                </label>

                <label className="full-width">
                  Final delivery URL
                  <input
                    type="url"
                    value={form.delivery_url}
                    onChange={event =>
                      updateField('delivery_url', event.target.value)
                    }
                    placeholder="https://drive.google.com/..."
                  />
                </label>

                <label>
                  Status *
                  <select
                    value={form.status}
                    onChange={event =>
                      updateField('status', event.target.value)
                    }
                  >
                    {statuses.map(status => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Delivery date
                  <input
                    type="date"
                    value={form.delivery_date}
                    onChange={event =>
                      updateField('delivery_date', event.target.value)
                    }
                  />
                </label>

                <label className="full-width">
                  Internal notes
                  <textarea
                    value={form.notes}
                    onChange={event =>
                      updateField('notes', event.target.value)
                    }
                    rows={3}
                  />
                </label>
              </div>

              {error && (
                <div className="alert alert-error">{error}</div>
              )}

              <div className="modal-footer">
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
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Delivery'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  )
}
