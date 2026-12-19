import { useState, useEffect } from 'react';
import { useSite } from '../../context/SiteContext';
import articlesApi from '../../services/articlesApi';

const EMPTY = { id: null, slug: '', title: '', excerpt: '', body_md: '', cover_image: '', author: '', tags: '', status: 'draft' };

export default function ArticleManager() {
  const { activeSite } = useSite();
  const [list, setList] = useState([]);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (activeSite?.id) load(); else setList([]);
  }, [activeSite?.id]);

  async function load() {
    setLoading(true); setError(null);
    try { setList(await articlesApi.getAll(activeSite.id)); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  async function openEditor(id) {
    if (!id) { setEditing({ ...EMPTY }); return; }
    setError(null);
    try { setEditing(await articlesApi.get(id)); }
    catch (e) { setError(e.message); }
  }

  async function save() {
    if (!editing.title) { setError('Title is required'); return; }
    setLoading(true); setError(null);
    try {
      const data = {
        site_id: activeSite.id,
        title: editing.title, slug: editing.slug, excerpt: editing.excerpt,
        body_md: editing.body_md, cover_image: editing.cover_image,
        author: editing.author, tags: editing.tags, status: editing.status,
      };
      if (editing.id) await articlesApi.update(editing.id, data);
      else await articlesApi.create(data);
      setEditing(null); await load();
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  async function remove(id) {
    if (!confirm('Delete this article?')) return;
    setLoading(true); setError(null);
    try { await articlesApi.remove(id); await load(); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  if (!activeSite) {
    return (
      <div className="opp-section">
        <div className="opp-header"><h3>📝 Articles</h3></div>
        <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <p>Select a site from the Site Selector to manage its articles.</p>
        </div>
      </div>
    );
  }

  const field = (label, key, type = 'text') => (
    <label style={{ display: 'grid', gap: '0.25rem', marginBottom: '0.75rem' }}>
      <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>{label}</span>
      <input type={type} value={editing[key] || ''} onChange={e => setEditing(p => ({ ...p, [key]: e.target.value }))}
        style={{ padding: '0.5rem', borderRadius: 4, border: '1px solid var(--border)' }} />
    </label>
  );

  return (
    <div className="opp-section">
      <div className="opp-header">
        <h3>📝 Articles — {activeSite.name}</h3>
        <div className="opp-header-actions">
          <button className="btn-save" onClick={() => openEditor(null)} disabled={loading}>+ New Article</button>
        </div>
      </div>
      {error && <div style={{ padding: '1rem', background: 'var(--error-subtle)', color: 'var(--error)', borderRadius: 4, marginBottom: '1rem' }}>{error}</div>}

      {editing ? (
        <div style={{ display: 'grid', gap: '0.25rem', maxWidth: 820 }}>
          {field('Title', 'title')}
          {field('Slug (URL, auto from title if blank)', 'slug')}
          {field('Excerpt (meta description)', 'excerpt')}
          {field('Cover image URL', 'cover_image')}
          {field('Author', 'author')}
          {field('Tags (comma-separated)', 'tags')}
          <label style={{ display: 'grid', gap: '0.25rem', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>Body (Markdown)</span>
            <textarea value={editing.body_md || ''} onChange={e => setEditing(p => ({ ...p, body_md: e.target.value }))}
              rows={18} style={{ padding: '0.5rem', borderRadius: 4, border: '1px solid var(--border)', fontFamily: 'monospace', fontSize: '0.85rem' }} />
          </label>
          <label style={{ display: 'grid', gap: '0.25rem', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>Status</span>
            <select value={editing.status} onChange={e => setEditing(p => ({ ...p, status: e.target.value }))}
              style={{ padding: '0.5rem', borderRadius: 4, border: '1px solid var(--border)', width: 200 }}>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
          </label>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn-save" onClick={save} disabled={loading}>{loading ? 'Saving…' : 'Save'}</button>
            <button className="btn-cancel" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </div>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
          <thead><tr style={{ textAlign: 'left', color: 'var(--text-muted)' }}><th style={{ padding: '0.4rem' }}>Title</th><th>Status</th><th>Slug</th><th></th></tr></thead>
          <tbody>
            {list.length === 0 && <tr><td colSpan={4} style={{ padding: '1rem', color: 'var(--text-muted)' }}>No articles yet.</td></tr>}
            {list.map(a => (
              <tr key={a.id} style={{ borderTop: '1px solid var(--border)' }}>
                <td style={{ padding: '0.4rem', fontWeight: 600 }}>{a.title}</td>
                <td><span style={{ color: a.status === 'published' ? 'var(--success, #16a34a)' : 'var(--text-muted)' }}>{a.status}</span></td>
                <td style={{ color: 'var(--text-muted)', fontFamily: 'monospace', fontSize: '0.8rem' }}>{a.slug}</td>
                <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <button className="btn-link" onClick={() => openEditor(a.id)}>Edit</button>
                  <button className="btn-link" style={{ color: 'var(--error)' }} onClick={() => remove(a.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
