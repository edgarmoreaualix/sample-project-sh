import { useState, useEffect, useCallback } from 'react'
import './App.css'

const API = '/api'

function formatDate(iso) {
  const d = new Date(iso)
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function App() {
  const [links, setLinks] = useState([])
  const [tags, setTags] = useState([])
  const [query, setQuery] = useState('')
  const [activeTag, setActiveTag] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Form state
  const [url, setUrl] = useState('')
  const [title, setTitle] = useState('')
  const [formTags, setFormTags] = useState('')
  const [saving, setSaving] = useState(false)

  const fetchLinks = useCallback(async (search = '', tag = null) => {
    try {
      let endpoint = `${API}/links`
      const searchTerm = tag || search
      if (searchTerm) endpoint += `?q=${encodeURIComponent(searchTerm)}`
      const res = await fetch(endpoint)
      if (!res.ok) throw new Error('Failed to fetch links')
      const data = await res.json()
      setLinks(data)
      setError(null)
    } catch (e) {
      setError(e.message)
    }
  }, [])

  const fetchTags = useCallback(async () => {
    try {
      const res = await fetch(`${API}/tags`)
      if (!res.ok) throw new Error('Failed to fetch tags')
      const data = await res.json()
      setTags(data)
    } catch {
      // silently fail for tags sidebar
    }
  }, [])

  // Initial load
  useEffect(() => {
    setLoading(true)
    Promise.all([fetchLinks(), fetchTags()]).finally(() => setLoading(false))
  }, [fetchLinks, fetchTags])

  // Search debounce
  useEffect(() => {
    if (activeTag) return // tag filter takes priority
    const timer = setTimeout(() => fetchLinks(query), 250)
    return () => clearTimeout(timer)
  }, [query, activeTag, fetchLinks])

  const handleTagClick = (tag) => {
    if (activeTag === tag) {
      setActiveTag(null)
      setQuery('')
      fetchLinks()
    } else {
      setActiveTag(tag)
      setQuery('')
      fetchLinks('', tag)
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!url.trim()) return
    setSaving(true)
    setError(null)
    try {
      const res = await fetch(`${API}/links`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: url.trim(),
          title: title.trim(),
          tags: formTags.trim(),
        }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to save link')
      }
      setUrl('')
      setTitle('')
      setFormTags('')
      await Promise.all([fetchLinks(query, activeTag), fetchTags()])
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    try {
      const res = await fetch(`${API}/links/${id}`, { method: 'DELETE' })
      if (!res.ok && res.status !== 204) throw new Error('Failed to delete')
      setLinks((prev) => prev.filter((l) => l.id !== id))
      fetchTags()
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <div className="app">
      <h1>LinkDrop</h1>

      <input
        className="search-bar"
        type="text"
        placeholder="Search links..."
        value={activeTag ? activeTag : query}
        onChange={(e) => {
          setActiveTag(null)
          setQuery(e.target.value)
        }}
      />

      <form className="add-form" onSubmit={handleSave}>
        <input
          className="url-input"
          type="url"
          placeholder="URL (required)"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          required
        />
        <input
          className="title-input"
          type="text"
          placeholder="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <input
          className="tags-input"
          type="text"
          placeholder="Tags (comma-separated)"
          value={formTags}
          onChange={(e) => setFormTags(e.target.value)}
        />
        <button type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save'}
        </button>
      </form>

      {error && <div className="error-msg">{error}</div>}

      <div className="content">
        <div className="main">
          {loading ? (
            <div className="msg">Loading...</div>
          ) : links.length === 0 ? (
            <div className="msg">
              {query || activeTag
                ? 'No links match your search.'
                : 'No links yet. Save one above!'}
            </div>
          ) : (
            links.map((link) => (
              <div className="link-card" key={link.id}>
                <div className="link-info">
                  <a
                    className="link-url"
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {link.url}
                  </a>
                  {link.title && <div className="link-title">{link.title}</div>}
                  <div className="link-meta">
                    {link.tags &&
                      link.tags.split(',').map((t) => t.trim()).filter(Boolean).map((t) => (
                        <span className="badge" key={t}>{t}</span>
                      ))}
                    <span className="link-date">{formatDate(link.created_at)}</span>
                  </div>
                </div>
                <button
                  className="delete-btn"
                  onClick={() => handleDelete(link.id)}
                >
                  Delete
                </button>
              </div>
            ))
          )}
        </div>

        {tags.length > 0 && (
          <div className="sidebar">
            <h2>Tags</h2>
            <ul className="tag-list">
              {tags.map((t) => (
                <li
                  className={`tag-item${activeTag === t.tag ? ' active' : ''}`}
                  key={t.tag}
                  onClick={() => handleTagClick(t.tag)}
                >
                  <span>{t.tag}</span>
                  <span className="tag-count">{t.count}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}

export default App
