
import { useEffect, useMemo, useState } from 'react'
import {
  Plus,
  Search,
  Users,
  UserCheck,
  Clock,
  Eye,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  Mail,
  Phone,
  Briefcase,
} from 'lucide-react'

import { api } from '../lib/api'

type AvailabilityStatus = 'Available' | 'Busy' | 'Unavailable'
type EmploymentStatus = 'Active' | 'Inactive'
type EmploymentType = 'Full-time' | 'Part-time' | 'Freelance' | 'Contract'

interface TeamMember {
  id: number
  full_name: string
  email: string
  phone: string
  role: string
  specialization: string | null
  employment_type: EmploymentType
  availability_status: AvailabilityStatus
  employment_status: EmploymentStatus
  joined_date: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

interface TeamMemberForm {
  full_name: string
  email: string
  phone: string
  role: string
  specialization: string
  employment_type: EmploymentType
  availability_status: AvailabilityStatus
  employment_status: EmploymentStatus
  joined_date: string
  notes: string
}

const emptyForm: TeamMemberForm = {
  full_name: '',
  email: '',
  phone: '',
  role: '',
  specialization: '',
  employment_type: 'Full-time',
  availability_status: 'Available',
  employment_status: 'Active',
  joined_date: '',
  notes: '',
}

export default function TeamPage() {
  const [members, setMembers] = useState<TeamMember[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [availabilityFilter, setAvailabilityFilter] = useState('All')
  const [employmentFilter, setEmploymentFilter] = useState('All')

  const [showForm, setShowForm] = useState(false)
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null)
  const [viewingMember, setViewingMember] = useState<TeamMember | null>(null)

  const [form, setForm] = useState<TeamMemberForm>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const loadMembers = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await api.get('/api/team-members/')
      setMembers(response.data)
    } catch {
      setError('Unable to load team members. Please check the backend connection.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadMembers()
  }, [])

  const filteredMembers = useMemo(() => {
    const term = search.trim().toLowerCase()

    return members.filter(member => {
      const matchesSearch =
        !term ||
        member.full_name.toLowerCase().includes(term) ||
        member.email.toLowerCase().includes(term) ||
        member.phone.toLowerCase().includes(term) ||
        member.role.toLowerCase().includes(term) ||
        (member.specialization ?? '').toLowerCase().includes(term)

      const matchesAvailability =
        availabilityFilter === 'All' ||
        member.availability_status === availabilityFilter

      const matchesEmployment =
        employmentFilter === 'All' ||
        member.employment_status === employmentFilter

      return matchesSearch && matchesAvailability && matchesEmployment
    })
  }, [members, search, availabilityFilter, employmentFilter])

  const activeCount = members.filter(
    member => member.employment_status === 'Active',
  ).length

  const availableCount = members.filter(
    member =>
      member.availability_status === 'Available' &&
      member.employment_status === 'Active',
  ).length

  const busyCount = members.filter(
    member =>
      member.availability_status === 'Busy' &&
      member.employment_status === 'Active',
  ).length

  const openCreateForm = () => {
    setEditingMember(null)
    setForm(emptyForm)
    setFormError('')
    setShowForm(true)
  }

  const openEditForm = (member: TeamMember) => {
    setEditingMember(member)

    setForm({
      full_name: member.full_name,
      email: member.email,
      phone: member.phone,
      role: member.role,
      specialization: member.specialization ?? '',
      employment_type: member.employment_type,
      availability_status: member.availability_status,
      employment_status: member.employment_status,
      joined_date: member.joined_date ?? '',
      notes: member.notes ?? '',
    })

    setFormError('')
    setViewingMember(null)
    setShowForm(true)
  }

  const closeForm = () => {
    setShowForm(false)
    setEditingMember(null)
    setForm(emptyForm)
    setFormError('')
  }

  const handleInputChange = (
    field: keyof TeamMemberForm,
    value: string,
  ) => {
    setForm(previous => ({
      ...previous,
      [field]: value,
    }))
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    setSaving(true)
    setFormError('')

    const payload = {
      full_name: form.full_name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      role: form.role.trim(),
      specialization: form.specialization.trim() || null,
      employment_type: form.employment_type,
      availability_status: form.availability_status,
      employment_status: form.employment_status,
      joined_date: form.joined_date || null,
      notes: form.notes.trim() || null,
    }

    try {
      if (editingMember) {
        await api.put(
          `/api/team-members/${editingMember.id}`,
          payload,
        )
      } else {
        await api.post('/api/team-members/', payload)
      }

      closeForm()
      await loadMembers()
    } catch (err: any) {
      const message =
        err?.response?.data?.detail ||
        'Unable to save team member. Please try again.'

      setFormError(
        typeof message === 'string'
          ? message
          : 'Please check the entered information.',
      )
    } finally {
      setSaving(false)
    }
  }

  const updateAvailability = async (
    member: TeamMember,
    value: AvailabilityStatus,
  ) => {
    try {
      await api.patch(
        `/api/team-members/${member.id}/status`,
        {
          availability_status: value,
        },
      )

      await loadMembers()
    } catch {
      setError('Unable to update availability. Please try again.')
    }
  }

  const updateEmployment = async (
    member: TeamMember,
    value: EmploymentStatus,
  ) => {
    try {
      await api.patch(
        `/api/team-members/${member.id}/status`,
        {
          employment_status: value,
        },
      )

      await loadMembers()
    } catch {
      setError('Unable to update employment status. Please try again.')
    }
  }

  const deleteMember = async (member: TeamMember) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${member.full_name}? This action cannot be undone.`,
    )

    if (!confirmed) return

    try {
      await api.delete(`/api/team-members/${member.id}`)

      if (viewingMember?.id === member.id) {
        setViewingMember(null)
      }

      await loadMembers()
    } catch {
      setError('Unable to delete team member. Please try again.')
    }
  }

  const formatDate = (value: string | null) => {
    if (!value) return 'Not specified'

    return new Date(`${value}T00:00:00`).toLocaleDateString(
      'en-IN',
      {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      },
    )
  }

  return (
    <div className="team-page">

      {/* PAGE HEADER */}
      <div className="page-heading">

        <div>
          <p className="eyebrow">PEOPLE & OPERATIONS</p>

          <h1>
            Team <em>management.</em>
          </h1>

          <p className="page-subtitle">
            Manage your studio professionals, roles and availability.
          </p>
        </div>

        <button
          className="primary-button"
          onClick={openCreateForm}
        >
          <Plus size={16} />
          Add team member
        </button>

      </div>

      {/* SUMMARY CARDS */}
      <section className="team-stats-grid">

        <article className="panel team-stat-card">
          <div className="team-stat-icon">
            <Users size={19} />
          </div>

          <div>
            <p>Total team members</p>
            <h2>{members.length}</h2>
          </div>
        </article>

        <article className="panel team-stat-card">
          <div className="team-stat-icon">
            <UserCheck size={19} />
          </div>

          <div>
            <p>Active members</p>
            <h2>{activeCount}</h2>
          </div>
        </article>

        <article className="panel team-stat-card">
          <div className="team-stat-icon">
            <Clock size={19} />
          </div>

          <div>
            <p>Available members</p>
            <h2>{availableCount}</h2>
          </div>
        </article>

        <article className="panel team-stat-card">
          <div className="team-stat-icon">
            <Briefcase size={19} />
          </div>

          <div>
            <p>Currently busy</p>
            <h2>{busyCount}</h2>
          </div>
        </article>

      </section>

      {/* TEAM DIRECTORY */}
      <section className="panel team-directory">

        <div className="panel-heading">

          <div>
            <p className="eyebrow">STUDIO DIRECTORY</p>
            <h2>Team members</h2>
          </div>

          <button
            className="team-refresh-button"
            onClick={loadMembers}
            disabled={loading}
            title="Refresh team members"
          >
            <RefreshCw size={15} />
            Refresh
          </button>

        </div>

        {/* FILTERS */}
        <div className="team-toolbar">

          <div className="team-search">
            <Search size={16} />

            <input
              type="text"
              placeholder="Search name, email, role..."
              value={search}
              onChange={event => setSearch(event.target.value)}
            />
          </div>

          <select
            value={availabilityFilter}
            onChange={event => setAvailabilityFilter(event.target.value)}
          >
            <option value="All">All availability</option>
            <option value="Available">Available</option>
            <option value="Busy">Busy</option>
            <option value="Unavailable">Unavailable</option>
          </select>

          <select
            value={employmentFilter}
            onChange={event => setEmploymentFilter(event.target.value)}
          >
            <option value="All">All employment</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>

        </div>

        {/* ERROR */}
        {error && (
          <div className="team-error">
            <span>{error}</span>

            <button onClick={loadMembers}>
              Retry
            </button>
          </div>
        )}

        {/* LOADING */}
        {loading ? (

          <div className="team-empty-state">
            <RefreshCw size={22} className="team-loading-icon" />
            <p>Loading team members...</p>
          </div>

        ) : filteredMembers.length === 0 ? (

          <div className="team-empty-state">
            <Users size={30} />

            <h3>
              {members.length === 0
                ? 'No team members yet'
                : 'No matching team members'}
            </h3>

            <p>
              {members.length === 0
                ? 'Add your first studio professional to get started.'
                : 'Try changing your search or filters.'}
            </p>

            {members.length === 0 && (
              <button
                className="primary-button"
                onClick={openCreateForm}
              >
                <Plus size={15} />
                Add team member
              </button>
            )}
          </div>

        ) : (

          <div className="table-wrap">

            <table className="team-table">

              <thead>
                <tr>
                  <th>TEAM MEMBER</th>
                  <th>ROLE</th>
                  <th>EMPLOYMENT</th>
                  <th>AVAILABILITY</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>

              <tbody>

                {filteredMembers.map(member => (

                  <tr key={member.id}>

                    <td>
                      <div className="team-person-cell">

                        <div className="team-avatar">
                          {member.full_name
                            .split(' ')
                            .map(part => part[0])
                            .slice(0, 2)
                            .join('')
                            .toUpperCase()}
                        </div>

                        <div>
                          <strong>{member.full_name}</strong>
                          <span>{member.email}</span>
                        </div>

                      </div>
                    </td>

                    <td>
                      <div className="team-role-cell">
                        <strong>{member.role}</strong>
                        <span>
                          {member.specialization || 'General'}
                        </span>
                      </div>
                    </td>

                    <td>
                      {member.employment_type}
                    </td>

                    <td>
                      <select
                        className={`team-inline-select availability-${member.availability_status.toLowerCase()}`}
                        value={member.availability_status}
                        onChange={event =>
                          updateAvailability(
                            member,
                            event.target.value as AvailabilityStatus,
                          )
                        }
                        aria-label={`Availability for ${member.full_name}`}
                      >
                        <option value="Available">Available</option>
                        <option value="Busy">Busy</option>
                        <option value="Unavailable">Unavailable</option>
                      </select>
                    </td>

                    <td>
                      <select
                        className={`team-inline-select employment-${member.employment_status.toLowerCase()}`}
                        value={member.employment_status}
                        onChange={event =>
                          updateEmployment(
                            member,
                            event.target.value as EmploymentStatus,
                          )
                        }
                        aria-label={`Employment status for ${member.full_name}`}
                      >
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </td>

                    <td>
                      <div className="team-action-buttons">

                        <button
                          onClick={() => setViewingMember(member)}
                          title="View details"
                          aria-label="View details"
                        >
                          <Eye size={15} />
                        </button>

                        <button
                          onClick={() => openEditForm(member)}
                          title="Edit member"
                          aria-label="Edit member"
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          className="team-delete-action"
                          onClick={() => deleteMember(member)}
                          title="Delete member"
                          aria-label="Delete member"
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

        {!loading && filteredMembers.length > 0 && (
          <div className="team-table-footer">
            Showing {filteredMembers.length} of {members.length} team members
          </div>
        )}

      </section>

      {/* CREATE / EDIT MODAL */}
      {showForm && (

        <div
          className="team-modal-overlay"
          onMouseDown={event => {
            if (event.target === event.currentTarget) closeForm()
          }}
        >

          <div className="team-modal">

            <div className="team-modal-header">

              <div>
                <p className="eyebrow">
                  PEOPLE & OPERATIONS
                </p>

                <h2>
                  {editingMember ? 'Edit team member' : 'Add team member'}
                </h2>

                <p>
                  Enter the professional's studio information below.
                </p>
              </div>

              <button
                className="team-close-button"
                onClick={closeForm}
                aria-label="Close"
              >
                <X size={19} />
              </button>

            </div>

            {formError && (
              <div className="team-error">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit}>

              <div className="team-form-grid">

                <div className="team-form-field">
                  <label>Full name *</label>

                  <input
                    required
                    minLength={2}
                    maxLength={150}
                    value={form.full_name}
                    onChange={event =>
                      handleInputChange('full_name', event.target.value)
                    }
                    placeholder="Enter full name"
                  />
                </div>

                <div className="team-form-field">
                  <label>Email address *</label>

                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={event =>
                      handleInputChange('email', event.target.value)
                    }
                    placeholder="name@example.com"
                  />
                </div>

                <div className="team-form-field">
                  <label>Phone number *</label>

                  <input
                    required
                    minLength={7}
                    maxLength={30}
                    value={form.phone}
                    onChange={event =>
                      handleInputChange('phone', event.target.value)
                    }
                    placeholder="Enter phone number"
                  />
                </div>

                <div className="team-form-field">
                  <label>Professional role *</label>

                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    value={form.role}
                    onChange={event =>
                      handleInputChange('role', event.target.value)
                    }
                    placeholder="e.g. Lead Photographer"
                  />
                </div>

                <div className="team-form-field full">
                  <label>Specialization</label>

                  <input
                    value={form.specialization}
                    onChange={event =>
                      handleInputChange('specialization', event.target.value)
                    }
                    placeholder="e.g. Wedding and Cinematic Photography"
                  />
                </div>

                <div className="team-form-field">
                  <label>Employment type</label>

                  <select
                    value={form.employment_type}
                    onChange={event =>
                      handleInputChange('employment_type', event.target.value)
                    }
                  >
                    <option value="Full-time">Full-time</option>
                    <option value="Part-time">Part-time</option>
                    <option value="Freelance">Freelance</option>
                    <option value="Contract">Contract</option>
                  </select>
                </div>

                <div className="team-form-field">
                  <label>Availability</label>

                  <select
                    value={form.availability_status}
                    onChange={event =>
                      handleInputChange('availability_status', event.target.value)
                    }
                  >
                    <option value="Available">Available</option>
                    <option value="Busy">Busy</option>
                    <option value="Unavailable">Unavailable</option>
                  </select>
                </div>

                <div className="team-form-field">
                  <label>Employment status</label>

                  <select
                    value={form.employment_status}
                    onChange={event =>
                      handleInputChange('employment_status', event.target.value)
                    }
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>

                <div className="team-form-field">
                  <label>Joining date</label>

                  <input
                    type="date"
                    value={form.joined_date}
                    onChange={event =>
                      handleInputChange('joined_date', event.target.value)
                    }
                  />
                </div>

                <div className="team-form-field full">
                  <label>Additional notes</label>

                  <textarea
                    rows={3}
                    value={form.notes}
                    onChange={event =>
                      handleInputChange('notes', event.target.value)
                    }
                    placeholder="Add relevant professional information..."
                  />
                </div>

              </div>

              <div className="team-modal-actions">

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
                    : editingMember
                      ? 'Save changes'
                      : 'Create team member'}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      {/* VIEW DETAILS MODAL */}
      {viewingMember && (

        <div
          className="team-modal-overlay"
          onMouseDown={event => {
            if (event.target === event.currentTarget) {
              setViewingMember(null)
            }
          }}
        >

          <div className="team-modal team-details-modal">

            <div className="team-modal-header">

              <div>
                <p className="eyebrow">TEAM DIRECTORY</p>
                <h2>Member profile</h2>
              </div>

              <button
                className="team-close-button"
                onClick={() => setViewingMember(null)}
                aria-label="Close"
              >
                <X size={19} />
              </button>

            </div>

            <div className="team-profile-heading">

              <div className="team-profile-avatar">
                {viewingMember.full_name
                  .split(' ')
                  .map(part => part[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase()}
              </div>

              <div>
                <h3>{viewingMember.full_name}</h3>
                <p>{viewingMember.role}</p>
              </div>

            </div>

            <div className="team-detail-grid">

              <div className="team-detail-item">
                <span><Mail size={14} /> Email</span>
                <strong>{viewingMember.email}</strong>
              </div>

              <div className="team-detail-item">
                <span><Phone size={14} /> Phone</span>
                <strong>{viewingMember.phone}</strong>
              </div>

              <div className="team-detail-item">
                <span><Briefcase size={14} /> Employment type</span>
                <strong>{viewingMember.employment_type}</strong>
              </div>

              <div className="team-detail-item">
                <span>Specialization</span>
                <strong>{viewingMember.specialization || 'Not specified'}</strong>
              </div>

              <div className="team-detail-item">
                <span>Availability</span>
                <strong>{viewingMember.availability_status}</strong>
              </div>

              <div className="team-detail-item">
                <span>Employment status</span>
                <strong>{viewingMember.employment_status}</strong>
              </div>

              <div className="team-detail-item">
                <span>Joining date</span>
                <strong>{formatDate(viewingMember.joined_date)}</strong>
              </div>

              <div className="team-detail-item">
                <span>Member ID</span>
                <strong>TM-{String(viewingMember.id).padStart(4, '0')}</strong>
              </div>

            </div>

            {viewingMember.notes && (
              <div className="team-notes-box">
                <span>Additional notes</span>
                <p>{viewingMember.notes}</p>
              </div>
            )}

            <div className="team-modal-actions">

              <button
                className="secondary-button"
                onClick={() => setViewingMember(null)}
              >
                Close
              </button>

              <button
                className="primary-button"
                onClick={() => openEditForm(viewingMember)}
              >
                <Pencil size={14} />
                Edit member
              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  )
}

