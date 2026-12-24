
import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  Plus,
  Search,
  RefreshCw,
  Eye,
  Pencil,
  Trash2,
  X,
  Film,
  Clock,
  CheckCircle2,
  AlertCircle,
  User,
} from 'lucide-react'

import { api } from '../lib/api'

type EditingStatus =
  | 'Pending'
  | 'Assigned'
  | 'In Progress'
  | 'Quality Check'
  | 'Client Review'
  | 'Revision'
  | 'Completed'
  | 'On Hold'
  | 'Cancelled'

type EditingPriority = 'Low' | 'Normal' | 'High' | 'Urgent'

type EditingType =
  | 'Photo Editing'
  | 'Video Editing'
  | 'Cinematic Film'
  | 'Album Design'
  | 'Color Grading'
  | 'Retouching'
  | 'Photo Selection'
  | 'Other'

interface EditingTask {
  id: number
  task_number: string
  project_id: number
  title: string
  editing_type: EditingType
  assigned_editor_id: number | null
  priority: EditingPriority
  status: EditingStatus
  progress_percentage: number
  received_date: string | null
  deadline: string | null
  completed_date: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

interface Project {
  id: number
  project_number: string
  title: string
  status: string
}

interface TeamMember {
  id: number
  full_name: string
  role: string
  employment_status: string
  availability_status: string
}

interface EditingForm {
  project_id: string
  title: string
  editing_type: EditingType
  assigned_editor_id: string
  priority: EditingPriority
  status: EditingStatus
  progress_percentage: number
  received_date: string
  deadline: string
  completed_date: string
  notes: string
}

const editingStatuses: EditingStatus[] = [
  'Pending',
  'Assigned',
  'In Progress',
  'Quality Check',
  'Client Review',
  'Revision',
  'Completed',
  'On Hold',
  'Cancelled',
]

const editingTypes: EditingType[] = [
  'Photo Editing',
  'Video Editing',
  'Cinematic Film',
  'Album Design',
  'Color Grading',
  'Retouching',
  'Photo Selection',
  'Other',
]

const emptyForm: EditingForm = {
  project_id: '',
  title: '',
  editing_type: 'Photo Editing',
  assigned_editor_id: '',
  priority: 'Normal',
  status: 'Pending',
  progress_percentage: 0,
  received_date: '',
  deadline: '',
  completed_date: '',
  notes: '',
}

export default function EditingPage() {
  const [tasks, setTasks] = useState<EditingTask[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [members, setMembers] = useState<TeamMember[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [priorityFilter, setPriorityFilter] = useState('All')

  const [showForm, setShowForm] = useState(false)
  const [editingTask, setEditingTask] = useState<EditingTask | null>(null)
  const [viewingTask, setViewingTask] = useState<EditingTask | null>(null)

  const [form, setForm] = useState<EditingForm>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const loadData = async () => {
    try {
      setLoading(true)
      setError('')

      const [taskResponse, projectResponse, memberResponse] =
        await Promise.all([
          api.get('/api/editing-tasks/'),
          api.get('/api/projects/'),
          api.get('/api/team-members/'),
        ])

      setTasks(taskResponse.data)
      setProjects(projectResponse.data)
      setMembers(memberResponse.data)
    } catch {
      setError(
        'Unable to load editing workflow data. Please check the backend connection.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const activeEditors = members.filter(
    member => member.employment_status === 'Active',
  )

  const eligibleProjects = projects.filter(
    project =>
      project.status !== 'Completed' &&
      project.status !== 'Cancelled',
  )

  const filteredTasks = useMemo(() => {
    const term = search.trim().toLowerCase()

    return tasks.filter(task => {
      const project = projects.find(
        item => item.id === task.project_id,
      )

      const editor = members.find(
        item => item.id === task.assigned_editor_id,
      )

      const matchesSearch =
        !term ||
        task.task_number.toLowerCase().includes(term) ||
        task.title.toLowerCase().includes(term) ||
        task.editing_type.toLowerCase().includes(term) ||
        (project?.title ?? '').toLowerCase().includes(term) ||
        (editor?.full_name ?? '').toLowerCase().includes(term)

      const matchesStatus =
        statusFilter === 'All' ||
        task.status === statusFilter

      const matchesPriority =
        priorityFilter === 'All' ||
        task.priority === priorityFilter

      return matchesSearch && matchesStatus && matchesPriority
    })
  }, [tasks, projects, members, search, statusFilter, priorityFilter])

  const pendingCount = tasks.filter(
    task => ['Pending', 'Assigned'].includes(task.status),
  ).length

  const inProgressCount = tasks.filter(
    task =>
      ['In Progress', 'Quality Check', 'Client Review', 'Revision']
        .includes(task.status),
  ).length

  const completedCount = tasks.filter(
    task => task.status === 'Completed',
  ).length

  const overdueCount = tasks.filter(task => {
    if (
      !task.deadline ||
      ['Completed', 'Cancelled'].includes(task.status)
    ) {
      return false
    }

    return task.deadline < new Date().toISOString().slice(0, 10)
  }).length

  const getProjectName = (projectId: number) => {
    const project = projects.find(item => item.id === projectId)

    return project
      ? project.title
      : `Project #${projectId}`
  }

  const getEditorName = (editorId: number | null) => {
    if (!editorId) return 'Unassigned'

    const editor = members.find(item => item.id === editorId)

    return editor ? editor.full_name : `Editor #${editorId}`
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

  const openCreateForm = () => {
    setEditingTask(null)
    setForm({
      ...emptyForm,
      project_id: eligibleProjects[0]
        ? String(eligibleProjects[0].id)
        : '',
    })
    setFormError('')
    setViewingTask(null)
    setShowForm(true)
  }

  const openEditForm = (task: EditingTask) => {
    if (
      task.status === 'Completed' ||
      task.status === 'Cancelled'
    ) {
      setError(
        'Completed or cancelled editing tasks cannot be edited.',
      )
      return
    }

    setEditingTask(task)

    setForm({
      project_id: String(task.project_id),
      title: task.title,
      editing_type: task.editing_type,
      assigned_editor_id:
        task.assigned_editor_id === null
          ? ''
          : String(task.assigned_editor_id),
      priority: task.priority,
      status: task.status,
      progress_percentage: task.progress_percentage,
      received_date: task.received_date ?? '',
      deadline: task.deadline ?? '',
      completed_date: task.completed_date ?? '',
      notes: task.notes ?? '',
    })

    setFormError('')
    setViewingTask(null)
    setShowForm(true)
  }

  const closeForm = () => {
    setShowForm(false)
    setEditingTask(null)
    setForm(emptyForm)
    setFormError('')
  }

  const handleInputChange = (
    field: keyof EditingForm,
    value: string | number,
  ) => {
    setForm(previous => ({
      ...previous,
      [field]: value,
    }))
  }

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()

    setSaving(true)
    setFormError('')

    const payload = {
      project_id: Number(form.project_id),
      title: form.title.trim(),
      editing_type: form.editing_type,
      assigned_editor_id: form.assigned_editor_id
        ? Number(form.assigned_editor_id)
        : null,
      priority: form.priority,
      status: form.status,
      progress_percentage:
        form.status === 'Completed'
          ? 100
          : form.progress_percentage,
      received_date: form.received_date || null,
      deadline: form.deadline || null,
      completed_date:
        form.status === 'Completed'
          ? form.completed_date || null
          : null,
      notes: form.notes.trim() || null,
    }

    try {
      if (editingTask) {
        await api.put(
          `/api/editing-tasks/${editingTask.id}`,
          payload,
        )
      } else {
        await api.post('/api/editing-tasks/', payload)
      }

      closeForm()
      await loadData()
    } catch (err: any) {
      const message =
        err?.response?.data?.detail ||
        'Unable to save editing task. Please try again.'

      setFormError(
        typeof message === 'string'
          ? message
          : 'Please check the entered information.',
      )
    } finally {
      setSaving(false)
    }
  }

  const updateTaskStatus = async (
    task: EditingTask,
    status: EditingStatus,
  ) => {
    try {
      await api.patch(
        `/api/editing-tasks/${task.id}/status`,
        {
          status,
          ...(status === 'Completed'
            ? { progress_percentage: 100 }
            : {}),
        },
      )

      await loadData()
    } catch (err: any) {
      const message =
        err?.response?.data?.detail ||
        'Unable to update editing task status.'

      setError(
        typeof message === 'string'
          ? message
          : 'Please check the task information.',
      )
    }
  }

  const deleteTask = async (task: EditingTask) => {
    if (task.status !== 'Cancelled') {
      setError(
        'Only cancelled editing tasks can be deleted.',
      )
      return
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete ${task.task_number}? This action cannot be undone.`,
    )

    if (!confirmed) return

    try {
      await api.delete(`/api/editing-tasks/${task.id}`)

      if (viewingTask?.id === task.id) {
        setViewingTask(null)
      }

      await loadData()
    } catch (err: any) {
      const message =
        err?.response?.data?.detail ||
        'Unable to delete editing task.'

      setError(
        typeof message === 'string'
          ? message
          : 'Unable to delete editing task.',
      )
    }
  }

  const getStatusClass = (status: string) =>
    status.toLowerCase().replaceAll(' ', '-')

  const getPriorityClass = (priority: string) =>
    priority.toLowerCase()

  return (
    <div className="editing-page">

      {/* PAGE HEADER */}
      <div className="page-heading">

        <div>
          <p className="eyebrow">
            PRODUCTION & POST-PRODUCTION
          </p>

          <h1>
            Editing <em>workflow.</em>
          </h1>

          <p className="page-subtitle">
            Manage editing assignments, production progress and delivery deadlines.
          </p>
        </div>

        <button
          className="primary-button"
          onClick={openCreateForm}
          disabled={eligibleProjects.length === 0}
        >
          <Plus size={16} />
          Create editing task
        </button>

      </div>

      {/* SUMMARY CARDS */}
      <section className="editing-stats-grid">

        <article className="panel editing-stat-card">
          <div className="editing-stat-icon">
            <Film size={19} />
          </div>

          <div>
            <p>Total editing tasks</p>
            <h2>{tasks.length}</h2>
          </div>
        </article>

        <article className="panel editing-stat-card">
          <div className="editing-stat-icon">
            <Clock size={19} />
          </div>

          <div>
            <p>Pending assignments</p>
            <h2>{pendingCount}</h2>
          </div>
        </article>

        <article className="panel editing-stat-card">
          <div className="editing-stat-icon">
            <CheckCircle2 size={19} />
          </div>

          <div>
            <p>In production</p>
            <h2>{inProgressCount}</h2>
          </div>
        </article>

        <article className="panel editing-stat-card">
          <div className="editing-stat-icon">
            <AlertCircle size={19} />
          </div>

          <div>
            <p>Overdue tasks</p>
            <h2>{overdueCount}</h2>
          </div>
        </article>

      </section>

      {/* PRODUCTION OVERVIEW */}
      <section className="editing-overview-grid">

        <article className="panel editing-overview-card">

          <div>
            <p className="eyebrow">PRODUCTION OVERVIEW</p>
            <h2>Completed assignments</h2>
            <p>Tasks successfully marked as completed.</p>
          </div>

          <div className="editing-overview-number">
            {completedCount}
          </div>

        </article>

        <article className="panel editing-overview-card">

          <div>
            <p className="eyebrow">EDITOR DIRECTORY</p>
            <h2>Active editing professionals</h2>
            <p>Team members eligible for editing assignments.</p>
          </div>

          <div className="editing-overview-number">
            {activeEditors.length}
          </div>

        </article>

      </section>

      {/* EDITING TASK DIRECTORY */}
      <section className="panel editing-directory">

        <div className="panel-heading">

          <div>
            <p className="eyebrow">STUDIO PRODUCTION</p>
            <h2>Editing assignments</h2>
          </div>

          <button
            className="editing-refresh-button"
            onClick={loadData}
            disabled={loading}
            title="Refresh editing tasks"
          >
            <RefreshCw size={15} />
            Refresh
          </button>

        </div>

        {/* FILTERS */}
        <div className="editing-toolbar">

          <div className="editing-search">
            <Search size={16} />

            <input
              type="text"
              placeholder="Search task, project, editor..."
              value={search}
              onChange={event => setSearch(event.target.value)}
            />
          </div>

          <select
            value={statusFilter}
            onChange={event => setStatusFilter(event.target.value)}
          >
            <option value="All">All statuses</option>

            {editingStatuses.map(status => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={event => setPriorityFilter(event.target.value)}
          >
            <option value="All">All priorities</option>
            <option value="Low">Low</option>
            <option value="Normal">Normal</option>
            <option value="High">High</option>
            <option value="Urgent">Urgent</option>
          </select>

        </div>

        {/* ERROR */}
        {error && (
          <div className="editing-error">
            <span>{error}</span>

            <button onClick={() => setError('')}>
              Dismiss
            </button>
          </div>
        )}

        {/* LOADING */}
        {loading ? (

          <div className="editing-empty-state">
            <RefreshCw
              size={22}
              className="editing-loading-icon"
            />
            <p>Loading editing workflow...</p>
          </div>

        ) : filteredTasks.length === 0 ? (

          <div className="editing-empty-state">
            <Film size={30} />

            <h3>
              {tasks.length === 0
                ? 'No editing tasks yet'
                : 'No matching editing tasks'}
            </h3>

            <p>
              {tasks.length === 0
                ? 'Create your first editing assignment to get started.'
                : 'Try changing your search or filters.'}
            </p>

            {tasks.length === 0 && (
              <button
                className="primary-button"
                onClick={openCreateForm}
                disabled={eligibleProjects.length === 0}
              >
                <Plus size={15} />
                Create editing task
              </button>
            )}
          </div>

        ) : (

          <div className="table-wrap">

            <table className="editing-table">

              <thead>
                <tr>
                  <th>TASK</th>
                  <th>PROJECT</th>
                  <th>ASSIGNED EDITOR</th>
                  <th>PRIORITY</th>
                  <th>PROGRESS</th>
                  <th>DEADLINE</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>

              <tbody>

                {filteredTasks.map(task => (

                  <tr key={task.id}>

                    <td>
                      <div className="editing-task-cell">
                        <strong>{task.title}</strong>
                        <span>{task.task_number}</span>
                        <small>{task.editing_type}</small>
                      </div>
                    </td>

                    <td>
                      <span className="editing-project-name">
                        {getProjectName(task.project_id)}
                      </span>
                    </td>

                    <td>
                      <div className="editing-editor-cell">
                        <User size={14} />
                        {getEditorName(task.assigned_editor_id)}
                      </div>
                    </td>

                    <td>
                      <span
                        className={`editing-priority priority-${getPriorityClass(task.priority)}`}
                      >
                        {task.priority}
                      </span>
                    </td>

                    <td>
                      <div className="editing-progress-cell">
                        <div className="editing-progress-track">
                          <div
                            className="editing-progress-fill"
                            style={{
                              width: `${task.progress_percentage}%`,
                            }}
                          />
                        </div>

                        <span>{task.progress_percentage}%</span>
                      </div>
                    </td>

                    <td>
                      {formatDate(task.deadline)}
                    </td>

                    <td>
                      <span
                        className={`status status-${getStatusClass(task.status)}`}
                      >
                        {task.status}
                      </span>
                    </td>

                    <td>
                      <div className="editing-action-buttons">

                        <button
                          onClick={() => setViewingTask(task)}
                          title="View details"
                          aria-label="View details"
                        >
                          <Eye size={15} />
                        </button>

                        {task.status !== 'Completed' &&
                          task.status !== 'Cancelled' && (
                            <button
                              onClick={() => openEditForm(task)}
                              title="Edit task"
                              aria-label="Edit task"
                            >
                              <Pencil size={15} />
                            </button>
                          )}

                        {task.status === 'Cancelled' && (
                          <button
                            className="editing-delete-action"
                            onClick={() => deleteTask(task)}
                            title="Delete cancelled task"
                            aria-label="Delete task"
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

        {!loading && filteredTasks.length > 0 && (
          <div className="editing-table-footer">
            Showing {filteredTasks.length} of {tasks.length} editing tasks
          </div>
        )}

      </section>

      {/* CREATE / EDIT MODAL */}
      {showForm && (

        <div
          className="editing-modal-overlay"
          onMouseDown={event => {
            if (event.target === event.currentTarget) {
              closeForm()
            }
          }}
        >

          <div className="editing-modal">

            <div className="editing-modal-header">

              <div>
                <p className="eyebrow">
                  PRODUCTION & POST-PRODUCTION
                </p>

                <h2>
                  {editingTask
                    ? 'Edit editing task'
                    : 'Create editing task'}
                </h2>

                <p>
                  Configure the editing assignment and production schedule.
                </p>
              </div>

              <button
                className="editing-close-button"
                onClick={closeForm}
                aria-label="Close"
              >
                <X size={19} />
              </button>

            </div>

            {formError && (
              <div className="editing-error">
                {formError}
              </div>
            )}

            {eligibleProjects.length === 0 && !editingTask && (
              <div className="editing-error">
                No eligible projects are available. Create an active project first.
              </div>
            )}

            <form onSubmit={handleSubmit}>

              <div className="editing-form-grid">

                <div className="editing-form-field full">
                  <label>Project *</label>

                  <select
                    required
                    value={form.project_id}
                    onChange={event =>
                      handleInputChange('project_id', event.target.value)
                    }
                  >
                    <option value="">Select project</option>

                    {projects.map(project => (
                      <option
                        key={project.id}
                        value={project.id}
                        disabled={
                          project.status === 'Completed' ||
                          project.status === 'Cancelled'
                        }
                      >
                        {project.project_number} â€” {project.title}
                        {project.status === 'Completed' ||
                        project.status === 'Cancelled'
                          ? ` (${project.status})`
                          : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="editing-form-field full">
                  <label>Editing task title *</label>

                  <input
                    required
                    minLength={2}
                    maxLength={200}
                    value={form.title}
                    onChange={event =>
                      handleInputChange('title', event.target.value)
                    }
                    placeholder="e.g. Wedding photo selection and colour correction"
                  />
                </div>

                <div className="editing-form-field">
                  <label>Editing type *</label>

                  <select
                    required
                    value={form.editing_type}
                    onChange={event =>
                      handleInputChange(
                        'editing_type',
                        event.target.value,
                      )
                    }
                  >
                    {editingTypes.map(type => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="editing-form-field">
                  <label>Assigned editor</label>

                  <select
                    value={form.assigned_editor_id}
                    onChange={event =>
                      handleInputChange(
                        'assigned_editor_id',
                        event.target.value,
                      )
                    }
                  >
                    <option value="">Unassigned</option>

                    {activeEditors.map(member => (
                      <option key={member.id} value={member.id}>
                        {member.full_name} â€” {member.role}
                      </option>
                    ))}
                  </select>

                  <small>
                    Only active team members are available for assignment.
                  </small>
                </div>

                <div className="editing-form-field">
                  <label>Priority</label>

                  <select
                    value={form.priority}
                    onChange={event =>
                      handleInputChange('priority', event.target.value)
                    }
                  >
                    <option value="Low">Low</option>
                    <option value="Normal">Normal</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>

                <div className="editing-form-field">
                  <label>Status</label>

                  <select
                    value={form.status}
                    onChange={event => {
                      const status = event.target.value as EditingStatus

                      setForm(previous => ({
                        ...previous,
                        status,
                        progress_percentage:
                          status === 'Completed'
                            ? 100
                            : status === 'Pending'
                              ? 0
                              : previous.progress_percentage,
                      }))
                    }}
                  >
                    {editingStatuses
                      .filter(status => status !== 'Completed')
                      .map(status => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}

                    <option value="Completed">Completed</option>
                  </select>
                </div>

                <div className="editing-form-field">
                  <label>Progress (%)</label>

                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    disabled={form.status === 'Completed'}
                    value={form.progress_percentage}
                    onChange={event =>
                      handleInputChange(
                        'progress_percentage',
                        Number(event.target.value),
                      )
                    }
                  />

                  {form.status === 'Completed' && (
                    <small>
                      Completed tasks automatically reach 100%.
                    </small>
                  )}
                </div>

                <div className="editing-form-field">
                  <label>Received date</label>

                  <input
                    type="date"
                    value={form.received_date}
                    onChange={event =>
                      handleInputChange(
                        'received_date',
                        event.target.value,
                      )
                    }
                  />
                </div>

                <div className="editing-form-field">
                  <label>Deadline</label>

                  <input
                    type="date"
                    value={form.deadline}
                    min={form.received_date || undefined}
                    onChange={event =>
                      handleInputChange('deadline', event.target.value)
                    }
                  />
                </div>

                <div className="editing-form-field">
                  <label>Completion date</label>

                  <input
                    type="date"
                    disabled={form.status !== 'Completed'}
                    value={form.completed_date}
                    onChange={event =>
                      handleInputChange(
                        'completed_date',
                        event.target.value,
                      )
                    }
                  />
                </div>

                <div className="editing-form-field full">
                  <label>Production notes</label>

                  <textarea
                    rows={4}
                    value={form.notes}
                    onChange={event =>
                      handleInputChange('notes', event.target.value)
                    }
                    placeholder="Add editing instructions, requirements or production notes..."
                  />
                </div>

              </div>

              <div className="editing-modal-actions">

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
                  disabled={
                    saving ||
                    (!editingTask && eligibleProjects.length === 0)
                  }
                >
                  {saving
                    ? 'Saving...'
                    : editingTask
                      ? 'Save changes'
                      : 'Create editing task'}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      {/* VIEW DETAILS MODAL */}
      {viewingTask && (

        <div
          className="editing-modal-overlay"
          onMouseDown={event => {
            if (event.target === event.currentTarget) {
              setViewingTask(null)
            }
          }}
        >

          <div className="editing-modal editing-details-modal">

            <div className="editing-modal-header">

              <div>
                <p className="eyebrow">EDITING WORKFLOW</p>
                <h2>Task details</h2>
                <p>{viewingTask.task_number}</p>
              </div>

              <button
                className="editing-close-button"
                onClick={() => setViewingTask(null)}
                aria-label="Close"
              >
                <X size={19} />
              </button>

            </div>

            <div className="editing-profile-heading">

              <div className="editing-profile-icon">
                <Film size={23} />
              </div>

              <div>
                <h3>{viewingTask.title}</h3>
                <p>{viewingTask.editing_type}</p>
              </div>

            </div>

            <div className="editing-detail-grid">

              <div className="editing-detail-item">
                <span>Project</span>
                <strong>
                  {getProjectName(viewingTask.project_id)}
                </strong>
              </div>

              <div className="editing-detail-item">
                <span>Assigned editor</span>
                <strong>
                  {getEditorName(viewingTask.assigned_editor_id)}
                </strong>
              </div>

              <div className="editing-detail-item">
                <span>Priority</span>
                <strong>{viewingTask.priority}</strong>
              </div>

              <div className="editing-detail-item">
                <span>Status</span>
                <strong>{viewingTask.status}</strong>
              </div>

              <div className="editing-detail-item">
                <span>Received date</span>
                <strong>{formatDate(viewingTask.received_date)}</strong>
              </div>

              <div className="editing-detail-item">
                <span>Deadline</span>
                <strong>{formatDate(viewingTask.deadline)}</strong>
              </div>

              <div className="editing-detail-item">
                <span>Completed date</span>
                <strong>{formatDate(viewingTask.completed_date)}</strong>
              </div>

              <div className="editing-detail-item">
                <span>Task ID</span>
                <strong>
                  ED-{String(viewingTask.id).padStart(4, '0')}
                </strong>
              </div>

            </div>

            <div className="editing-detail-progress">

              <div>
                <span>Production progress</span>
                <strong>
                  {viewingTask.progress_percentage}%
                </strong>
              </div>

              <div className="editing-progress-track">
                <div
                  className="editing-progress-fill"
                  style={{
                    width: `${viewingTask.progress_percentage}%`,
                  }}
                />
              </div>

            </div>

            {viewingTask.notes && (
              <div className="editing-notes-box">
                <span>Production notes</span>
                <p>{viewingTask.notes}</p>
              </div>
            )}

            {viewingTask.status !== 'Completed' &&
              viewingTask.status !== 'Cancelled' && (

                <div className="editing-status-control">

                  <label>Update task status</label>

                  <select
                    value={viewingTask.status}
                    onChange={event =>
                      updateTaskStatus(
                        viewingTask,
                        event.target.value as EditingStatus,
                      )
                    }
                  >
                    {editingStatuses.map(status => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>

                </div>

              )}

            <div className="editing-modal-actions">

              <button
                className="secondary-button"
                onClick={() => setViewingTask(null)}
              >
                Close
              </button>

              {viewingTask.status !== 'Completed' &&
                viewingTask.status !== 'Cancelled' && (

                  <button
                    className="primary-button"
                    onClick={() => openEditForm(viewingTask)}
                  >
                    <Pencil size={14} />
                    Edit task
                  </button>

                )}

              {viewingTask.status === 'Cancelled' && (
                <button
                  className="primary-button editing-delete-button"
                  onClick={() => deleteTask(viewingTask)}
                >
                  <Trash2 size={14} />
                  Delete task
                </button>
              )}

            </div>

          </div>

        </div>

      )}

    </div>
  )
}

