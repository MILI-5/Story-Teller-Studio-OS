
import { useEffect, useState } from 'react'
import {
  Building2,
  Save,
  RotateCcw,
  CheckCircle2,
  Settings2,
  CalendarDays,
  ReceiptText,
} from 'lucide-react'

interface StudioSettings {
  studioName: string
  tagline: string
  email: string
  phone: string
  website: string
  address: string
  city: string
  currency: string
  taxRate: string
  quotationValidity: string
  defaultBookingStatus: string
}

const DEFAULT_SETTINGS: StudioSettings = {
  studioName: 'Story Teller Photography',
  tagline: 'Capturing stories, creating memories.',
  email: '',
  phone: '',
  website: '',
  address: '',
  city: 'Nagpur & Pune',
  currency: 'INR',
  taxRate: '18',
  quotationValidity: '15',
  defaultBookingStatus: 'Confirmed',
}

const STORAGE_KEY = 'story-teller-studio-settings'

export default function SettingsPage() {
  const [settings, setSettings] =
    useState<StudioSettings>(DEFAULT_SETTINGS)

  const [saved, setSaved] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)

      if (stored) {
        setSettings({
          ...DEFAULT_SETTINGS,
          ...JSON.parse(stored),
        })
      }
    } catch (error) {
      console.error('Unable to load studio settings:', error)
    } finally {
      setLoaded(true)
    }
  }, [])

  const updateField = (
    field: keyof StudioSettings,
    value: string,
  ) => {
    setSettings((previous) => ({
      ...previous,
      [field]: value,
    }))

    setSaved(false)
  }

  const handleSave = () => {
    const tax = Number(settings.taxRate)
    const validity = Number(settings.quotationValidity)

    if (
      !settings.studioName.trim() ||
      !settings.city.trim()
    ) {
      alert('Studio name and location are required.')
      return
    }

    if (
      !Number.isFinite(tax) ||
      tax < 0 ||
      tax > 100
    ) {
      alert('Enter a valid tax percentage between 0 and 100.')
      return
    }

    if (
      !Number.isInteger(validity) ||
      validity < 1 ||
      validity > 365
    ) {
      alert('Quotation validity must be between 1 and 365 days.')
      return
    }

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(settings),
      )

      setSaved(true)
    } catch (error) {
      console.error('Unable to save studio settings:', error)
      alert('Could not save settings in this browser.')
    }
  }

  const handleReset = () => {
    const confirmed = window.confirm(
      'Reset all studio settings to their default values?',
    )

    if (!confirmed) return

    setSettings(DEFAULT_SETTINGS)
    localStorage.removeItem(STORAGE_KEY)
    setSaved(false)
  }

  if (!loaded) {
    return (
      <div className="page-content">
        <p>Loading studio settings...</p>
      </div>
    )
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '12px 14px',
    border: '1px solid var(--border-color, #30343d)',
    borderRadius: '9px',
    background: 'var(--surface-color, #171a21)',
    color: 'var(--text-primary, #ffffff)',
    fontSize: '14px',
    outline: 'none',
    boxSizing: 'border-box',
  }

  const labelStyle: React.CSSProperties = {
    display: 'block',
    marginBottom: '8px',
    fontSize: '13px',
    fontWeight: 600,
    color: 'var(--text-secondary, #a1a1aa)',
  }

  const cardStyle: React.CSSProperties = {
    padding: '24px',
    border: '1px solid var(--border-color, #30343d)',
    borderRadius: '14px',
    background: 'var(--card-background, #171a21)',
    marginBottom: '20px',
  }

  const fieldStyle: React.CSSProperties = {
    minWidth: 0,
  }

  const gridStyle: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '20px',
  }

  return (
    <div className="page-content settings-page">

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '16px',
          flexWrap: 'wrap',
          marginBottom: '26px',
        }}
      >
        <div>
          <p className="eyebrow">WORKSPACE CONFIGURATION</p>
          <h1>Studio settings</h1>
          <p className="page-subtitle">
            Manage your studio identity and business preferences.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            onClick={handleReset}
            className="secondary-button"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '11px 16px',
              cursor: 'pointer',
            }}
          >
            <RotateCcw size={16} />
            Reset
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="primary-button"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '11px 18px',
              cursor: 'pointer',
            }}
          >
            <Save size={16} />
            Save changes
          </button>
        </div>
      </div>

      {saved && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '13px 16px',
            marginBottom: '20px',
            borderRadius: '10px',
            background: 'rgba(34,197,94,0.10)',
            color: '#4ade80',
            fontSize: '14px',
          }}
        >
          <CheckCircle2 size={18} />
          Studio settings saved successfully.
        </div>
      )}

      <section style={cardStyle}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '24px',
          }}
        >
          <Building2 size={21} />
          <div>
            <h2 style={{ margin: 0, fontSize: '18px' }}>
              Studio identity
            </h2>
            <p className="page-subtitle">
              Your business information and contact details.
            </p>
          </div>
        </div>

        <div style={gridStyle}>
          <div style={fieldStyle}>
            <label style={labelStyle}>Studio name *</label>
            <input
              style={inputStyle}
              value={settings.studioName}
              onChange={(e) =>
                updateField('studioName', e.target.value)
              }
              placeholder="Your studio name"
            />
          </div>

          <div style={fieldStyle}>
            <label style={labelStyle}>Tagline</label>
            <input
              style={inputStyle}
              value={settings.tagline}
              onChange={(e) =>
                updateField('tagline', e.target.value)
              }
              placeholder="Your studio tagline"
            />
          </div>

          <div style={fieldStyle}>
            <label style={labelStyle}>Email address</label>
            <input
              type="email"
              style={inputStyle}
              value={settings.email}
              onChange={(e) =>
                updateField('email', e.target.value)
              }
              placeholder="studio@example.com"
            />
          </div>

          <div style={fieldStyle}>
            <label style={labelStyle}>Phone number</label>
            <input
              type="tel"
              style={inputStyle}
              value={settings.phone}
              onChange={(e) =>
                updateField('phone', e.target.value)
              }
              placeholder="+91 XXXXX XXXXX"
            />
          </div>

          <div style={fieldStyle}>
            <label style={labelStyle}>Website</label>
            <input
              type="url"
              style={inputStyle}
              value={settings.website}
              onChange={(e) =>
                updateField('website', e.target.value)
              }
              placeholder="https://yourstudio.com"
            />
          </div>

          <div style={fieldStyle}>
            <label style={labelStyle}>Studio location *</label>
            <input
              style={inputStyle}
              value={settings.city}
              onChange={(e) =>
                updateField('city', e.target.value)
              }
              placeholder="City or branch locations"
            />
          </div>

          <div
            style={{
              ...fieldStyle,
              gridColumn: '1 / -1',
            }}
          >
            <label style={labelStyle}>Full address</label>
            <textarea
              style={{
                ...inputStyle,
                minHeight: '90px',
                resize: 'vertical',
              }}
              value={settings.address}
              onChange={(e) =>
                updateField('address', e.target.value)
              }
              placeholder="Enter studio address..."
            />
          </div>
        </div>
      </section>

      <section style={cardStyle}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '24px',
          }}
        >
          <ReceiptText size={21} />
          <div>
            <h2 style={{ margin: 0, fontSize: '18px' }}>
              Financial preferences
            </h2>
            <p className="page-subtitle">
              Default currency and quotation tax preferences.
            </p>
          </div>
        </div>

        <div style={gridStyle}>
          <div style={fieldStyle}>
            <label style={labelStyle}>Currency</label>
            <select
              style={inputStyle}
              value={settings.currency}
              onChange={(e) =>
                updateField('currency', e.target.value)
              }
            >
              <option value="INR">INR — Indian Rupee (₹)</option>
              <option value="USD">USD — US Dollar ($)</option>
              <option value="EUR">EUR — Euro (€)</option>
              <option value="GBP">GBP — British Pound (£)</option>
            </select>
          </div>

          <div style={fieldStyle}>
            <label style={labelStyle}>Default tax rate (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              step="0.01"
              style={inputStyle}
              value={settings.taxRate}
              onChange={(e) =>
                updateField('taxRate', e.target.value)
              }
            />
          </div>

          <div style={fieldStyle}>
            <label style={labelStyle}>
              Quotation validity (days)
            </label>
            <input
              type="number"
              min="1"
              max="365"
              style={inputStyle}
              value={settings.quotationValidity}
              onChange={(e) =>
                updateField('quotationValidity', e.target.value)
              }
            />
          </div>
        </div>
      </section>

      <section style={cardStyle}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '24px',
          }}
        >
          <CalendarDays size={21} />
          <div>
            <h2 style={{ margin: 0, fontSize: '18px' }}>
              Booking preferences
            </h2>
            <p className="page-subtitle">
              Configure the default status for new bookings.
            </p>
          </div>
        </div>

        <div style={{ maxWidth: '400px' }}>
          <label style={labelStyle}>
            Default booking status
          </label>
          <select
            style={inputStyle}
            value={settings.defaultBookingStatus}
            onChange={(e) =>
              updateField(
                'defaultBookingStatus',
                e.target.value,
              )
            }
          >
            <option value="Confirmed">Confirmed</option>
            <option value="Tentative">Tentative</option>
          </select>
        </div>
      </section>

      <section style={cardStyle}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <Settings2 size={20} />
          <div>
            <h2 style={{ margin: 0, fontSize: '16px' }}>
              Workspace information
            </h2>
            <p className="page-subtitle">
              Story Teller Studio OS · Business management workspace
            </p>
          </div>
        </div>
      </section>

      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          paddingBottom: '30px',
        }}
      >
        <button
          type="button"
          onClick={handleSave}
          className="primary-button"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 22px',
            cursor: 'pointer',
          }}
        >
          <Save size={16} />
          Save settings
        </button>
      </div>

    </div>
  )
}
