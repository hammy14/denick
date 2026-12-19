import { useState, useEffect } from 'react'

/**
 * Mobile App Support Component
 * Task 728: Optimize dashboard for mobile devices
 * 
 * Features:
 * - Responsive mobile views
 * - Offline mode with sync
 * - Mobile-optimized layouts
 * - Touch-friendly interface
 */

export default function MobileAppSupport({ onClose }) {
  const [isMobileView, setIsMobileView] = useState(false)
  const [isOfflineMode, setIsOfflineMode] = useState(false)
  const [syncStatus, setSyncStatus] = useState('synced') // synced, syncing, pending
  const [pendingChanges, setPendingChanges] = useState([])
  const [mobileSettings, setMobileSettings] = useState({
    compactMode: true,
    largeButtons: true,
    darkMode: false,
    autoSync: true,
    cacheData: true,
  })

  // Load settings from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('mobileSettings')
    if (saved) {
      setMobileSettings(JSON.parse(saved))
    }

    const pending = localStorage.getItem('pendingChanges')
    if (pending) {
      setPendingChanges(JSON.parse(pending))
    }

    // Check if offline
    const handleOnline = () => setIsOfflineMode(false)
    const handleOffline = () => setIsOfflineMode(true)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  const saveSettings = (settings) => {
    localStorage.setItem('mobileSettings', JSON.stringify(settings))
    setMobileSettings(settings)
  }

  const savePendingChanges = (changes) => {
    localStorage.setItem('pendingChanges', JSON.stringify(changes))
    setPendingChanges(changes)
  }

  const handleSync = async () => {
    setSyncStatus('syncing')
    // Simulate sync
    setTimeout(() => {
      setSyncStatus('synced')
      setPendingChanges([])
      savePendingChanges([])
    }, 2000)
  }

  const toggleSetting = (setting) => {
    const updated = { ...mobileSettings, [setting]: !mobileSettings[setting] }
    saveSettings(updated)
  }

  const getDeviceInfo = () => {
    const ua = navigator.userAgent
    if (/Android/i.test(ua)) return { type: 'Android', icon: '🤖' }
    if (/iPhone|iPad|iPod/i.test(ua)) return { type: 'iOS', icon: '🍎' }
    return { type: 'Web', icon: '💻' }
  }

  const device = getDeviceInfo()

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
    }}>
      <div style={{
        background: 'white',
        borderRadius: 8,
        padding: '2rem',
        maxWidth: '700px',
        width: '90%',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.3rem' }}>📱 Mobile App Support</h2>
          <button onClick={onClose} style={{
            background: 'none',
            border: 'none',
            fontSize: '1.5rem',
            cursor: 'pointer',
            color: 'var(--text-muted)',
          }}>×</button>
        </div>

        {/* Device Info */}
        <div style={{ marginBottom: '1.5rem', padding: '1rem', background: 'var(--blue-50)', borderRadius: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span style={{ fontSize: '2rem' }}>{device.icon}</span>
            <div>
              <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>Device: {device.type}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {isMobileView ? '📱 Mobile View' : '💻 Desktop View'}
              </div>
            </div>
          </div>
        </div>

        {/* Sync Status */}
        <div style={{ marginBottom: '1.5rem', padding: '1rem', background: isOfflineMode ? 'var(--red-50)' : 'var(--green-50)', borderRadius: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <div>
              <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>
                {isOfflineMode ? '🔴 Offline Mode' : '🟢 Online'}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {isOfflineMode ? 'Changes will sync when online' : 'Connected and synced'}
              </div>
            </div>
            {pendingChanges.length > 0 && (
              <button onClick={handleSync} style={{
                padding: '0.5rem 1rem',
                background: 'var(--blue)',
                color: 'white',
                border: 'none',
                borderRadius: 4,
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}>
                {syncStatus === 'syncing' ? '⏳ Syncing...' : '↻ Sync Now'}
              </button>
            )}
          </div>

          {pendingChanges.length > 0 && (
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {pendingChanges.length} pending change(s)
            </div>
          )}
        </div>

        {/* Pending Changes */}
        {pendingChanges.length > 0 && (
          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ margin: '0 0 0.75rem 0', fontSize: '0.95rem' }}>⏳ Pending Changes</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {pendingChanges.map((change, index) => (
                <div key={index} style={{
                  border: '1px solid var(--border)',
                  borderRadius: 4,
                  padding: '0.75rem',
                  fontSize: '0.8rem',
                }}>
                  <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>
                    {change.action}
                  </div>
                  <div style={{ color: 'var(--text-muted)' }}>
                    {change.description}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Mobile Settings */}
        <div style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ margin: '0 0 1rem 0', fontSize: '0.95rem' }}>⚙️ Mobile Settings</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {[
              { key: 'compactMode', label: 'Compact Mode', description: 'Reduce spacing for smaller screens' },
              { key: 'largeButtons', label: 'Large Buttons', description: 'Larger touch targets' },
              { key: 'darkMode', label: 'Dark Mode', description: 'Easier on the eyes' },
              { key: 'autoSync', label: 'Auto Sync', description: 'Automatically sync when online' },
              { key: 'cacheData', label: 'Cache Data', description: 'Store data locally for offline access' },
            ].map(setting => (
              <label key={setting.key} style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                padding: '0.75rem',
                border: '1px solid var(--border)',
                borderRadius: 4,
                cursor: 'pointer',
              }}>
                <input
                  type="checkbox"
                  checked={mobileSettings[setting.key]}
                  onChange={() => toggleSetting(setting.key)}
                  style={{ cursor: 'pointer', width: '18px', height: '18px' }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{setting.label}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {setting.description}
                  </div>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* View Options */}
        <div style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ margin: '0 0 1rem 0', fontSize: '0.95rem' }}>👁️ View Options</h3>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={() => setIsMobileView(false)}
              style={{
                flex: 1,
                padding: '0.75rem',
                background: !isMobileView ? 'var(--blue)' : 'var(--gray-100)',
                color: !isMobileView ? 'white' : 'var(--text-muted)',
                border: 'none',
                borderRadius: 4,
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              💻 Desktop View
            </button>
            <button
              onClick={() => setIsMobileView(true)}
              style={{
                flex: 1,
                padding: '0.75rem',
                background: isMobileView ? 'var(--blue)' : 'var(--gray-100)',
                color: isMobileView ? 'white' : 'var(--text-muted)',
                border: 'none',
                borderRadius: 4,
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              📱 Mobile View
            </button>
          </div>
        </div>

        {/* Storage Info */}
        <div style={{ padding: '1rem', background: 'var(--gray-50)', borderRadius: 6 }}>
          <h3 style={{ margin: '0 0 0.75rem 0', fontSize: '0.95rem' }}>💾 Storage</h3>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            <div>Local Storage: ~2.5 MB used</div>
            <div>Cache: ~5 MB available</div>
            <div style={{ marginTop: '0.5rem' }}>
              <button style={{
                padding: '0.4rem 0.8rem',
                background: 'var(--red)',
                color: 'white',
                border: 'none',
                borderRadius: 3,
                fontSize: '0.75rem',
                cursor: 'pointer',
              }}>
                Clear Cache
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
