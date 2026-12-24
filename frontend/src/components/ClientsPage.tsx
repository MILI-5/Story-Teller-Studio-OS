
import { useEffect, useMemo, useState } from 'react'
import {
  Plus,
  Search,
  Users,
  UserRound,
  Building2,
  Phone,
  Mail,
  MapPin,
  Pencil,
  X,
  Eye,
  RefreshCw,
} from 'lucide-react'

import { api } from '../lib/api'

interface Client {
  id: number
  client_name: string
  phone: string
  email: string | null
  client_type: string
  company_name: string | null
  address: string | null
  notes: string | null
  status: string
  created_at: string
  updated_at: string
}

interface ClientForm {
  client_name: string
  phone: string
  email: string
  client_type: string
  company_name: string
  address: string
  notes: string
}

const emptyForm: ClientForm = {
  client_name: '',
  phone: '',
  email: '',
  client_type: 'Individual',
  company_name: '',
  address: '',
  notes: '',
}

const statuses = ['All', 'Active', 'Inactive', 'VIP']

const clientTypes = [
  'Individual',
  'Wedding',
  'Commercial',
  'Corporate',
]

function getErrorMessage(error: unknown): string {
  const err = error as {
    response?: {
      data?: {
        detail?: string | { msg?: string }[]
      }
    }
    message?: string
  }

  const detail = err.response?.data?.detail

  if (typeof detail === 'string') return detail

  if (Array.isArray(detail)) {
    return detail.map(item => item.msg || 'Invalid input').join(', ')
  }

  return err.message || 'Something went wrong.'
}

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingClient, setEditingClient] = useState<Client | null>(null)
  const [selectedClient, setSelectedClient] = useState<Client | null>(null)

  const [form, setForm] = useState<ClientForm>(emptyForm)

  const fetchClients = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await api.get<Client[]>('/api/clients/', {
        params: {
          search: search.trim() || undefined,
          status: statusFilter === 'All' ? undefined : statusFilter,
        },
      })

      setClients(response.data)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchClients()
    }, 300)

    return () => window.clearTimeout(timer)
  }, [search, statusFilter])

  const stats = useMemo(() => ({
    total: clients.length,
    active: clients.filter(c => c.status === 'Active').length,
    vip: clients.filter(c => c.status === 'VIP').length,
    inactive: clients.filter(c => c.status === 'Inactive').length,
  }), [clients])

  const openAddModal = () => {
    setEditingClient(null)
    setForm(emptyForm)
    setModalOpen(true)
  }

  const openEditModal = (client: Client) => {
    setEditingClient(client)

    setForm({
      client_name: client.client_name,
      phone: client.phone,
      email: client.email || '',
      client_type: client.client_type,
      company_name: client.company_name || '',
      address: client.address || '',
      notes: client.notes || '',
    })

    setSelectedClient(null)
    setModalOpen(true)
  }

  const closeModal = () => {
    setModalOpen(false)
    setEditingClient(null)
    setForm(emptyForm)
  }

  const handleFormChange = (
    field: keyof ClientForm,
    value: string,
  ) => {
    setForm(previous => ({
      ...previous,
      [field]: value,
    }))
  }

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    try {
      setSaving(true)
      setError('')

      const payload = {
        client_name: form.client_name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || null,
        client_type: form.client_type,
        company_name: form.company_name.trim() || null,
        address: form.address.trim() || null,
        notes: form.notes.trim() || null,
      }

      if (editingClient) {
        await api.put(
          `/api/clients/${editingClient.id}`,
          payload,
        )
      } else {
        await api.post('/api/clients/', payload)
      }

      closeModal()
      await fetchClients()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const handleStatusChange = async (
    client: Client,
    status: string,
  ) => {
    try {
      setError('')

      const response = await api.patch<Client>(
        `/api/clients/${client.id}/status`,
        { status },
      )

      setClients(previous =>
        previous.map(item =>
          item.id === client.id ? response.data : item,
        ),
      )

      if (selectedClient?.id === client.id) {
        setSelectedClient(response.data)
      }
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  }

  return (
    <div className="clients-page">

      {/* PAGE HEADING */}
      <div className="page-heading">
        <div>
          <p className="eyebrow">CLIENT RELATIONSHIPS</p>
          <h1>Client <em>directory.</em></h1>
          <p className="page-subtitle">
            Manage your studio's client relationships and contact information.
          </p>
        </div>

        <button
          className="primary-button"
          onClick={openAddModal}
        >
          <Plus size={16} />
          Add client
        </button>
      </div>

      {/* SUMMARY CARDS */}
      <section className="stats-grid">

        <article className="panel client-stat">
          <Users size={19} />
          <p>Total clients</p>
          <h2>{stats.total}</h2>
        </article>

        <article className="panel client-stat">
          <UserRound size={19} />
          <p>Active clients</p>
          <h2>{stats.active}</h2>
        </article>

        <article className="panel client-stat">
          <Building2 size={19} />
          <p>VIP clients</p>
          <h2>{stats.vip}</h2>
        </article>

        <article className="panel client-stat">
          <Users size={19} />
          <p>Inactive clients</p>
          <h2>{stats.inactive}</h2>
        </article>

      </section>

      {/* CLIENT DIRECTORY */}
      <section className="panel clients-directory">

        <div className="panel-heading">
          <div>
            <p className="eyebrow">STUDIO DATABASE</p>
            <h2>All clients</h2>
          </div>

          <button
            className="icon-button"
            onClick={fetchClients}
            aria-label="Refresh clients"
          >
            <RefreshCw size={16} />
          </button>
        </div>

        {/* SEARCH AND FILTER */}
        <div className="client-toolbar">

          <div className="client-search">
            <Search size={16} />

            <input
              type="text"
              placeholder="Search name, phone, email or company..."
              value={search}
              onChange={event => setSearch(event.target.value)}
            />
          </div>

          <select
            value={statusFilter}
            onChange={event => setStatusFilter(event.target.value)}
          >
            {statuses.map(status => (
              <option key={status} value={status}>
                {status === 'All' ? 'All statuses' : status}
              </option>
            ))}
          </select>

        </div>

        {/* ERROR */}
        {error && (
          <div className="client-error">
            {error}
          </div>
        )}

        {/* TABLE */}
        <div className="table-wrap">

          <table className="clients-table">

            <thead>
              <tr>
                <th>CLIENT</th>
                <th>CONTACT</th>
                <th>TYPE</th>
                <th>REGISTERED</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (

                <tr>
                  <td colSpan={6} className="empty-state">
                    Loading clients...
                  </td>
                </tr>

              ) : clients.length === 0 ? (

                <tr>
                  <td colSpan={6} className="empty-state">
                    No clients found. Add your first client to get started.
                  </td>
                </tr>

              ) : (

                clients.map(client => (

                  <tr key={client.id}>

                    <td>
                      <div className="client-table-name">
                        <div className="client-avatar">
                          {client.client_name.charAt(0).toUpperCase()}
                        </div>

                        <div>
                          <strong>{client.client_name}</strong>
                          <small>
                            {client.company_name || `Client #${client.id}`}
                          </small>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className="client-contact">
                        <span>
                          <Phone size={12} />
                          {client.phone}
                        </span>

                        {client.email && (
                          <span>
                            <Mail size={12} />
                            {client.email}
                          </span>
                        )}
                      </div>
                    </td>

                    <td>{client.client_type}</td>

                    <td>{formatDate(client.created_at)}</td>

                    <td>
                      <select
                        className={`client-status-select status-${client.status.toLowerCase()}`}
                        value={client.status}
                        onChange={event =>
                          handleStatusChange(client, event.target.value)
                        }
                        aria-label={`Change status for ${client.client_name}`}
                      >
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                        <option value="VIP">VIP</option>
                      </select>
                    </td>

                    <td>
                      <div className="client-actions">

                        <button
                          className="icon-button"
                          aria-label="View client"
                          onClick={() => setSelectedClient(client)}
                        >
                          <Eye size={15} />
                        </button>

                        <button
                          className="icon-button"
                          aria-label="Edit client"
                          onClick={() => openEditModal(client)}
                        >
                          <Pencil size={15} />
                        </button>

                      </div>
                    </td>

                  </tr>

                ))

              )}

            </tbody>

          </table>

        </div>

      </section>

      {/* ADD / EDIT MODAL */}
      {modalOpen && (

        <div
          className="client-modal-overlay"
          onMouseDown={event => {
            if (event.target === event.currentTarget) closeModal()
          }}
        >

          <div className="client-modal">

            <div className="client-modal-heading">
              <div>
                <p className="eyebrow">
                  CLIENT MANAGEMENT
                </p>

                <h2>
                  {editingClient ? 'Edit client' : 'Add new client'}
                </h2>
              </div>

              <button
                className="icon-button"
                onClick={closeModal}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave}>

              <div className="client-form-grid">

                <label>
                  Client name *
                  <input
                    required
                    minLength={2}
                    maxLength={150}
                    value={form.client_name}
                    onChange={event =>
                      handleFormChange('client_name', event.target.value)
                    }
                    placeholder="Enter client name"
                  />
                </label>

                <label>
                  Phone number *
                  <input
                    required
                    minLength={7}
                    maxLength={20}
                    value={form.phone}
                    onChange={event =>
                      handleFormChange('phone', event.target.value)
                    }
                    placeholder="+91 XXXXX XXXXX"
                  />
                </label>

                <label>
                  Email address
                  <input
                    type="email"
                    value={form.email}
                    onChange={event =>
                      handleFormChange('email', event.target.value)
                    }
                    placeholder="client@example.com"
                  />
                </label>

                <label>
                  Client type *
                  <select
                    value={form.client_type}
                    onChange={event =>
                      handleFormChange('client_type', event.target.value)
                    }
                  >
                    {clientTypes.map(type => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Company name
                  <input
                    value={form.company_name}
                    onChange={event =>
                      handleFormChange('company_name', event.target.value)
                    }
                    placeholder="Company or organisation"
                  />
                </label>

                <label>
                  Address
                  <input
                    value={form.address}
                    onChange={event =>
                      handleFormChange('address', event.target.value)
                    }
                    placeholder="Client address"
                  />
                </label>

                <label className="full-width">
                  Notes
                  <textarea
                    rows={3}
                    value={form.notes}
                    onChange={event =>
                      handleFormChange('notes', event.target.value)
                    }
                    placeholder="Additional client information..."
                  />
                </label>

              </div>

              <div className="client-modal-actions">

                <button
                  type="button"
                  className="secondary-button"
                  onClick={closeModal}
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
                    : editingClient
                      ? 'Save changes'
                      : 'Create client'}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      {/* CLIENT DETAILS MODAL */}
      {selectedClient && (

        <div
          className="client-modal-overlay"
          onMouseDown={event => {
            if (event.target === event.currentTarget) {
              setSelectedClient(null)
            }
          }}
        >

          <div className="client-modal client-details-modal">

            <div className="client-modal-heading">

              <div>
                <p className="eyebrow">CLIENT PROFILE</p>
                <h2>Client details</h2>
              </div>

              <button
                className="icon-button"
                onClick={() => setSelectedClient(null)}
                aria-label="Close details"
              >
                <X size={18} />
              </button>

            </div>

            <div className="client-profile-header">

              <div className="client-avatar large">
                {selectedClient.client_name.charAt(0).toUpperCase()}
              </div>

              <div>
                <h3>{selectedClient.client_name}</h3>
                <p>{selectedClient.client_type}</p>

                <span className={`status status-${selectedClient.status.toLowerCase()}`}>
                  {selectedClient.status}
                </span>
              </div>

            </div>

            <div className="client-detail-list">

              <div>
                <Phone size={16} />
                <span>
                  <small>PHONE</small>
                  {selectedClient.phone}
                </span>
              </div>

              {selectedClient.email && (
                <div>
                  <Mail size={16} />
                  <span>
                    <small>EMAIL</small>
                    {selectedClient.email}
                  </span>
                </div>
              )}

              {selectedClient.company_name && (
                <div>
                  <Building2 size={16} />
                  <span>
                    <small>COMPANY</small>
                    {selectedClient.company_name}
                  </span>
                </div>
              )}

              {selectedClient.address && (
                <div>
                  <MapPin size={16} />
                  <span>
                    <small>ADDRESS</small>
                    {selectedClient.address}
                  </span>
                </div>
              )}

              {selectedClient.notes && (
                <div className="client-notes">
                  <span>
                    <small>NOTES</small>
                    {selectedClient.notes}
                  </span>
                </div>
              )}

              <div>
                <Users size={16} />
                <span>
                  <small>REGISTERED ON</small>
                  {formatDate(selectedClient.created_at)}
                </span>
              </div>

            </div>

            <div className="client-modal-actions">

              <button
                className="secondary-button"
                onClick={() => setSelectedClient(null)}
              >
                Close
              </button>

              <button
                className="primary-button"
                onClick={() => openEditModal(selectedClient)}
              >
                <Pencil size={14} />
                Edit client
              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  )
}
