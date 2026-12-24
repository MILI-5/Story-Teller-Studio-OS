
import { useEffect, useMemo, useState } from 'react'
import { api } from '../lib/api'

interface GalleryMedia {
  id: number
  gallery_id: number
  title: string | null
  media_url: string
  thumbnail_url: string | null
  media_type: string
  sort_order: number
  is_featured: boolean
  is_selected: boolean
  selection_note: string | null
  selection_reviewed: boolean
  created_at: string
}

interface Gallery {
  id: number
  gallery_number: string
  project_id: number
  client_id: number
  title: string
  description: string | null
  cover_image_url: string | null
  share_token: string
  access_type: string
  status: string
  download_enabled: boolean
  selection_enabled: boolean
  selections_submitted: boolean
  selections_submitted_at: string | null
  expires_at: string | null
  published_at: string | null
  created_at: string
  updated_at: string
  media_items: GalleryMedia[]
}

interface Client {
  id: number
  client_name: string
}

interface Project {
  id: number
  title: string
  client_id: number
}

const emptyForm = {
  project_id: '',
  client_id: '',
  title: '',
  description: '',
  cover_image_url: '',
  access_type: 'Private',
  download_enabled: false,
  selection_enabled: true,
  expires_at: '',
}

const emptyMediaForm = {
  title: '',
  media_url: '',
  thumbnail_url: '',
  media_type: 'Photo',
  sort_order: 1,
  is_featured: false,
}

function getErrorMessage(error: any) {
  const detail = error?.response?.data?.detail

  if (Array.isArray(detail)) {
    return detail.map((item: any) => item.msg).join(', ')
  }

  return detail || error?.message || 'Something went wrong.'
}

function formatDate(value: string | null) {
  if (!value) return '—'

  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function formatDateTime(value: string | null) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function getSelectedPhotoCount(gallery: Gallery) {
  return gallery.media_items.filter(
    media => media.is_selected && media.media_type === 'Photo',
  ).length
}

export default function GalleriesPage() {
  const [galleries, setGalleries] = useState<Gallery[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [projects, setProjects] = useState<Project[]>([])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [reviewingMediaId, setReviewingMediaId] = useState<number | null>(null)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  const [showForm, setShowForm] = useState(false)
  const [editingGallery, setEditingGallery] = useState<Gallery | null>(null)
  const [selectedGallery, setSelectedGallery] = useState<Gallery | null>(null)
  const [copiedGalleryId, setCopiedGalleryId] = useState<number | null>(null)

  const [showMediaForm, setShowMediaForm] = useState(false)
  const [editingMedia, setEditingMedia] = useState<GalleryMedia | null>(null)

  const [form, setForm] = useState(emptyForm)
  const [mediaForm, setMediaForm] = useState(emptyMediaForm)

  const loadData = async () => {
    try {
      setLoading(true)
      setError('')

      const [galleryResponse, clientResponse, projectResponse] =
        await Promise.all([
          api.get('/api/galleries/'),
          api.get('/api/clients/'),
          api.get('/api/projects/'),
        ])

      setGalleries(galleryResponse.data)
      setClients(clientResponse.data)
      setProjects(projectResponse.data)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const filteredGalleries = useMemo(() => {
    const term = search.toLowerCase().trim()

    return galleries.filter((gallery) => {
      const matchesSearch =
        !term ||
        gallery.title.toLowerCase().includes(term) ||
        gallery.gallery_number.toLowerCase().includes(term)

      const matchesStatus =
        statusFilter === 'All' || gallery.status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [galleries, search, statusFilter])

  const stats = useMemo(() => ({
    total: galleries.length,
    published: galleries.filter(g => g.status === 'Published').length,
    drafts: galleries.filter(g => g.status === 'Draft').length,
    archived: galleries.filter(g => g.status === 'Archived').length,
  }), [galleries])

  const getClientName = (clientId: number) =>
    clients.find(c => c.id === clientId)?.client_name || `Client #${clientId}`

  const getProjectName = (projectId: number) =>
    projects.find(p => p.id === projectId)?.title || `Project #${projectId}`

  const openGalleryDetails = async (gallery: Gallery) => {
    try {
      setError('')

      const response = await api.get(
        `/api/galleries/${gallery.id}`,
      )

      setSelectedGallery(response.data)
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const copyGalleryLink = async (gallery: Gallery) => {
    if (gallery.status !== 'Published' || !gallery.share_token) {
      setError('Only published galleries with a share token can be shared.')
      return
    }

    const galleryLink = `${window.location.origin}/?gallery=${encodeURIComponent(
      gallery.share_token,
    )}`

    try {
      await navigator.clipboard.writeText(galleryLink)

      setCopiedGalleryId(gallery.id)
      setError('')

      window.setTimeout(() => {
        setCopiedGalleryId(current =>
          current === gallery.id ? null : current,
        )
      }, 2000)
    } catch {
      setError(
        'Unable to copy the gallery link. Please check clipboard permissions.',
      )
    }
  }

  const openCreateForm = () => {
    setEditingGallery(null)
    setForm(emptyForm)
    setError('')
    setShowForm(true)
  }

  const openEditForm = (gallery: Gallery) => {
    setEditingGallery(gallery)

    setForm({
      project_id: String(gallery.project_id),
      client_id: String(gallery.client_id),
      title: gallery.title,
      description: gallery.description || '',
      cover_image_url: gallery.cover_image_url || '',
      access_type: gallery.access_type,
      download_enabled: gallery.download_enabled,
      selection_enabled: gallery.selection_enabled,
      expires_at: gallery.expires_at
        ? new Date(gallery.expires_at).toISOString().slice(0, 16)
        : '',
    })

    setError('')
    setShowForm(true)
  }

  const closeForm = () => {
    setShowForm(false)
    setEditingGallery(null)
    setForm(emptyForm)
    setError('')
  }

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()

    try {
      setSaving(true)
      setError('')

      const payload = {
        project_id: Number(form.project_id),
        client_id: Number(form.client_id),
        title: form.title.trim(),
        description: form.description.trim() || null,
        cover_image_url: form.cover_image_url.trim() || null,
        access_type: form.access_type,
        download_enabled: form.download_enabled,
        selection_enabled: form.selection_enabled,
        expires_at: form.expires_at
          ? new Date(form.expires_at).toISOString()
          : null,
      }

      if (editingGallery) {
        await api.put(
          `/api/galleries/${editingGallery.id}`,
          payload,
        )
      } else {
        await api.post('/api/galleries/', payload)
      }

      closeForm()
      await loadData()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const openMediaForm = (
    gallery: Gallery,
    media?: GalleryMedia,
  ) => {
    setSelectedGallery(gallery)
    setEditingMedia(media || null)

    setMediaForm(media ? {
      title: media.title || '',
      media_url: media.media_url,
      thumbnail_url: media.thumbnail_url || '',
      media_type: media.media_type,
      sort_order: media.sort_order,
      is_featured: media.is_featured,
    } : {
      ...emptyMediaForm,
      sort_order: gallery.media_items.length + 1,
    })

    setError('')
    setShowMediaForm(true)
  }

  const handleMediaSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()

    if (!selectedGallery) return

    try {
      setSaving(true)
      setError('')

      const galleryId = selectedGallery.id

      const payload = {
        title: mediaForm.title.trim() || null,
        media_url: mediaForm.media_url.trim(),
        thumbnail_url: mediaForm.thumbnail_url.trim() || null,
        media_type: mediaForm.media_type,
        sort_order: Number(mediaForm.sort_order),
        is_featured: mediaForm.is_featured,
      }

      if (editingMedia) {
        await api.put(
          `/api/galleries/${galleryId}/media/${editingMedia.id}`,
          payload,
        )
      } else {
        await api.post(
          `/api/galleries/${galleryId}/media`,
          payload,
        )
      }

      setShowMediaForm(false)
      setEditingMedia(null)

      await loadData()

      const response = await api.get(
        `/api/galleries/${galleryId}`,
      )

      setSelectedGallery(response.data)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const deleteMedia = async (
    gallery: Gallery,
    media: GalleryMedia,
  ) => {
    if (!window.confirm('Delete this media item?')) return

    try {
      setError('')

      await api.delete(
        `/api/galleries/${gallery.id}/media/${media.id}`,
      )

      await loadData()

      const response = await api.get(
        `/api/galleries/${gallery.id}`,
      )

      setSelectedGallery(response.data)
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const changeStatus = async (
    gallery: Gallery,
    newStatus: string,
  ) => {
    try {
      setError('')

      await api.patch(
        `/api/galleries/${gallery.id}/status`,
        { status: newStatus },
      )

      await loadData()

      if (selectedGallery?.id === gallery.id) {
        const response = await api.get(
          `/api/galleries/${gallery.id}`,
        )

        setSelectedGallery(response.data)
      }
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const updateSelectionReview = async (
    media: GalleryMedia,
    reviewed: boolean,
  ) => {
    if (!selectedGallery) return

    const galleryId = selectedGallery.id

    try {
      setReviewingMediaId(media.id)
      setError('')

      await api.patch(
        `/api/galleries/${galleryId}/media/${media.id}/review`,
        null,
        {
          params: {
            reviewed,
          },
        },
      )

      const response = await api.get(
        `/api/galleries/${galleryId}`,
      )

      setSelectedGallery(response.data)

      const galleryResponse = await api.get('/api/galleries/')

      setGalleries(galleryResponse.data)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setReviewingMediaId(null)
    }
  }

  if (loading) {
    return (
      <div className="projects-page galleries-page">
        <div className="projects-loading">
          Loading client galleries...
        </div>
      </div>
    )
  }

  const selectedMedia = selectedGallery?.media_items.filter(
    media => media.is_selected,
  ) || []

  const selectedPhotoCount = selectedMedia.filter(
    media => media.media_type === 'Photo',
  ).length

  const reviewedCount = selectedMedia.filter(
    media => media.selection_reviewed,
  ).length

  const pendingReviewCount = selectedMedia.length - reviewedCount

  return (
    <div className="projects-page galleries-page">

      <div className="projects-header">
        <div>
          <p className="eyebrow">CLIENT EXPERIENCE</p>
          <h1>Client galleries</h1>
          <p className="projects-subtitle">
            Organise photography collections and manage client access.
          </p>
        </div>

        <button className="primary-button" onClick={openCreateForm}>
          + Create gallery
        </button>
      </div>

      {error && (
        <div className="projects-error">{error}</div>
      )}

      <div className="projects-stats-grid">
        <article className="panel project-stat-card">
          <span>Total galleries</span>
          <strong>{stats.total}</strong>
          <small>All recorded galleries</small>
        </article>

        <article className="panel project-stat-card">
          <span>Published</span>
          <strong>{stats.published}</strong>
          <small>Available to clients</small>
        </article>

        <article className="panel project-stat-card">
          <span>Drafts</span>
          <strong>{stats.drafts}</strong>
          <small>Awaiting publication</small>
        </article>

        <article className="panel project-stat-card">
          <span>Archived</span>
          <strong>{stats.archived}</strong>
          <small>Closed galleries</small>
        </article>
      </div>

      <section className="panel projects-table-panel">
        <div className="projects-toolbar">
          <div>
            <p className="eyebrow">GALLERY DIRECTORY</p>
            <h2>All galleries</h2>
          </div>

          <div className="projects-filters">
            <input
              placeholder="Search galleries..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />

            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
            >
              <option value="All">All statuses</option>
              <option value="Draft">Draft</option>
              <option value="Published">Published</option>
              <option value="Archived">Archived</option>
            </select>
          </div>
        </div>

        <div className="projects-table-wrapper">
          <table className="projects-table">
            <thead>
              <tr>
                <th>Gallery</th>
                <th>Client</th>
                <th>Project</th>
                <th>Media</th>
                <th>Access</th>
                <th>Status</th>
                <th>Client submission</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredGalleries.map(gallery => (
                <tr key={gallery.id}>
                  <td>
                    <div className="project-name-cell">
                      <strong>{gallery.title}</strong>
                      <small>{gallery.gallery_number}</small>
                    </div>
                  </td>

                  <td>{getClientName(gallery.client_id)}</td>
                  <td>{getProjectName(gallery.project_id)}</td>
                  <td>{gallery.media_items.length}</td>
                  <td>{gallery.access_type}</td>

                  <td>
                    <span
                      className={`project-status ${gallery.status.toLowerCase()}`}
                    >
                      {gallery.status}
                    </span>
                  </td>

                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      <span
                        style={{
                          display: 'inline-block',
                          width: 'fit-content',
                          padding: '5px 9px',
                          borderRadius: 20,
                          fontSize: 12,
                          fontWeight: 600,
                          background: gallery.selections_submitted
                            ? 'rgba(34, 197, 94, 0.12)'
                            : 'rgba(245, 158, 11, 0.12)',
                          color: gallery.selections_submitted
                            ? '#16a34a'
                            : '#d97706',
                        }}
                      >
                        {gallery.selections_submitted
                          ? '✓ Submitted'
                          : gallery.selection_enabled
                            ? 'Pending Submission'
                            : 'Selection Disabled'}
                      </span>

                      <small>
                        {getSelectedPhotoCount(gallery)} photos selected
                      </small>

                      {gallery.selections_submitted && (
                        <small>
                          {formatDateTime(gallery.selections_submitted_at)}
                        </small>
                      )}
                    </div>
                  </td>

                  <td>{formatDate(gallery.created_at)}</td>

                  <td>
                    <div className="project-actions">
                      <button
                        className="table-action-button"
                        onClick={() => openGalleryDetails(gallery)}
                      >
                        View
                      </button>

                      {gallery.status !== 'Archived' && (
                        <button
                          className="table-action-button"
                          onClick={() => openEditForm(gallery)}
                        >
                          Edit
                        </button>
                      )}

                      {gallery.status === 'Published' && (
                        <button
                          className="table-action-button"
                          onClick={() => copyGalleryLink(gallery)}
                          disabled={!gallery.share_token}
                        >
                          {copiedGalleryId === gallery.id
                            ? 'Link copied!'
                            : 'Copy client link'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {filteredGalleries.length === 0 && (
                <tr>
                  <td colSpan={9} className="projects-empty">
                    No galleries found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="projects-table-footer">
          Showing {filteredGalleries.length} of {galleries.length} galleries
        </div>
      </section>

      {/* CREATE / EDIT GALLERY */}

      {showForm && (
        <div className="project-modal-backdrop">
          <div className="project-modal">

            <div className="project-modal-header">
              <div>
                <p className="eyebrow">
                  {editingGallery ? 'UPDATE GALLERY' : 'NEW GALLERY'}
                </p>

                <h2>
                  {editingGallery ? 'Edit gallery' : 'Create gallery'}
                </h2>
              </div>

              <button
                type="button"
                className="project-modal-close"
                onClick={closeForm}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="project-form-grid">

                <label>
                  Client *
                  <select
                    required
                    value={form.client_id}
                    onChange={e => setForm(previous => ({
                      ...previous,
                      client_id: e.target.value,
                      project_id: '',
                    }))}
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
                    onChange={e => setForm(previous => ({
                      ...previous,
                      project_id: e.target.value,
                    }))}
                  >
                    <option value="">Select project</option>

                    {projects
                      .filter(project =>
                        String(project.client_id) === form.client_id
                      )
                      .map(project => (
                        <option key={project.id} value={project.id}>
                          {project.title}
                        </option>
                      ))}
                  </select>
                </label>

                <label className="project-form-full">
                  Gallery title *
                  <input
                    required
                    minLength={2}
                    maxLength={200}
                    value={form.title}
                    onChange={e => setForm(previous => ({
                      ...previous,
                      title: e.target.value,
                    }))}
                    placeholder="e.g. Premium Wedding Photography"
                  />
                </label>

                <label>
                  Access type
                  <select
                    value={form.access_type}
                    onChange={e => setForm(previous => ({
                      ...previous,
                      access_type: e.target.value,
                    }))}
                  >
                    <option value="Private">Private</option>
                    <option value="Password Protected">Password Protected</option>
                    <option value="Public">Public</option>
                  </select>
                </label>

                <label>
                  Expiry date
                  <input
                    type="datetime-local"
                    value={form.expires_at}
                    onChange={e => setForm(previous => ({
                      ...previous,
                      expires_at: e.target.value,
                    }))}
                  />
                </label>

                <label className="project-form-full">
                  Cover image URL
                  <input
                    type="url"
                    value={form.cover_image_url}
                    onChange={e => setForm(previous => ({
                      ...previous,
                      cover_image_url: e.target.value,
                    }))}
                    placeholder="https://example.com/cover.jpg"
                  />
                </label>

                <label className="project-form-full">
                  Description
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={e => setForm(previous => ({
                      ...previous,
                      description: e.target.value,
                    }))}
                    placeholder="Describe this gallery..."
                  />
                </label>

                <label>
                  <input
                    type="checkbox"
                    checked={form.download_enabled}
                    onChange={e => setForm(previous => ({
                      ...previous,
                      download_enabled: e.target.checked,
                    }))}
                  />
                  Allow downloads
                </label>

                <label>
                  <input
                    type="checkbox"
                    checked={form.selection_enabled}
                    onChange={e => setForm(previous => ({
                      ...previous,
                      selection_enabled: e.target.checked,
                    }))}
                  />
                  Allow photo selection
                </label>

              </div>

              {error && (
                <div className="projects-error">{error}</div>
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
                  {saving ? 'Saving...' : editingGallery
                    ? 'Save changes'
                    : 'Create gallery'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* GALLERY DETAILS */}

      {selectedGallery && (
        <div className="project-modal-backdrop">
          <div className="project-modal project-details-modal">

            <div className="project-modal-header">
              <div>
                <p className="eyebrow">
                  {selectedGallery.gallery_number}
                </p>
                <h2>{selectedGallery.title}</h2>
              </div>

              <button
                className="project-modal-close"
                onClick={() => setSelectedGallery(null)}
              >
                ×
              </button>
            </div>

            <div className="project-details-content">

              <div className="project-details-badges">
                <span className={`project-status ${selectedGallery.status.toLowerCase()}`}>
                  {selectedGallery.status}
                </span>
              </div>

              <div className="project-detail-grid">
                <div>
                  <small>Client</small>
                  <strong>{getClientName(selectedGallery.client_id)}</strong>
                </div>

                <div>
                  <small>Project</small>
                  <strong>{getProjectName(selectedGallery.project_id)}</strong>
                </div>

                <div>
                  <small>Access</small>
                  <strong>{selectedGallery.access_type}</strong>
                </div>

                <div>
                  <small>Media items</small>
                  <strong>{selectedGallery.media_items.length}</strong>
                </div>

                <div>
                  <small>Downloads</small>
                  <strong>{selectedGallery.download_enabled ? 'Enabled' : 'Disabled'}</strong>
                </div>

                <div>
                  <small>Photo selection</small>
                  <strong>{selectedGallery.selection_enabled ? 'Enabled' : 'Disabled'}</strong>
                </div>

                <div>
                  <small>Created</small>
                  <strong>{formatDate(selectedGallery.created_at)}</strong>
                </div>

                <div>
                  <small>Expires</small>
                  <strong>{formatDate(selectedGallery.expires_at)}</strong>
                </div>
              </div>

              <div className="project-detail-text">
                <small>Description</small>
                <p>{selectedGallery.description || 'No description provided.'}</p>
              </div>

              {/* CLIENT FINAL SUBMISSION STATUS */}

              <div className="panel" style={{ padding: 16, marginBottom: 16 }}>
                <div className="panel-heading">
                  <div>
                    <h3>Client final submission</h3>
                    <small>
                      Final photo selection submission status
                    </small>
                  </div>

                  <span
                    style={{
                      display: 'inline-block',
                      padding: '6px 12px',
                      borderRadius: 20,
                      fontSize: 12,
                      fontWeight: 600,
                      background: selectedGallery.selections_submitted
                        ? 'rgba(34, 197, 94, 0.12)'
                        : 'rgba(245, 158, 11, 0.12)',
                      color: selectedGallery.selections_submitted
                        ? '#16a34a'
                        : '#d97706',
                    }}
                  >
                    {selectedGallery.selections_submitted
                      ? '✓ Submitted'
                      : selectedGallery.selection_enabled
                        ? 'Pending Submission'
                        : 'Selection Disabled'}
                  </span>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                    gap: 10,
                    marginTop: 16,
                  }}
                >
                  <div className="panel" style={{ padding: 12 }}>
                    <small>Selected photos</small>
                    <h3 style={{ margin: '6px 0' }}>
                      {selectedPhotoCount}
                    </h3>
                  </div>

                  <div className="panel" style={{ padding: 12 }}>
                    <small>Submission status</small>
                    <h3 style={{ margin: '6px 0', fontSize: 16 }}>
                      {selectedGallery.selections_submitted
                        ? 'Submitted'
                        : 'Pending'}
                    </h3>
                  </div>
                </div>

                <div style={{ marginTop: 14 }}>
                  <small>Submitted on</small>
                  <p style={{ margin: '5px 0 0', fontWeight: 600 }}>
                    {formatDateTime(selectedGallery.selections_submitted_at)}
                  </p>
                </div>

                {!selectedGallery.selections_submitted &&
                  selectedGallery.selection_enabled && (
                    <p style={{ marginTop: 12, fontSize: 13 }}>
                      The client has not submitted their final selections yet.
                    </p>
                  )}

                {selectedGallery.selections_submitted && (
                  <p style={{ marginTop: 12, fontSize: 13 }}>
                    The client has confirmed and submitted their final selections.
                  </p>
                )}
              </div>

              {/* CLIENT PHOTO SELECTIONS AND REVIEW MANAGEMENT */}

              <div className="panel" style={{ padding: 16 }}>
                <div className="panel-heading">
                  <div>
                    <h3>Client photo selections</h3>
                    <small>
                      Photos selected by {getClientName(selectedGallery.client_id)}
                    </small>
                  </div>

                  <strong>
                    {selectedPhotoCount} selected photos
                  </strong>
                </div>

                {selectedGallery.selection_enabled && selectedMedia.length > 0 && (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                      gap: 10,
                      margin: '16px 0',
                    }}
                  >
                    <div className="panel" style={{ padding: 12 }}>
                      <small>Total selected</small>
                      <h3 style={{ margin: '6px 0' }}>
                        {selectedMedia.length}
                      </h3>
                    </div>

                    <div className="panel" style={{ padding: 12 }}>
                      <small>Pending review</small>
                      <h3 style={{ margin: '6px 0' }}>
                        {pendingReviewCount}
                      </h3>
                    </div>

                    <div className="panel" style={{ padding: 12 }}>
                      <small>Reviewed</small>
                      <h3 style={{ margin: '6px 0' }}>
                        {reviewedCount}
                      </h3>
                    </div>
                  </div>
                )}

                {!selectedGallery.selection_enabled && (
                  <p>
                    Photo selection is currently disabled for this gallery.
                  </p>
                )}

                {selectedGallery.selection_enabled && selectedMedia.length === 0 && (
                  <p>
                    The client has not selected any photos yet.
                  </p>
                )}

                {selectedMedia.map(media => (
                  <div
                    key={media.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 14,
                      padding: '14px 0',
                      borderBottom: '1px solid var(--border-color, #333)',
                      flexWrap: 'wrap',
                    }}
                  >
                    {media.media_type === 'Photo' ? (
                      <img
                        src={media.thumbnail_url || media.media_url}
                        alt={media.title || `Selected photo ${media.id}`}
                        style={{
                          width: 90,
                          height: 75,
                          objectFit: 'cover',
                          borderRadius: 8,
                          flexShrink: 0,
                        }}
                      />
                    ) : (
                      <video
                        src={media.media_url}
                        controls
                        preload="metadata"
                        style={{
                          width: 110,
                          height: 75,
                          objectFit: 'cover',
                          borderRadius: 8,
                          flexShrink: 0,
                        }}
                      />
                    )}

                    <div style={{ flex: 1, minWidth: 150 }}>
                      <strong>
                        {media.title || `Media #${media.id}`}
                      </strong>

                      <p style={{ margin: '5px 0' }}>
                        {media.media_type} · Order {media.sort_order}
                      </p>

                      <small>
                        Client selection
                      </small>

                      <div style={{ marginTop: 8 }}>
                        <strong style={{ fontSize: 12 }}>
                          Client note:
                        </strong>

                        <p style={{ margin: '4px 0 0' }}>
                          {media.selection_note?.trim() ||
                            'No note added by the client.'}
                        </p>
                      </div>

                      <div style={{ marginTop: 10 }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '5px 10px',
                            borderRadius: 20,
                            fontSize: 12,
                            fontWeight: 600,
                            background: media.selection_reviewed
                              ? 'rgba(34, 197, 94, 0.12)'
                              : 'rgba(245, 158, 11, 0.12)',
                            color: media.selection_reviewed
                              ? '#16a34a'
                              : '#d97706',
                          }}
                        >
                          {media.selection_reviewed
                            ? '✓ Reviewed'
                            : 'Pending Review'}
                        </span>
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                    >
                      <a
                        href={media.media_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="table-action-button"
                      >
                        Open
                      </a>

                      {selectedGallery.status !== 'Archived' && (
                        <button
                          className="table-action-button"
                          disabled={reviewingMediaId === media.id}
                          onClick={() =>
                            updateSelectionReview(
                              media,
                              !media.selection_reviewed,
                            )
                          }
                        >
                          {reviewingMediaId === media.id
                            ? 'Updating...'
                            : media.selection_reviewed
                              ? 'Return to Pending'
                              : 'Mark Reviewed'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* ALL GALLERY MEDIA */}

              <div className="panel" style={{ padding: 16 }}>
                <div className="panel-heading">
                  <h3>Gallery media</h3>

                  {selectedGallery.status !== 'Archived' && (
                    <button
                      className="primary-button"
                      onClick={() => openMediaForm(selectedGallery)}
                    >
                      + Add media
                    </button>
                  )}
                </div>

                {selectedGallery.media_items.length === 0 && (
                  <p>No media added yet.</p>
                )}

                {selectedGallery.media_items.map(media => (
                  <div
                    key={media.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      padding: '12px 0',
                      borderBottom: '1px solid var(--border-color, #333)',
                    }}
                  >
                    <div>
                      <strong>{media.title || `Media #${media.id}`}</strong>
                      <p>{media.media_type} · Order {media.sort_order}</p>
                      <small>
                        {media.is_featured ? 'Featured' : 'Standard'}
                        {media.is_selected ? ' · Selected by client' : ''}
                        {media.is_selected
                          ? media.selection_reviewed
                            ? ' · Reviewed'
                            : ' · Pending Review'
                          : ''}
                      </small>
                    </div>

                    {selectedGallery.status !== 'Archived' && (
                      <div className="project-actions">
                        <button
                          className="table-action-button"
                          onClick={() => openMediaForm(selectedGallery, media)}
                        >
                          Edit
                        </button>

                        <button
                          className="table-action-button"
                          onClick={() => deleteMedia(selectedGallery, media)}
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

            </div>

            <div className="project-form-actions">
              {selectedGallery.status === 'Draft' && (
                <button
                  className="secondary-button"
                  onClick={() => changeStatus(selectedGallery, 'Published')}
                >
                  Publish gallery
                </button>
              )}

              {selectedGallery.status === 'Published' && (
                <>
                  <button
                    className="secondary-button"
                    onClick={() => copyGalleryLink(selectedGallery)}
                    disabled={!selectedGallery.share_token}
                  >
                    {copiedGalleryId === selectedGallery.id
                      ? 'Link copied!'
                      : 'Copy client link'}
                  </button>

                  <button
                    className="secondary-button"
                    onClick={() => changeStatus(selectedGallery, 'Draft')}
                  >
                    Unpublish
                  </button>
                </>
              )}

              {selectedGallery.status !== 'Archived' && (
                <button
                  className="secondary-button"
                  onClick={() => changeStatus(selectedGallery, 'Archived')}
                >
                  Archive
                </button>
              )}

              <button
                className="primary-button"
                onClick={() => setSelectedGallery(null)}
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ADD / EDIT MEDIA */}

      {showMediaForm && selectedGallery && (
        <div className="project-modal-backdrop">
          <div className="project-modal">

            <div className="project-modal-header">
              <div>
                <p className="eyebrow">GALLERY MEDIA</p>
                <h2>{editingMedia ? 'Edit media' : 'Add media'}</h2>
              </div>

              <button
                className="project-modal-close"
                onClick={() => setShowMediaForm(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleMediaSubmit}>
              <div className="project-form-grid">

                <label className="project-form-full">
                  Media title
                  <input
                    value={mediaForm.title}
                    onChange={e => setMediaForm(previous => ({
                      ...previous,
                      title: e.target.value,
                    }))}
                    placeholder="e.g. Wedding Preview 01"
                  />
                </label>

                <label className="project-form-full">
                  Media URL *
                  <input
                    required
                    type="url"
                    value={mediaForm.media_url}
                    onChange={e => setMediaForm(previous => ({
                      ...previous,
                      media_url: e.target.value,
                    }))}
                    placeholder="https://example.com/photo.jpg"
                  />
                </label>

                <label className="project-form-full">
                  Thumbnail URL
                  <input
                    type="url"
                    value={mediaForm.thumbnail_url}
                    onChange={e => setMediaForm(previous => ({
                      ...previous,
                      thumbnail_url: e.target.value,
                    }))}
                    placeholder="https://example.com/thumbnail.jpg"
                  />
                </label>

                <label>
                  Media type
                  <select
                    value={mediaForm.media_type}
                    onChange={e => setMediaForm(previous => ({
                      ...previous,
                      media_type: e.target.value,
                    }))}
                  >
                    <option value="Photo">Photo</option>
                    <option value="Video">Video</option>
                  </select>
                </label>

                <label>
                  Sort order
                  <input
                    type="number"
                    min="0"
                    value={mediaForm.sort_order}
                    onChange={e => setMediaForm(previous => ({
                      ...previous,
                      sort_order: Number(e.target.value),
                    }))}
                  />
                </label>

                <label className="project-form-full">
                  <input
                    type="checkbox"
                    checked={mediaForm.is_featured}
                    onChange={e => setMediaForm(previous => ({
                      ...previous,
                      is_featured: e.target.checked,
                    }))}
                  />
                  Mark as featured
                </label>

              </div>

              {error && (
                <div className="projects-error">{error}</div>
              )}

              <div className="project-form-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setShowMediaForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving}
                >
                  {saving ? 'Saving...' : editingMedia ? 'Save changes' : 'Add media'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  )
}
