
import { useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  Clock3,
  Image as ImageIcon,
  RefreshCw,
  Search,
  ClipboardCheck,
  UserRound,
} from 'lucide-react'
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

type FilterType = 'All' | 'Pending' | 'Reviewed'

const formatDate = (value: string | null) => {
  if (!value) return '—'
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function ApprovalsPage() {
  const [galleries, setGalleries] = useState<Gallery[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FilterType>('All')

  const loadData = async (initial = false) => {
    try {
      if (initial) setLoading(true)
      else setRefreshing(true)

      setError('')

      const [galleryResponse, clientResponse] = await Promise.all([
        api.get('/api/galleries/'),
        api.get('/api/clients/'),
      ])

      setGalleries(galleryResponse.data)
      setClients(clientResponse.data)
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        'Unable to load client approvals. Please try again.',
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    loadData(true)
  }, [])

  const clientName = (clientId: number) =>
    clients.find(client => client.id === clientId)?.client_name ||
    `Client #${clientId}`

  const submittedGalleries = useMemo(
    () => galleries.filter(gallery => gallery.selections_submitted),
    [galleries],
  )

  const approvalItems = useMemo(() => {
    return submittedGalleries.flatMap(gallery =>
      gallery.media_items
        .filter(media => media.is_selected)
        .map(media => ({ gallery, media })),
    )
  }, [submittedGalleries])

  const pendingCount = approvalItems.filter(
    item => !item.media.selection_reviewed,
  ).length

  const reviewedCount = approvalItems.filter(
    item => item.media.selection_reviewed,
  ).length

  const filteredItems = useMemo(() => {
    const term = search.trim().toLowerCase()

    return approvalItems.filter(({ gallery, media }) => {
      const matchesFilter =
        filter === 'All' ||
        (filter === 'Pending' && !media.selection_reviewed) ||
        (filter === 'Reviewed' && media.selection_reviewed)

      const matchesSearch =
        !term ||
        gallery.title.toLowerCase().includes(term) ||
        gallery.gallery_number.toLowerCase().includes(term) ||
        clientName(gallery.client_id).toLowerCase().includes(term) ||
        (media.title || '').toLowerCase().includes(term)

      return matchesFilter && matchesSearch
    })
  }, [approvalItems, filter, search, clients])

  const handleReview = async (
    galleryId: number,
    mediaId: number,
    reviewed: boolean,
  ) => {
    try {
      setUpdatingId(mediaId)
      setError('')
      setSuccess('')

      await api.patch(
        `/api/galleries/${galleryId}/media/${mediaId}/review`,
        null,
        { params: { reviewed } },
      )

      setGalleries(previous =>
        previous.map(gallery =>
          gallery.id !== galleryId
            ? gallery
            : {
                ...gallery,
                media_items: gallery.media_items.map(media =>
                  media.id === mediaId
                    ? { ...media, selection_reviewed: reviewed }
                    : media,
                ),
              },
        ),
      )

      setSuccess(
        reviewed
          ? 'Selection marked as reviewed.'
          : 'Selection moved back to pending.',
      )
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        'Could not update this selection. Please try again.',
      )
    } finally {
      setUpdatingId(null)
    }
  }

  if (loading) {
    return (
      <div className="panel" style={{ padding: 40, textAlign: 'center' }}>
        <RefreshCw size={24} className="spin" />
        <p>Loading client approvals...</p>
      </div>
    )
  }

  return (
    <div className="approvals-page">
      <div className="page-header" style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 16,
        flexWrap: 'wrap',
        marginBottom: 24,
      }}>
        <div>
          <p className="eyebrow">CLIENT EXPERIENCE</p>
          <h2 style={{ margin: '4px 0' }}>Client approvals</h2>
          <p style={{ color: 'var(--muted, #888)', margin: 0 }}>
            Review photographs selected and submitted by your clients.
          </p>
        </div>

        <button
          className="btn-secondary"
          onClick={() => loadData(false)}
          disabled={refreshing}
        >
          <RefreshCw size={15} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {error && (
        <div className="panel" style={{
          padding: 14,
          marginBottom: 16,
          color: '#dc2626',
          border: '1px solid rgba(220,38,38,.25)',
        }}>
          {error}
        </div>
      )}

      {success && (
        <div className="panel" style={{
          padding: 14,
          marginBottom: 16,
          color: '#16a34a',
          border: '1px solid rgba(22,163,74,.25)',
        }}>
          {success}
        </div>
      )}

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
        gap: 16,
        marginBottom: 24,
      }}>
        <div className="panel" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--muted, #888)' }}>Submitted galleries</span>
            <ImageIcon size={19} />
          </div>
          <h2 style={{ fontSize: 30, margin: '12px 0 0' }}>
            {submittedGalleries.length}
          </h2>
          <small>Client submissions received</small>
        </div>

        <div className="panel" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--muted, #888)' }}>Pending review</span>
            <Clock3 size={19} color="#d97706" />
          </div>
          <h2 style={{ fontSize: 30, margin: '12px 0 0', color: '#d97706' }}>
            {pendingCount}
          </h2>
          <small>Selected photos awaiting review</small>
        </div>

        <div className="panel" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--muted, #888)' }}>Reviewed</span>
            <CheckCircle2 size={19} color="#16a34a" />
          </div>
          <h2 style={{ fontSize: 30, margin: '12px 0 0', color: '#16a34a' }}>
            {reviewedCount}
          </h2>
          <small>Selections reviewed by studio</small>
        </div>

        <div className="panel" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--muted, #888)' }}>Total selections</span>
            <ClipboardCheck size={19} />
          </div>
          <h2 style={{ fontSize: 30, margin: '12px 0 0' }}>
            {approvalItems.length}
          </h2>
          <small>Across submitted galleries</small>
        </div>
      </div>

      <div className="panel" style={{ padding: 18, marginBottom: 20 }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            flex: 1,
            minWidth: 220,
            border: '1px solid var(--border, #ddd)',
            borderRadius: 9,
            padding: '10px 12px',
          }}>
            <Search size={17} />
            <input
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search client, gallery or photo..."
              style={{
                border: 'none',
                outline: 'none',
                background: 'transparent',
                width: '100%',
                color: 'inherit',
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {(['All', 'Pending', 'Reviewed'] as FilterType[]).map(option => (
              <button
                key={option}
                className={filter === option ? 'btn-primary' : 'btn-secondary'}
                onClick={() => setFilter(option)}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="panel" style={{
          padding: 50,
          textAlign: 'center',
        }}>
          <ClipboardCheck size={38} style={{ opacity: 0.5 }} />
          <h3 style={{ marginBottom: 8 }}>No approval items found</h3>
          <p style={{ color: 'var(--muted, #888)' }}>
            {approvalItems.length === 0
              ? 'Client selections will appear here once a gallery submission is received.'
              : 'Try changing your search or review filter.'}
          </p>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))',
          gap: 18,
        }}>
          {filteredItems.map(({ gallery, media }) => (
            <article
              className="panel"
              key={`${gallery.id}-${media.id}`}
              style={{ overflow: 'hidden' }}
            >
              <div style={{
                height: 205,
                background: 'var(--surface-alt, #f1f1f1)',
                position: 'relative',
              }}>
                <img
                  src={media.thumbnail_url || media.media_url}
                  alt={media.title || 'Client selected photograph'}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    display: 'block',
                  }}
                  onError={event => {
                    event.currentTarget.style.visibility = 'hidden'
                  }}
                />

                <span style={{
                  position: 'absolute',
                  top: 12,
                  right: 12,
                  padding: '6px 10px',
                  borderRadius: 20,
                  fontSize: 11,
                  fontWeight: 700,
                  background: media.selection_reviewed
                    ? 'rgba(22,163,74,.95)'
                    : 'rgba(217,119,6,.95)',
                  color: '#fff',
                }}>
                  {media.selection_reviewed ? '✓ REVIEWED' : 'PENDING REVIEW'}
                </span>
              </div>

              <div style={{ padding: 16 }}>
                <p className="eyebrow" style={{ margin: '0 0 6px' }}>
                  {gallery.gallery_number}
                </p>

                <h3 style={{ margin: '0 0 8px', fontSize: 16 }}>
                  {media.title || `Selected photo #${media.id}`}
                </h3>

                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  color: 'var(--muted, #888)',
                  fontSize: 13,
                  marginBottom: 7,
                }}>
                  <UserRound size={14} />
                  {clientName(gallery.client_id)}
                </div>

                <p style={{
                  margin: '0 0 10px',
                  fontSize: 13,
                  color: 'var(--muted, #888)',
                }}>
                  {gallery.title}
                </p>

                {media.selection_note && (
                  <div style={{
                    padding: 11,
                    background: 'var(--surface-alt, #f6f6f6)',
                    borderRadius: 8,
                    marginBottom: 14,
                    fontSize: 13,
                  }}>
                    <strong>Client note</strong>
                    <p style={{ margin: '5px 0 0' }}>
                      {media.selection_note}
                    </p>
                  </div>
                )}

                <div style={{
                  fontSize: 11,
                  color: 'var(--muted, #888)',
                  marginBottom: 14,
                }}>
                  Submitted: {formatDate(gallery.selections_submitted_at)}
                </div>

                <button
                  className={
                    media.selection_reviewed
                      ? 'btn-secondary'
                      : 'btn-primary'
                  }
                  style={{ width: '100%', justifyContent: 'center' }}
                  disabled={updatingId === media.id}
                  onClick={() =>
                    handleReview(
                      gallery.id,
                      media.id,
                      !media.selection_reviewed,
                    )
                  }
                >
                  {updatingId === media.id ? (
                    'Updating...'
                  ) : media.selection_reviewed ? (
                    <>
                      <Clock3 size={15} />
                      Move to pending
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={15} />
                      Mark as reviewed
                    </>
                  )}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
