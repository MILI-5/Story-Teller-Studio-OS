
import { useEffect, useMemo, useState } from 'react'
import { api } from '../lib/api'

interface Project {
  id: number
  project_number: string
  client_id: number
  booking_id: number | null
  title: string
  project_type: string
  description: string | null
  project_manager: string | null
  lead_photographer: string | null
  shoot_date: string | null
  deadline: string | null
  location: string | null
  status: string
  priority: string
  progress_percentage: number
  notes: string | null
  created_at: string
  updated_at: string
}

interface Client {
  id: number
  client_name: string
}

interface Booking {
  id: number
  booking_number: string
  client_id: number
  title: string
  service_type: string
  event_date: string
  location: string | null
  status: string
}

const statuses = [
  'Planning',
  'Scheduled',
  'Shooting',
  'Editing',
  'Review',
  'Completed',
  'On Hold',
  'Cancelled',
]

const priorities = ['Low', 'Normal', 'High', 'Urgent']

const emptyForm = {
  client_id: '',
  booking_id: '',
  title: '',
  project_type: '',
  description: '',
  project_manager: '',
  lead_photographer: '',
  shoot_date: '',
  deadline: '',
  location: '',
  status: 'Planning',
  priority: 'Normal',
  progress_percentage: 0,
  notes: '',
}

function getErrorMessage(error: any) {
  const detail = error?.response?.data?.detail

  if (Array.isArray(detail)) {
    return detail.map((item: any) => item.msg).join(', ')
  }

  return detail || error?.message || 'Something went wrong.'
}

function formatDate(value: string | null) {
  if (!value) return 'â€”'

  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  const [showForm, setShowForm] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [selectedProject, setSelectedProject] = useState<Project | null>(null)

  const [form, setForm] = useState(emptyForm)

  const loadData = async () => {
    try {
      setLoading(true)
      setError('')

      const [projectResponse, clientResponse, bookingResponse] =
        await Promise.all([
          api.get('/api/projects/'),
          api.get('/api/clients/'),
          api.get('/api/bookings/'),
        ])

      setProjects(projectResponse.data)
      setClients(clientResponse.data)
      setBookings(bookingResponse.data)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const filteredProjects = useMemo(() => {
    const term = search.toLowerCase().trim()

    return projects.filter((project) => {
      const matchesSearch =
        !term ||
        project.project_number.toLowerCase().includes(term) ||
        project.title.toLowerCase().includes(term) ||
        project.project_type.toLowerCase().includes(term) ||
        (project.project_manager || '').toLowerCase().includes(term) ||
        (project.lead_photographer || '').toLowerCase().includes(term)

      const matchesStatus =
        statusFilter === 'All' || project.status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [projects, search, statusFilter])

  const stats = useMemo(() => ({
    total: projects.length,
    active: projects.filter(
      (project) =>
        !['Completed', 'Cancelled', 'On Hold'].includes(project.status),
    ).length,
    editing: projects.filter((project) => project.status === 'Editing').length,
    completed: projects.filter((project) => project.status === 'Completed').length,
  }), [projects])
  const updateField = (
    field: keyof typeof emptyForm,
    value: string | number,
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }))
  }

  const handleBookingChange = (bookingId: string) => {
    const booking = bookings.find(
      (item) => String(item.id) === bookingId,
    )

    setForm((previous) => ({
      ...previous,
      booking_id: bookingId,
      ...(booking
        ? {
            client_id: String(booking.client_id),
            title: booking.title,
            project_type: booking.service_type,
            shoot_date: booking.event_date,
            location: booking.location || '',
          }
        : {}),
    }))
  }

  const openCreateForm = () => {
    setEditingProject(null)
    setForm(emptyForm)
    setError('')
    setShowForm(true)
  }

  const openEditForm = (project: Project) => {
    setEditingProject(project)

    setForm({
      client_id: String(project.client_id),
      booking_id: project.booking_id ? String(project.booking_id) : '',
      title: project.title,
      project_type: project.project_type,
      description: project.description || '',
      project_manager: project.project_manager || '',
      lead_photographer: project.lead_photographer || '',
      shoot_date: project.shoot_date || '',
      deadline: project.deadline || '',
      location: project.location || '',
      status: project.status,
      priority: project.priority,
      progress_percentage: project.progress_percentage,
      notes: project.notes || '',
    })

    setSelectedProject(null)
    setError('')
    setShowForm(true)
  }

  const closeForm = () => {
    setShowForm(false)
    setEditingProject(null)
    setForm(emptyForm)
    setError('')
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    try {
      setSaving(true)
      setError('')

      const payload = {
        client_id: Number(form.client_id),
        booking_id: form.booking_id ? Number(form.booking_id) : null,
        title: form.title.trim(),
        project_type: form.project_type.trim(),
        description: form.description.trim() || null,
        project_manager: form.project_manager.trim() || null,
        lead_photographer: form.lead_photographer.trim() || null,
        shoot_date: form.shoot_date || null,
        deadline: form.deadline || null,
        location: form.location.trim() || null,
        status: form.status,
        priority: form.priority,
        progress_percentage: Number(form.progress_percentage),
        notes: form.notes.trim() || null,
      }

      if (editingProject) {
        const { client_id, booking_id, ...updatePayload } = payload

        await api.put(
          `/api/projects/${editingProject.id}`,
          updatePayload,
        )
      } else {
        await api.post('/api/projects/', payload)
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
    project: Project,
    status: string,
  ) => {
    try {
      setError('')

      await api.patch(`/api/projects/${project.id}/status`, {
        status,
        progress_percentage:
          status === 'Completed'
            ? 100
            : project.progress_percentage,
      })

      await loadData()

      if (selectedProject?.id === project.id) {
        const response = await api.get(`/api/projects/${project.id}`)
        setSelectedProject(response.data)
      }
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const getClientName = (clientId: number) => {
    return clients.find((client) => client.id === clientId)?.client_name
      || `Client #${clientId}`
  }

  const getStatusClass = (status: string) => {
    return status.toLowerCase().replaceAll(' ', '-')
  }

  if (loading) {
    return (
      <div className="projects-page">
        <div className="projects-loading">Loading projects...</div>
      </div>
    )
  }

  return (
    <div className="projects-page">

      {/* PAGE HEADER */}
      <div className="projects-header">
        <div>
          <p className="eyebrow">PRODUCTION MANAGEMENT</p>
          <h1>Projects</h1>
          <p className="projects-subtitle">
            Manage photography projects, teams and production progress.
          </p>
        </div>

        <button
          className="primary-button"
          onClick={openCreateForm}
        >
          + Create project
        </button>
      </div>

      {error && (
        <div className="projects-error">
          {error}
        </div>
      )}

      {/* STATISTICS */}
      <div className="projects-stats-grid">
        <article className="panel project-stat-card">
          <span>Total projects</span>
          <strong>{stats.total}</strong>
          <small>All recorded projects</small>
        </article>

        <article className="panel project-stat-card">
          <span>Active projects</span>
          <strong>{stats.active}</strong>
          <small>Currently in production</small>
        </article>

        <article className="panel project-stat-card">
          <span>In editing</span>
          <strong>{stats.editing}</strong>
          <small>Post-production stage</small>
        </article>

        <article className="panel project-stat-card">
          <span>Completed</span>
          <strong>{stats.completed}</strong>
          <small>Finished projects</small>
        </article>
      </div>

      {/* PROJECT TABLE */}
      <section className="panel projects-table-panel">

        <div className="projects-toolbar">
          <div>
            <p className="eyebrow">PROJECT DIRECTORY</p>
            <h2>All projects</h2>
          </div>

          <div className="projects-filters">
            <input
              type="text"
              placeholder="Search projects..."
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

        <div className="projects-table-wrapper">
          <table className="projects-table">
            <thead>
              <tr>
                <th>Project</th>
                <th>Client</th>
                <th>Shoot date</th>
                <th>Deadline</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Progress</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredProjects.map((project) => (
                <tr key={project.id}>
                  <td>
                    <div className="project-name-cell">
                      <strong>{project.title}</strong>
                      <small>{project.project_number}</small>
                    </div>
                  </td>

                  <td>{getClientName(project.client_id)}</td>

                  <td>{formatDate(project.shoot_date)}</td>

                  <td>{formatDate(project.deadline)}</td>

                  <td>
                    <span className={`project-priority ${project.priority.toLowerCase()}`}>
                      {project.priority}
                    </span>
                  </td>

                  <td>
                    <span className={`project-status ${getStatusClass(project.status)}`}>
                      {project.status}
                    </span>
                  </td>

                  <td>
                    <div className="project-progress-cell">
                      <div className="project-progress-track">
                        <div
                          className="project-progress-fill"
                          style={{ width: `${project.progress_percentage}%` }}
                        />
                      </div>
                      <small>{project.progress_percentage}%</small>
                    </div>
                  </td>

                  <td>
                    <div className="project-actions">
                      <button
                        className="table-action-button"
                        onClick={() => setSelectedProject(project)}
                      >
                        View
                      </button>

                      {!['Completed', 'Cancelled'].includes(project.status) && (
                        <button
                          className="table-action-button"
                          onClick={() => openEditForm(project)}
                        >
                          Edit
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {filteredProjects.length === 0 && (
                <tr>
                  <td colSpan={8} className="projects-empty">
                    No projects found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="projects-table-footer">
          Showing {filteredProjects.length} of {projects.length} projects
        </div>
      </section>

      {/* CREATE / EDIT MODAL */}
      {showForm && (
        <div className="project-modal-backdrop">
          <div className="project-modal">

            <div className="project-modal-header">
              <div>
                <p className="eyebrow">
                  {editingProject ? 'UPDATE PROJECT' : 'NEW PROJECT'}
                </p>
                <h2>
                  {editingProject ? 'Edit project' : 'Create project'}
                </h2>
              </div>

              <button
                className="project-modal-close"
                onClick={closeForm}
                type="button"
              >
                Ã—
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <div className="project-form-grid">

                {!editingProject && (
                  <>
                    <label className="project-form-full">
                      Create from booking
                      <select
                        value={form.booking_id}
                        onChange={(event) => handleBookingChange(event.target.value)}
                      >
                        <option value="">No booking selected</option>
                        {bookings
                          .filter((booking) => !['Cancelled'].includes(booking.status))
                          .map((booking) => (
                            <option key={booking.id} value={booking.id}>
                              {booking.booking_number} â€” {booking.title}
                            </option>
                          ))}
                      </select>
                    </label>

                    <label>
                      Client *
                      <select
                        required
                        value={form.client_id}
                        onChange={(event) => {
                          setForm((previous) => ({
                            ...previous,
                            client_id: event.target.value,
                            booking_id: '',
                          }))
                        }}
                      >
                        <option value="">Select client</option>
                        {clients.map((client) => (
                          <option key={client.id} value={client.id}>
                            {client.client_name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </>
                )}

                <label>
                  Project title *
                  <input
                    required
                    minLength={2}
                    maxLength={150}
                    value={form.title}
                    onChange={(event) => updateField('title', event.target.value)}
                    placeholder="e.g. Premium Wedding Photography"
                  />
                </label>

                <label>
                  Project type *
                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    value={form.project_type}
                    onChange={(event) => updateField('project_type', event.target.value)}
                    placeholder="e.g. Wedding Photography"
                  />
                </label>

                <label>
                  Project manager
                  <input
                    value={form.project_manager}
                    onChange={(event) => updateField('project_manager', event.target.value)}
                    placeholder="Manager name"
                  />
                </label>

                <label>
                  Lead photographer
                  <input
                    value={form.lead_photographer}
                    onChange={(event) => updateField('lead_photographer', event.target.value)}
                    placeholder="Photographer name"
                  />
                </label>

                <label>
                  Shoot date
                  <input
                    type="date"
                    value={form.shoot_date}
                    onChange={(event) => updateField('shoot_date', event.target.value)}
                  />
                </label>

                <label>
                  Deadline
                  <input
                    type="date"
                    min={form.shoot_date || undefined}
                    value={form.deadline}
                    onChange={(event) => updateField('deadline', event.target.value)}
                  />
                </label>

                <label>
                  Location
                  <input
                    value={form.location}
                    onChange={(event) => updateField('location', event.target.value)}
                    placeholder="Project location"
                  />
                </label>

                <label>
                  Priority
                  <select
                    value={form.priority}
                    onChange={(event) => updateField('priority', event.target.value)}
                  >
                    {priorities.map((priority) => (
                      <option key={priority} value={priority}>
                        {priority}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Status
                  <select
                    value={form.status}
                    onChange={(event) => updateField('status', event.target.value)}
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Progress (%)
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={form.progress_percentage}
                    onChange={(event) =>
                      updateField('progress_percentage', Number(event.target.value))
                    }
                  />
                </label>

                <label className="project-form-full">
                  Description
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(event) => updateField('description', event.target.value)}
                    placeholder="Describe the project..."
                  />
                </label>

                <label className="project-form-full">
                  Internal notes
                  <textarea
                    rows={3}
                    value={form.notes}
                    onChange={(event) => updateField('notes', event.target.value)}
                    placeholder="Add internal project notes..."
                  />
                </label>

              </div>

              {error && (
                <div className="projects-error">
                  {error}
                </div>
              )}

              <div className="project-form-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={closeForm}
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
                    : editingProject
                      ? 'Save changes'
                      : 'Create project'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* PROJECT DETAILS MODAL */}
      {selectedProject && (
        <div className="project-modal-backdrop">
          <div className="project-modal project-details-modal">

            <div className="project-modal-header">
              <div>
                <p className="eyebrow">{selectedProject.project_number}</p>
                <h2>{selectedProject.title}</h2>
              </div>

              <button
                className="project-modal-close"
                onClick={() => setSelectedProject(null)}
              >
                Ã—
              </button>
            </div>

            <div className="project-details-content">

              <div className="project-details-badges">
                <span className={`project-status ${getStatusClass(selectedProject.status)}`}>
                  {selectedProject.status}
                </span>

                <span className={`project-priority ${selectedProject.priority.toLowerCase()}`}>
                  {selectedProject.priority} priority
                </span>
              </div>

              <div className="project-detail-grid">
                <div>
                  <small>Client</small>
                  <strong>{getClientName(selectedProject.client_id)}</strong>
                </div>

                <div>
                  <small>Project type</small>
                  <strong>{selectedProject.project_type}</strong>
                </div>

                <div>
                  <small>Project manager</small>
                  <strong>{selectedProject.project_manager || 'Not assigned'}</strong>
                </div>

                <div>
                  <small>Lead photographer</small>
                  <strong>{selectedProject.lead_photographer || 'Not assigned'}</strong>
                </div>

                <div>
                  <small>Shoot date</small>
                  <strong>{formatDate(selectedProject.shoot_date)}</strong>
                </div>

                <div>
                  <small>Deadline</small>
                  <strong>{formatDate(selectedProject.deadline)}</strong>
                </div>

                <div>
                  <small>Location</small>
                  <strong>{selectedProject.location || 'Not specified'}</strong>
                </div>

                <div>
                  <small>Booking ID</small>
                  <strong>{selectedProject.booking_id ?? 'Not linked'}</strong>
                </div>
              </div>

              <div className="project-detail-progress">
                <div>
                  <strong>Production progress</strong>
                  <span>{selectedProject.progress_percentage}%</span>
                </div>

                <div className="project-progress-track">
                  <div
                    className="project-progress-fill"
                    style={{ width: `${selectedProject.progress_percentage}%` }}
                  />
                </div>
              </div>

              <div className="project-detail-text">
                <small>Description</small>
                <p>{selectedProject.description || 'No description provided.'}</p>
              </div>

              <div className="project-detail-text">
                <small>Internal notes</small>
                <p>{selectedProject.notes || 'No notes added.'}</p>
              </div>

              {!['Completed', 'Cancelled'].includes(selectedProject.status) && (
                <div className="project-status-update">
                  <label>
                    Update project status
                    <select
                      value={selectedProject.status}
                      onChange={(event) =>
                        changeStatus(selectedProject, event.target.value)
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
              )}

            </div>

            <div className="project-form-actions">
              {!['Completed', 'Cancelled'].includes(selectedProject.status) && (
                <button
                  className="secondary-button"
                  onClick={() => openEditForm(selectedProject)}
                >
                  Edit project
                </button>
              )}

              <button
                className="primary-button"
                onClick={() => setSelectedProject(null)}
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

