
import { useEffect, useMemo, useState } from 'react'
import {
  Check,
  CheckCircle2,
  Download,
  Image as ImageIcon,
  LoaderCircle,
  LockKeyhole,
  Send,
  Star,
} from 'lucide-react'

import { api } from '../lib/api'

interface GalleryMedia {
  id: number
  title: string | null
  media_url: string
  thumbnail_url: string | null
  media_type: string
  sort_order: number
  is_featured: boolean
  is_selected: boolean
  selection_note: string | null
}

interface ClientGallery {
  id: number
  gallery_number: string
  title: string
  description: string | null
  cover_image_url: string | null
  download_enabled: boolean
  selection_enabled: boolean
  selections_submitted: boolean
  selections_submitted_at: string | null
  expires_at: string | null
  media_items: GalleryMedia[]
}

interface Props {
  shareToken: string
}

export default function ClientGalleryPortal({ shareToken }: Props) {
  const [gallery, setGallery] = useState<ClientGallery | null>(null)
  const [selected, setSelected] = useState<Record<number, boolean>>({})
  const [notes, setNotes] = useState<Record<number, string>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [downloadingMediaId, setDownloadingMediaId] = useState<number | null>(
    null,
  )
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let active = true

    async function loadGallery() {
      try {
        setLoading(true)
        setError('')

        const response = await api.get<ClientGallery>(
          `/api/galleries/shared/${encodeURIComponent(shareToken)}`,
        )

        if (!active) return

        const data = response.data
        setGallery(data)

        const initialSelected: Record<number, boolean> = {}
        const initialNotes: Record<number, string> = {}

        data.media_items.forEach(item => {
          initialSelected[item.id] = item.is_selected
          initialNotes[item.id] = item.selection_note ?? ''
        })

        setSelected(initialSelected)
        setNotes(initialNotes)
      } catch (err: any) {
        if (!active) return

        const status = err?.response?.status

        if (status === 404) {
          setError('This gallery link could not be found.')
        } else if (status === 410) {
          setError('This gallery has expired.')
        } else if (status === 403) {
          setError(
            err?.response?.data?.detail ??
              'This gallery is not currently available.',
          )
        } else {
          setError(
            err?.response?.data?.detail ??
              'Unable to load this gallery. Please try again later.',
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    if (shareToken) loadGallery()

    return () => {
      active = false
    }
  }, [shareToken])

  const selectedCount = useMemo(
    () => Object.values(selected).filter(Boolean).length,
    [selected],
  )

  function toggleSelection(mediaId: number) {
    setSelected(current => ({
      ...current,
      [mediaId]: !current[mediaId],
    }))

    setGallery(current =>
      current
        ? {
            ...current,
            selections_submitted: false,
            selections_submitted_at: null,
          }
        : current,
    )

    setSuccess('')
    setError('')
  }

  // =========================================
  // REFRESH GALLERY
  // =========================================

  async function refreshGallery() {
    const response = await api.get<ClientGallery>(
      `/api/galleries/shared/${encodeURIComponent(shareToken)}`,
    )

    const data = response.data

    setGallery(data)

    const updatedSelected: Record<number, boolean> = {}
    const updatedNotes: Record<number, string> = {}

    data.media_items.forEach(item => {
      updatedSelected[item.id] = item.is_selected
      updatedNotes[item.id] = item.selection_note ?? ''
    })

    setSelected(updatedSelected)
    setNotes(updatedNotes)

    return data
  }

  // =========================================
  // BUILD SELECTION PAYLOAD
  // =========================================

  function getSelectionPayload() {
    if (!gallery) return []

    return gallery.media_items.map(item => ({
      media_id: item.id,
      is_selected: Boolean(selected[item.id]),
      selection_note: notes[item.id]?.trim() || null,
    }))
  }

  // =========================================
  // DOWNLOAD PHOTO / VIDEO THROUGH BACKEND
  // =========================================

  async function downloadMedia(item: GalleryMedia) {
    if (!gallery?.download_enabled) return

    try {
      setDownloadingMediaId(item.id)
      setError('')
      setSuccess('')

      const response = await api.get(
        `/api/galleries/shared/${encodeURIComponent(shareToken)}/media/${item.id}/download`,
        {
          responseType: 'blob',
        },
      )

      const blob = response.data
      const objectUrl = window.URL.createObjectURL(blob)

      const urlPath = new URL(
        item.media_url,
        window.location.href,
      ).pathname

      const extensionFromUrl = urlPath.split('.').pop()

      const extension =
        extensionFromUrl &&
        /^[a-z0-9]{2,5}$/i.test(extensionFromUrl)
          ? extensionFromUrl
          : item.media_type === 'Video'
            ? 'mp4'
            : 'jpg'

      const safeTitle = (item.title || `gallery-${item.id}`)
        .replace(/[^a-z0-9-_]/gi, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')

      const anchor = document.createElement('a')

      anchor.href = objectUrl
      anchor.download = `${safeTitle || `gallery-${item.id}`}.${extension}`

      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()

      window.setTimeout(() => {
        window.URL.revokeObjectURL(objectUrl)
      }, 1000)
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
          'Unable to download this file. Please try again.',
      )
    } finally {
      setDownloadingMediaId(null)
    }
  }

  // =========================================
  // SAVE PHOTO SELECTIONS
  // =========================================

  async function saveSelections() {
    if (!gallery || !gallery.selection_enabled) return

    try {
      setSaving(true)
      setError('')
      setSuccess('')

      await api.put(
        `/api/galleries/shared/${encodeURIComponent(shareToken)}/selections`,
        {
          selections: getSelectionPayload(),
        },
      )

      await refreshGallery()

      setSuccess('Your photo selections have been saved successfully.')
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ??
          'Unable to save your selections. Please try again.',
      )
    } finally {
      setSaving(false)
    }
  }

  // =========================================
  // SUBMIT FINAL SELECTIONS
  // =========================================

  async function submitFinalSelections() {
    if (!gallery || !gallery.selection_enabled) return

    if (selectedCount === 0) {
      setError('Please select at least one photograph before submitting.')
      setSuccess('')
      return
    }

    const confirmed = window.confirm(
      `You are about to submit ${selectedCount} final photograph selection(s). Do you want to continue?`,
    )

    if (!confirmed) return

    try {
      setSubmitting(true)
      setError('')
      setSuccess('')

      // Save the latest selections and notes first.
      await api.put(
        `/api/galleries/shared/${encodeURIComponent(shareToken)}/selections`,
        {
          selections: getSelectionPayload(),
        },
      )

      // Submit the final selections.
      await api.post(
        `/api/galleries/shared/${encodeURIComponent(shareToken)}/selections/submit`,
      )

      // Retrieve the authoritative submission status and timestamp.
      const updatedGallery = await refreshGallery()

      setSuccess(
        `Your final selections have been submitted successfully. ${selectedCount} photograph(s) submitted.`,
      )

      setGallery(updatedGallery)
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ??
          'Unable to submit your final selections. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  // =========================================
  // FORMAT SUBMISSION DATE
  // =========================================

  function formatSubmissionDate(value: string | null) {
    if (!value) return ''

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) return ''

    return date.toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  }

  // =========================================
  // LOADING STATE
  // =========================================

  if (loading) {
    return (
      <div className="client-gallery-state">
        <LoaderCircle className="client-gallery-spinner" size={30} />
        <p>Preparing your gallery...</p>
        <ClientGalleryStyles />
      </div>
    )
  }

  // =========================================
  // ERROR STATE
  // =========================================

  if (error && !gallery) {
    return (
      <div className="client-gallery-state">
        <div className="client-gallery-state-icon">
          <LockKeyhole size={27} />
        </div>
        <p className="client-gallery-eyebrow">STORY TELLER STUDIO</p>
        <h1>Gallery unavailable</h1>
        <p>{error}</p>
        <ClientGalleryStyles />
      </div>
    )
  }

  if (!gallery) return null

  // =========================================
  // CLIENT GALLERY
  // =========================================

  return (
    <div className="client-gallery-page">
      <ClientGalleryStyles />

      <header className="client-gallery-header">
        <div className="client-gallery-brand">
          <div className="client-gallery-monogram">ST</div>
          <div>
            <strong>STORY TELLER</strong>
            <span>PHOTOGRAPHY</span>
          </div>
        </div>

        <div className="client-gallery-private">
          <LockKeyhole size={13} />
          PRIVATE CLIENT GALLERY
        </div>
      </header>

      <main className="client-gallery-main">
        <section className="client-gallery-hero">
          <p className="client-gallery-eyebrow">
            YOUR MEMORIES, BEAUTIFULLY PRESERVED
          </p>

          <h1>{gallery.title}</h1>

          {gallery.description && (
            <p className="client-gallery-description">
              {gallery.description}
            </p>
          )}

          <div className="client-gallery-meta">
            <span>{gallery.gallery_number}</span>
            <span>{gallery.media_items.length} photographs</span>
          </div>
        </section>

        {gallery.cover_image_url && (
          <div className="client-gallery-cover">
            <img
              src={gallery.cover_image_url}
              alt="Gallery cover"
            />
          </div>
        )}

        <section className="client-gallery-toolbar">
          <div>
            <h2>Your photographs</h2>
            <p>
              {gallery.selection_enabled
                ? 'Choose the photographs you would like to include.'
                : 'Explore your photographs in this private gallery.'}
            </p>
          </div>

          {gallery.selection_enabled && (
            <div className="client-gallery-count">
              <Star size={15} />
              {selectedCount} selected
            </div>
          )}
        </section>

        {error && (
          <div className="client-gallery-alert error">
            {error}
          </div>
        )}

        {success && (
          <div className="client-gallery-alert success">
            <CheckCircle2 size={17} />
            {success}
          </div>
        )}

        {gallery.media_items.length === 0 ? (
          <div className="client-gallery-empty">
            <ImageIcon size={30} />
            <p>No photographs have been added yet.</p>
          </div>
        ) : (
          <div className="client-gallery-grid">
            {gallery.media_items.map((item, index) => {
              const imageUrl = item.thumbnail_url || item.media_url
              const isSelected = Boolean(selected[item.id])
              const isDownloading = downloadingMediaId === item.id

              return (
                <article
                  className={`client-gallery-photo ${
                    isSelected ? 'is-selected' : ''
                  }`}
                  key={item.id}
                >
                  <div className="client-gallery-photo-image">
                    {item.media_type === 'Video' ? (
                      <video
                        src={item.media_url}
                        poster={item.thumbnail_url || undefined}
                        controls
                        preload="metadata"
                      />
                    ) : (
                      <img
                        src={imageUrl}
                        alt={item.title || `Photograph ${index + 1}`}
                        loading="lazy"
                      />
                    )}

                    {item.is_featured && (
                      <span className="client-gallery-featured">
                        <Star size={12} />
                        FEATURED
                      </span>
                    )}

                    {gallery.selection_enabled && (
                      <button
                        type="button"
                        className={`client-gallery-select ${
                          isSelected ? 'active' : ''
                        }`}
                        onClick={() => toggleSelection(item.id)}
                        aria-label={
                          isSelected
                            ? 'Remove photo selection'
                            : 'Select photograph'
                        }
                      >
                        {isSelected ? <Check size={17} /> : <Star size={17} />}
                      </button>
                    )}
                  </div>

                  <div className="client-gallery-photo-details">
                    <span>
                      {item.title || `Photograph ${index + 1}`}
                    </span>

                    {gallery.selection_enabled && (
                      <span className="client-gallery-photo-status">
                        {isSelected ? 'Selected' : 'Not selected'}
                      </span>
                    )}
                  </div>

                  {gallery.download_enabled && (
                    <button
                      type="button"
                      className="client-gallery-download"
                      onClick={() => downloadMedia(item)}
                      disabled={isDownloading}
                    >
                      {isDownloading ? (
                        <LoaderCircle
                          className="client-gallery-spinner"
                          size={15}
                        />
                      ) : (
                        <Download size={15} />
                      )}

                      {isDownloading
                        ? 'Downloading...'
                        : `Download ${
                            item.media_type === 'Video' ? 'video' : 'photo'
                          }`}
                    </button>
                  )}

                  {gallery.selection_enabled && isSelected && (
                    <input
                      className="client-gallery-note"
                      type="text"
                      placeholder="Add a note (optional)"
                      value={notes[item.id] ?? ''}
                      onChange={event =>
                        setNotes(current => ({
                          ...current,
                          [item.id]: event.target.value,
                        }))
                      }
                    />
                  )}
                </article>
              )
            })}
          </div>
        )}

        {gallery.selection_enabled && gallery.media_items.length > 0 && (
          <section className="client-gallery-submit">
            <div>
              <p className="client-gallery-eyebrow">
                YOUR FINAL SELECTION
              </p>

              <h2>{selectedCount} photographs selected</h2>

              {gallery.selections_submitted ? (
                <div className="client-gallery-submission-status">
                  <CheckCircle2 size={16} />
                  <span>
                    Final selections submitted
                    {gallery.selections_submitted_at && (
                      <>
                        <br />
                        <small>
                          {formatSubmissionDate(
                            gallery.selections_submitted_at,
                          )}
                        </small>
                      </>
                    )}
                  </span>
                </div>
              ) : (
                <p>
                  Review your choices and submit your final selections.
                </p>
              )}
            </div>

            <div className="client-gallery-submit-actions">
              <button
                type="button"
                className="client-gallery-save"
                onClick={saveSelections}
                disabled={saving || submitting}
              >
                {saving ? (
                  <LoaderCircle
                    className="client-gallery-spinner"
                    size={17}
                  />
                ) : (
                  <Send size={16} />
                )}

                {saving ? 'Saving...' : 'Save selections'}
              </button>

              <button
                type="button"
                className="client-gallery-final-submit"
                onClick={submitFinalSelections}
                disabled={
                  saving ||
                  submitting ||
                  selectedCount === 0 ||
                  gallery.selections_submitted
                }
              >
                {submitting ? (
                  <LoaderCircle
                    className="client-gallery-spinner"
                    size={17}
                  />
                ) : (
                  <CheckCircle2 size={16} />
                )}

                {submitting
                  ? 'Submitting...'
                  : gallery.selections_submitted
                    ? 'Selections submitted'
                    : 'Submit final selections'}
              </button>
            </div>
          </section>
        )}

        {!gallery.selection_enabled && (
          <div className="client-gallery-readonly">
            <LockKeyhole size={15} />
            Photo selection is not enabled for this gallery.
          </div>
        )}
      </main>

      <footer className="client-gallery-footer">
        <span>STORY TELLER PHOTOGRAPHY</span>
        <span>CINEMATIC · EDITORIAL · TIMELESS</span>
      </footer>
    </div>
  )
}

// =========================================
// CLIENT GALLERY STYLES
// =========================================

function ClientGalleryStyles() {
  return (
    <style>{`
      .client-gallery-page,
      .client-gallery-state {
        min-height: 100vh;
        background: #0b0b0d;
        color: #f5f1e8;
        font-family: Inter, Arial, sans-serif;
      }

      .client-gallery-header {
        min-height: 76px;
        padding: 0 7%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 1px solid #26262e;
      }

      .client-gallery-brand {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .client-gallery-monogram {
        width: 39px;
        height: 39px;
        display: grid;
        place-items: center;
        border: 1px solid #c9a96e;
        color: #c9a96e;
        font-family: Georgia, serif;
        font-size: 17px;
      }

      .client-gallery-brand strong,
      .client-gallery-brand span {
        display: block;
        letter-spacing: 2px;
      }

      .client-gallery-brand strong {
        font-size: 12px;
      }

      .client-gallery-brand span {
        margin-top: 4px;
        color: #9a9aa4;
        font-size: 9px;
      }

      .client-gallery-private {
        display: flex;
        align-items: center;
        gap: 8px;
        color: #c9a96e;
        font-size: 10px;
        letter-spacing: 1.4px;
      }

      .client-gallery-main {
        width: min(1120px, 88%);
        margin: 0 auto;
      }

      .client-gallery-hero {
        padding: 76px 0 38px;
        text-align: center;
      }

      .client-gallery-eyebrow {
        color: #c9a96e;
        font-size: 10px;
        letter-spacing: 2px;
        font-weight: 600;
      }

      .client-gallery-hero h1 {
        margin: 17px 0;
        font-family: Georgia, serif;
        font-size: clamp(34px, 5vw, 57px);
        font-weight: 400;
      }

      .client-gallery-description {
        max-width: 620px;
        margin: 0 auto;
        color: #aaaab2;
        line-height: 1.7;
      }

      .client-gallery-meta {
        margin-top: 25px;
        display: flex;
        justify-content: center;
        gap: 24px;
        color: #92929b;
        font-size: 11px;
        letter-spacing: 1px;
      }

      .client-gallery-cover {
        height: 300px;
        overflow: hidden;
        margin-bottom: 48px;
      }

      .client-gallery-cover img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }

      .client-gallery-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 20px;
        margin-bottom: 25px;
      }

      .client-gallery-toolbar h2,
      .client-gallery-submit h2 {
        margin: 0 0 8px;
        font-family: Georgia, serif;
        font-size: 25px;
        font-weight: 400;
      }

      .client-gallery-toolbar p,
      .client-gallery-submit p {
        margin: 0;
        color: #92929b;
        font-size: 12px;
        line-height: 1.6;
      }

      .client-gallery-count {
        display: flex;
        align-items: center;
        gap: 8px;
        color: #c9a96e;
        font-size: 12px;
      }

      .client-gallery-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 22px;
      }

      .client-gallery-photo {
        min-width: 0;
        padding: 8px;
        border: 1px solid #26262e;
        background: #141418;
      }

      .client-gallery-photo.is-selected {
        border-color: #c9a96e;
      }

      .client-gallery-photo-image {
        position: relative;
        height: 250px;
        overflow: hidden;
        background: #1a1a20;
      }

      .client-gallery-photo-image img,
      .client-gallery-photo-image video {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }

      .client-gallery-select {
        position: absolute;
        top: 12px;
        right: 12px;
        width: 35px;
        height: 35px;
        display: grid;
        place-items: center;
        border: 1px solid #ffffff88;
        border-radius: 50%;
        background: #0b0b0dcc;
        color: #fff;
        cursor: pointer;
      }

      .client-gallery-select.active {
        border-color: #c9a96e;
        background: #c9a96e;
        color: #0b0b0d;
      }

      .client-gallery-featured {
        position: absolute;
        left: 10px;
        top: 10px;
        display: flex;
        align-items: center;
        gap: 5px;
        padding: 6px 8px;
        background: #0b0b0dcc;
        color: #c9a96e;
        font-size: 9px;
        letter-spacing: 1px;
      }

      .client-gallery-photo-details {
        display: flex;
        justify-content: space-between;
        gap: 10px;
        padding: 13px 3px 8px;
        font-size: 11px;
      }

      .client-gallery-photo-status {
        color: #c9a96e;
        white-space: nowrap;
      }

      .client-gallery-download {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        margin-top: 7px;
        padding: 10px 12px;
        border: 1px solid #c9a96e;
        background: transparent;
        color: #c9a96e;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        transition: background .2s ease, color .2s ease;
      }

      .client-gallery-download:hover:not(:disabled) {
        background: #c9a96e;
        color: #0b0b0d;
      }

      .client-gallery-download:disabled {
        opacity: .6;
        cursor: wait;
      }

      .client-gallery-note {
        width: 100%;
        box-sizing: border-box;
        margin-top: 5px;
        padding: 9px;
        border: 1px solid #33333c;
        background: #0b0b0d;
        color: #f5f1e8;
        outline: none;
        font-size: 11px;
      }

      .client-gallery-note:focus {
        border-color: #c9a96e;
      }

      .client-gallery-submit {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 20px;
        margin: 48px 0;
        padding: 25px;
        border: 1px solid #39332a;
        background: #141418;
      }

      .client-gallery-submit-actions {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        flex-wrap: wrap;
        gap: 10px;
      }

      .client-gallery-save,
      .client-gallery-final-submit {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 9px;
        padding: 13px 20px;
        border: 0;
        background: #c9a96e;
        color: #0b0b0d;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }

      .client-gallery-final-submit {
        border: 1px solid #c9a96e;
        background: transparent;
        color: #c9a96e;
      }

      .client-gallery-save:disabled,
      .client-gallery-final-submit:disabled {
        opacity: .6;
        cursor: not-allowed;
      }

      .client-gallery-final-submit:disabled {
        opacity: .5;
      }

      .client-gallery-submission-status {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        margin-top: 13px;
        color: #a8d7b8;
        font-size: 12px;
        line-height: 1.7;
      }

      .client-gallery-submission-status small {
        color: #92929b;
        font-size: 11px;
      }

      .client-gallery-alert {
        display: flex;
        align-items: center;
        gap: 9px;
        margin: 15px 0;
        padding: 13px 16px;
        font-size: 12px;
      }

      .client-gallery-alert.error {
        border: 1px solid #713d3d;
        background: #251515;
        color: #f0aaaa;
      }

      .client-gallery-alert.success {
        border: 1px solid #315c45;
        background: #132219;
        color: #a8d7b8;
      }

      .client-gallery-empty,
      .client-gallery-readonly {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        padding: 45px 20px;
        color: #aaaab2;
        font-size: 13px;
      }

      .client-gallery-footer {
        display: flex;
        justify-content: space-between;
        gap: 15px;
        margin-top: 65px;
        padding: 24px 7%;
        border-top: 1px solid #26262e;
        color: #777780;
        font-size: 9px;
        letter-spacing: 1.5px;
      }

      .client-gallery-state {
        display: flex;
        min-height: 100vh;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 25px;
        text-align: center;
      }

      .client-gallery-state h1 {
        font-family: Georgia, serif;
        font-weight: 400;
      }

      .client-gallery-state p {
        color: #aaaab2;
        font-size: 13px;
      }

      .client-gallery-state-icon {
        color: #c9a96e;
      }

      .client-gallery-spinner {
        animation: client-gallery-spin 1s linear infinite;
      }

      @keyframes client-gallery-spin {
        to { transform: rotate(360deg); }
      }

      @media (max-width: 760px) {
        .client-gallery-header {
          padding: 0 5%;
        }

        .client-gallery-private {
          font-size: 8px;
          letter-spacing: .5px;
        }

        .client-gallery-main {
          width: 90%;
        }

        .client-gallery-hero {
          padding-top: 55px;
        }

        .client-gallery-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .client-gallery-photo-image {
          height: 190px;
        }

        .client-gallery-submit {
          align-items: stretch;
          flex-direction: column;
        }

        .client-gallery-submit-actions {
          align-items: stretch;
          flex-direction: column;
        }

        .client-gallery-save,
        .client-gallery-final-submit {
          width: 100%;
        }

        .client-gallery-footer {
          flex-direction: column;
          text-align: center;
        }
      }

      @media (max-width: 460px) {
        .client-gallery-grid {
          grid-template-columns: 1fr;
        }

        .client-gallery-photo-image {
          height: 270px;
        }

        .client-gallery-toolbar {
          align-items: flex-start;
          flex-direction: column;
        }

        .client-gallery-meta {
          flex-direction: column;
          gap: 8px;
        }

        .client-gallery-cover {
          height: 190px;
        }
      }
    `}</style>
  )
}
