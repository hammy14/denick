import { useState, useEffect } from 'react';
import { useSite } from '../../context/SiteContext';
import affiliatesApi from '../../services/affiliatesApi';

const PAGES = [
  { value: 'home', label: 'Home (Shop & Grade)' },
  { value: 'grading', label: 'Card Grading' },
  { value: 'storing', label: 'Storing Your Cards' },
];

const EMPTY = { id: null, page: 'home', icon: '', image_url: '', title: '', description: '', cta: '', href: '', tag: '', sort_order: 0, is_active: true };

export default function AffiliateManager() {
  const { activeSite } = useSite();
  const [allCards, setAllCards] = useState([]);
  const [editing, setEditing] = useState(null);
  const [filterPage, setFilterPage] = useState('all');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  // Per-site affiliate tracking IDs (central config consumed by the sites).
  const [settings, setSettings] = useState({ amazon: '', ebay: '', tcgplayer: '' });
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState('');

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow re-selecting the same file
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setError('Image exceeds 5MB.'); return; }
    setUploading(true);
    setError(null);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const { url } = await affiliatesApi.uploadImage(dataUrl);
      setEditing(p => ({ ...p, image_url: url }));
    } catch (err) {
      setError(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  }

  // Fetch affiliate cards when site changes
  useEffect(() => {
    if (activeSite?.id) {
      loadCards();
      loadSettings();
    } else {
      setAllCards([]);
    }
  }, [activeSite?.id]);
  async function loadSettings() {
    try {
      const { settings: s } = await affiliatesApi.getSettings(activeSite.id);
      setSettings({ amazon: s?.amazon || '', ebay: s?.ebay || '', tcgplayer: s?.tcgplayer || '' });
    } catch (err) {
      console.error('Failed to load affiliate settings:', err);
    }
  }
  async function saveSettings() {
    setSavingSettings(true);
    setSettingsMsg('');
    setError(null);
    try {
      await affiliatesApi.saveSettings(activeSite.id, settings);
      setSettingsMsg('Saved');
      setTimeout(() => setSettingsMsg(''), 2500);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingSettings(false);
    }
  }

  async function loadCards() {
    setLoading(true);
    setError(null);
    try {
      const cards = await affiliatesApi.getAll({ site_id: activeSite.id });
      setAllCards(cards);
    } catch (err) {
      setError(err.message);
      console.error('Failed to load affiliate cards:', err);
    } finally {
      setLoading(false);
    }
  }

  if (!activeSite) {
    return (
      <div className="opp-section">
        <div className="opp-header"><h3>🔗 Affiliate Cards</h3></div>
        <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <p>Please select a site from the Site Selector to manage affiliate cards.</p>
        </div>
      </div>
    );
  }

  const visible = filterPage === 'all' ? allCards : allCards.filter(c => c.page === filterPage);

  async function handleSave() {
    if (!editing.title || !editing.href) return;
    
    setLoading(true);
    setError(null);
    try {
      const data = {
        site_id: activeSite.id,
        page: editing.page,
        icon: editing.icon,
        image_url: editing.image_url || '',
        title: editing.title,
        description: editing.description,
        cta: editing.cta,
        href: editing.href,
        tag: editing.tag,
        sort_order: Number(editing.sort_order) || 0,
        is_active: editing.is_active === true || editing.is_active === 1
      };

      if (editing.id) {
        await affiliatesApi.update(editing.id, data);
      } else {
        await affiliatesApi.create(data);
      }

      await loadCards();
      setEditing(null);
    } catch (err) {
      setError(err.message);
      console.error('Failed to save affiliate card:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(cardId) {
    if (!confirm('Are you sure you want to delete this affiliate card?')) return;
    
    setLoading(true);
    setError(null);
    try {
      await affiliatesApi.delete(cardId);
      await loadCards();
    } catch (err) {
      setError(err.message);
      console.error('Failed to delete affiliate card:', err);
    } finally {
      setLoading(false);
    }
  }

  const SETTING_FIELDS = [
    { key: 'amazon', label: 'Amazon Associates tag', placeholder: 'e.g. cardvault-20' },
    { key: 'ebay', label: 'eBay Partner Network campaign ID', placeholder: 'e.g. 5339012345' },
    { key: 'tcgplayer', label: 'TCGplayer Impact tracking URL', placeholder: 'e.g. https://tcgplayer.pxf.io/c/XXXX/YYY/ZZZZ' },
  ];
  return (
    <div className="opp-section">
      {/* Central affiliate tracking IDs — the single source of truth consumed by each site */}
      <div className="opp-header">
        <h3>🏷️ Affiliate Tracking IDs — {activeSite.name}</h3>
        <div className="opp-header-actions">
          <button className="btn-save" onClick={saveSettings} disabled={savingSettings}>{savingSettings ? 'Saving…' : 'Save IDs'}</button>
          {settingsMsg && <span style={{ color: 'var(--success, #16a34a)', fontWeight: 600, marginLeft: '0.5rem' }}>{settingsMsg}</span>}
        </div>
      </div>
      <p style={{ color: 'var(--text-muted)', margin: '0 0 1rem', fontSize: '0.9rem' }}>
        These IDs are the source of truth for this site's affiliate links. Each site reads them at runtime — no rebuild needed. Leave a field blank to use untracked links.
      </p>
      <div style={{ display: 'grid', gap: '0.75rem', marginBottom: '2rem' }}>
        {SETTING_FIELDS.map(f => (
          <label key={f.key} style={{ display: 'grid', gap: '0.25rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>{f.label}</span>
            <input type="text" value={settings[f.key]} placeholder={f.placeholder}
              onChange={e => setSettings(s => ({ ...s, [f.key]: e.target.value }))}
              style={{ padding: '0.5rem', borderRadius: 4, border: '1px solid var(--border)' }} />
          </label>
        ))}
      </div>

      <div className="opp-header">
        <h3>🔗 Affiliate Cards</h3>
        <div className="opp-header-actions">
          <select className="opp-filter" value={filterPage} onChange={e => setFilterPage(e.target.value)}>
            <option value="all">All Pages</option>
            {PAGES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
          <button className="btn-save" onClick={() => setEditing({ ...EMPTY })} disabled={loading}>+ Add Card</button>
        </div>
      </div>

      {error && (
        <div style={{ padding: '1rem', background: 'var(--error-subtle)', color: 'var(--error)', borderRadius: '4px', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {loading && <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>}

      <table className="opp-table">
        <thead>
          <tr>
            <th>Image</th>
            <th>Title</th>
            <th>Page</th>
            <th>Tag</th>
            <th>Active</th>
            <th>URL</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {visible.map(c => (
            <tr key={c.id} style={{ opacity: c.is_active === 0 ? 0.5 : 1 }}>
              <td>
                {c.image_url
                  ? <img src={c.image_url} alt="" style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 4 }} onError={e => { e.currentTarget.style.display = 'none' }} />
                  : <span style={{ fontSize: '1.3rem' }}>{c.icon}</span>}
              </td>
              <td>{c.title}</td>
              <td>{PAGES.find(p => p.value === c.page)?.label ?? c.page}</td>
              <td>{c.tag && <span className="badge" style={{ background: 'var(--accent-subtle)', color: 'var(--accent)' }}>{c.tag}</span>}</td>
              <td>{c.is_active === 0 ? '—' : '✅'}</td>
              <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                <a href={c.href} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--brand)', fontSize: '0.8rem' }}>{c.href}</a>
              </td>
              <td>
                <div className="row-hover-actions" style={{ opacity: 1 }}>
                  <button className="row-hover-btn" onClick={() => setEditing({ ...c })} disabled={loading}>Edit</button>
                  <button className="row-hover-btn danger" onClick={() => handleDelete(c.id)} disabled={loading}>Delete</button>
                </div>
              </td>
            </tr>
          ))}
          {visible.length === 0 && !loading && (
            <tr><td colSpan={7} className="opp-empty">No affiliate cards yet.</td></tr>
          )}
        </tbody>
      </table>

      {editing && (
        <div className="panel-overlay" onClick={e => e.target === e.currentTarget && setEditing(null)}>
          <div className="panel">
            <div className="panel-header">
              <h3>{editing.id ? 'Edit Affiliate Card' : 'Add Affiliate Card'}</h3>
              <button className="panel-close" onClick={() => setEditing(null)}>✕</button>
            </div>
            <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div className="modal-field">
                <label>Page</label>
                <select className="opp-filter" style={{ width: '100%' }} value={editing.page} onChange={e => setEditing(p => ({ ...p, page: e.target.value }))}>
                  {PAGES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                </select>
              </div>
              {[
                { key: 'icon',        label: 'Icon (emoji)',   placeholder: '🛡️' },
                { key: 'title',       label: 'Title',          placeholder: 'Penny Sleeves' },
                { key: 'description', label: 'Description',    placeholder: 'Short description...' },
                { key: 'cta',         label: 'Button Text',    placeholder: 'Shop on Amazon' },
                { key: 'href',        label: 'Affiliate URL',  placeholder: 'https://...' },
                { key: 'tag',         label: 'Tag (optional)', placeholder: 'Amazon' },
              ].map(f => (
                <div className="modal-field" key={f.key}>
                  <label>{f.label}</label>
                  <input
                    value={editing[f.key]}
                    placeholder={f.placeholder}
                    onChange={e => setEditing(p => ({ ...p, [f.key]: e.target.value }))}
                    disabled={loading}
                  />
                </div>
              ))}
              <div className="modal-field">
                <label>Image URL (optional — shown instead of the emoji)</label>
                <input
                  type="url"
                  value={editing.image_url || ''}
                  placeholder="https://.../image.png"
                  onChange={e => setEditing(p => ({ ...p, image_url: e.target.value }))}
                  disabled={loading}
                />
                <label className="btn-cancel" style={{ display: 'inline-block', marginTop: '0.5rem', padding: '0.35rem 0.8rem', fontSize: '0.85rem', cursor: 'pointer' }}>
                  {uploading ? '⏳ Uploading…' : '📁 Upload image'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    style={{ display: 'none' }}
                    disabled={loading || uploading}
                    onChange={handleImageUpload}
                  />
                </label>
                {editing.image_url && (
                  <img src={editing.image_url} alt="preview" style={{ display: 'block', marginTop: '0.5rem', maxWidth: 120, maxHeight: 120, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border)' }} onError={e => { e.currentTarget.style.display = 'none' }} />
                )}
              </div>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
                <div className="modal-field" style={{ flex: 1, minWidth: 120 }}>
                  <label>Sort Order</label>
                  <input
                    type="number"
                    value={editing.sort_order ?? 0}
                    onChange={e => setEditing(p => ({ ...p, sort_order: e.target.value }))}
                    disabled={loading}
                  />
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', paddingBottom: '0.5rem' }}>
                  <input
                    type="checkbox"
                    checked={editing.is_active === true || editing.is_active === 1}
                    onChange={e => setEditing(p => ({ ...p, is_active: e.target.checked }))}
                    disabled={loading}
                  />
                  <span style={{ fontWeight: 600 }}>Active</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => setEditing(null)} disabled={loading}>Cancel</button>
              <button className="btn-save" onClick={handleSave} disabled={!editing.title || !editing.href || loading}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
