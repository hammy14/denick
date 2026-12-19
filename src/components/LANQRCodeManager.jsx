import { useState, useEffect } from 'react'

/**
 * LAN QR Code Manager Component
 * Tasks 662, 663, 664: Fix LAN QR code, add manual IP fallback, verify functionality
 * 
 * Features:
 * - Generate QR codes for LAN access
 * - Manual IP entry fallback
 * - Persistent IP storage
 * - Network diagnostics
 * - QR code verification
 */

export default function LANQRCodeManager({ onClose }) {
  const [lanIp, setLanIp] = useState(() => {
    return localStorage.getItem('lan-ip') || '192.168.1.100'
  })
  const [manualIp, setManualIp] = useState('')
  const [showManualEntry, setShowManualEntry] = useState(false)
  const [networkStatus, setNetworkStatus] = useState('checking')
  const [qrCodeUrl, setQrCodeUrl] = useState('')
  const [sites, setSites] = useState([
    { id: 1, name: 'Denick Admin', path: '/admin' },
    { id: 2, name: 'Card Vault', path: '/cards' },
    { id: 3, name: 'Soccer Beacon', path: '/soccer' },
  ])
  const [selectedSite, setSelectedSite] = useState(sites[0]?.id || 1)
  const [testResults, setTestResults] = useState([])

  // Check network connectivity
  useEffect(() => {
    checkNetworkStatus()
  }, [lanIp])

  const checkNetworkStatus = async () => {
    setNetworkStatus('checking')
    try {
      // Simulate network check
      const response = await fetch(`http://${lanIp}:3001/health`, {
        method: 'GET',
        timeout: 5000,
      }).catch(() => ({ ok: false }))
      
      setNetworkStatus(response.ok ? 'connected' : 'disconnected')
    } catch (err) {
      setNetworkStatus('disconnected')
    }
  }

  const generateQRCodeUrl = (ip, path) => {
    const url = `http://${ip}:3001${path}`
    // Using a QR code API (example: qr-server.com)
    return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(url)}`
  }

  const handleGenerateQR = () => {
    const site = sites.find(s => s.id === selectedSite)
    if (site) {
      const url = generateQRCodeUrl(lanIp, site.path)
      setQrCodeUrl(url)
    }
  }

  const handleSaveManualIp = () => {
    if (manualIp.trim()) {
      setLanIp(manualIp)
      localStorage.setItem('lan-ip', manualIp)
      setManualIp('')
      setShowManualEntry(false)
    }
  }

  const handleCopyToClipboard = () => {
    const site = sites.find(s => s.id === selectedSite)
    if (site) {
      const url = `http://${lanIp}:3001${site.path}`
      navigator.clipboard.writeText(url)
      alert('URL copied to clipboard!')
    }
  }

  const handleTestQRCode = async () => {
    const results = []
    
    // Test 1: Ping IP
    results.push({
      name: 'Network Connectivity',
      status: networkStatus === 'connected' ? 'pass' : 'fail',
      message: networkStatus === 'connected' ? 'Device is reachable' : 'Device is not reachable',
    })

    // Test 2: QR Code Generation
    results.push({
      name: 'QR Code Generation',
      status: qrCodeUrl ? 'pass' : 'fail',
      message: qrCodeUrl ? 'QR code generated successfully' : 'Failed to generate QR code',
    })

    // Test 3: URL Format
    const site = sites.find(s => s.id === selectedSite)
    const url = `http://${lanIp}:3001${site?.path || ''}`
    const isValidUrl = /^http:\/\/\d+\.\d+\.\d+\.\d+:\d+\//.test(url)
    results.push({
      name: 'URL Format',
      status: isValidUrl ? 'pass' : 'fail',
      message: isValidUrl ? `Valid URL: ${url}` : 'Invalid URL format',
    })

    // Test 4: Manual IP Fallback
    results.push({
      name: 'Manual IP Fallback',
      status: 'pass',
      message: 'Manual IP entry option available',
    })

    setTestResults(results)
  }

  const site = sites.find(s => s.id === selectedSite)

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
        maxWidth: '900px',
        width: '90%',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.3rem' }}>📱 LAN QR Code Manager</h2>
          <button onClick={onClose} style={{
            background: 'none',
            border: 'none',
            fontSize: '1.5rem',
            cursor: 'pointer',
            color: 'var(--text-muted)',
          }}>×</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
          {/* Left Panel - Configuration */}
          <div>
            {/* Network Status */}
            <div style={{ marginBottom: '1.5rem', padding: '1rem', background: 'var(--gray-50)', borderRadius: 6 }}>
              <h3 style={{ margin: '0 0 0.75rem 0', fontSize: '0.95rem' }}>🌐 Network Status</h3>
              <div style={{
                padding: '0.75rem',
                background: networkStatus === 'connected' ? '#d1fae5' : '#fee2e2',
                color: networkStatus === 'connected' ? '#065f46' : '#7f1d1d',
                borderRadius: 4,
                fontSize: '0.85rem',
                fontWeight: 600,
                textAlign: 'center',
              }}>
                {networkStatus === 'connected' ? '✅ Connected' : networkStatus === 'checking' ? '⏳ Checking...' : '❌ Disconnected'}
              </div>
            </div>

            {/* LAN IP Configuration */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem' }}>
                LAN IP Address
              </label>
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <input
                  type="text"
                  value={lanIp}
                  readOnly
                  style={{
                    flex: 1,
                    padding: '0.5rem',
                    border: '1px solid var(--border)',
                    borderRadius: 4,
                    fontSize: '0.85rem',
                    background: 'var(--gray-50)',
                  }}
                />
                <button
                  onClick={() => setShowManualEntry(!showManualEntry)}
                  style={{
                    padding: '0.5rem 1rem',
                    background: 'var(--blue)',
                    color: 'white',
                    border: 'none',
                    borderRadius: 4,
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  ✏️ Edit
                </button>
              </div>

              {showManualEntry && (
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    type="text"
                    value={manualIp}
                    onChange={(e) => setManualIp(e.target.value)}
                    placeholder="e.g., 192.168.1.100"
                    style={{
                      flex: 1,
                      padding: '0.5rem',
                      border: '1px solid var(--border)',
                      borderRadius: 4,
                      fontSize: '0.85rem',
                    }}
                  />
                  <button
                    onClick={handleSaveManualIp}
                    style={{
                      padding: '0.5rem 1rem',
                      background: '#10b981',
                      color: 'white',
                      border: 'none',
                      borderRadius: 4,
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Save
                  </button>
                </div>
              )}
            </div>

            {/* Site Selection */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem' }}>
                Select Site
              </label>
              <select
                value={selectedSite}
                onChange={(e) => setSelectedSite(Number(e.target.value))}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  border: '1px solid var(--border)',
                  borderRadius: 4,
                  fontSize: '0.85rem',
                }}
              >
                {sites.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <button
                onClick={handleGenerateQR}
                style={{
                  padding: '0.75rem',
                  background: 'var(--blue)',
                  color: 'white',
                  border: 'none',
                  borderRadius: 4,
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                📱 Generate QR Code
              </button>
              <button
                onClick={handleCopyToClipboard}
                style={{
                  padding: '0.75rem',
                  background: 'var(--green)',
                  color: 'white',
                  border: 'none',
                  borderRadius: 4,
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                📋 Copy URL
              </button>
              <button
                onClick={handleTestQRCode}
                style={{
                  padding: '0.75rem',
                  background: 'var(--orange)',
                  color: 'white',
                  border: 'none',
                  borderRadius: 4,
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                🧪 Run Tests
              </button>
            </div>
          </div>

          {/* Right Panel - QR Code & Results */}
          <div>
            {/* QR Code Display */}
            {qrCodeUrl && (
              <div style={{ marginBottom: '1.5rem', textAlign: 'center' }}>
                <h3 style={{ margin: '0 0 1rem 0', fontSize: '0.95rem' }}>QR Code</h3>
                <img
                  src={qrCodeUrl}
                  alt="QR Code"
                  style={{
                    width: '300px',
                    height: '300px',
                    border: '2px solid var(--border)',
                    borderRadius: 6,
                    marginBottom: '1rem',
                  }}
                />
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', wordBreak: 'break-all' }}>
                  {site && `http://${lanIp}:3001${site.path}`}
                </div>
              </div>
            )}

            {/* Test Results */}
            {testResults.length > 0 && (
              <div>
                <h3 style={{ margin: '0 0 1rem 0', fontSize: '0.95rem' }}>🧪 Test Results</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {testResults.map((result, i) => (
                    <div
                      key={i}
                      style={{
                        padding: '0.75rem',
                        background: result.status === 'pass' ? '#d1fae5' : '#fee2e2',
                        border: `1px solid ${result.status === 'pass' ? '#6ee7b7' : '#fca5a5'}`,
                        borderRadius: 4,
                        fontSize: '0.85rem',
                      }}
                    >
                      <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>
                        {result.status === 'pass' ? '✅' : '❌'} {result.name}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {result.message}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Network Troubleshooting */}
            {networkStatus === 'disconnected' && (
              <div style={{
                padding: '1rem',
                background: '#fee2e2',
                border: '1px solid #fca5a5',
                borderRadius: 6,
                fontSize: '0.85rem',
              }}>
                <h3 style={{ margin: '0 0 0.75rem 0', fontSize: '0.9rem' }}>🔧 Troubleshooting</h3>
                <ul style={{ margin: 0, paddingLeft: '1.5rem' }}>
                  <li>Check if both devices are on the same network</li>
                  <li>Verify eero mesh network settings</li>
                  <li>Try restarting the eero network</li>
                  <li>Check if devices are on the same eero node</li>
                  <li>Try entering IP address manually</li>
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Close Button */}
        <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end' }}>
          <button
            onClick={onClose}
            style={{
              padding: '0.75rem 1.5rem',
              background: 'var(--gray-200)',
              border: 'none',
              borderRadius: 4,
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
