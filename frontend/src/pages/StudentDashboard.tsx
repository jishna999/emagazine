import React, { useState } from 'react';
import { useAuth } from '../AuthContext';

export default function StudentDashboard() {
  const { token } = useAuth();
  
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [category, setCategory] = useState('literature');
  const [imageUrl, setImageUrl] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    
    try {
      const res = await fetch('/api/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        // Author will be handled by token in a fully secure app, but for now we send placeholder or rely on db
        body: JSON.stringify({ title, excerpt, category, image_url: imageUrl, media_url: mediaUrl, author: "Student Writer" })
      });
      if (res.ok) {
        setMessage('Article submitted successfully! It is now under review.');
        setTitle(''); setExcerpt(''); setImageUrl(''); setMediaUrl('');
      } else {
        setMessage('Failed to submit article.');
      }
    } catch (err) {
      console.error(err);
      setMessage('An error occurred.');
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '4rem auto', padding: '0 1rem' }}>
      <header className="animate-fade-in" style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '3rem', fontWeight: 800, background: 'var(--gradient-text)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', marginBottom: '1rem' }}>
          Student Dashboard
        </h1>
        <p style={{ fontSize: '1.25rem', color: 'var(--text-muted)' }}>
          Submit your work to the E-Magazine.
        </p>
      </header>
      
      <main>
        <section className="glass-panel" style={{ padding: '2rem' }}>
          <h2>Submit New Article</h2>
          {message && <div style={{ marginBottom: '1rem', padding: '1rem', background: 'rgba(255,255,255,0.1)', borderRadius: '8px', color: message.includes('success') ? '#86efac' : '#fca5a5' }}>{message}</div>}
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1.5rem', marginTop: '1.5rem' }}>
            <div className="input-group">
              <label>Title</label>
              <input type="text" value={title} onChange={e => setTitle(e.target.value)} required style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border)', color: 'white' }} />
            </div>
            
            <div className="input-group">
              <label>Category</label>
              <select value={category} onChange={e => setCategory(e.target.value)} style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border)', color: 'white' }}>
                <option value="literature">Literature</option>
                <option value="technology">Technology</option>
                <option value="news">Campus News</option>
                <option value="creative">Creative Writing</option>
              </select>
            </div>

            <div className="input-group">
              <label>Content / Excerpt</label>
              <textarea value={excerpt} onChange={e => setExcerpt(e.target.value)} required rows={6} style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border)', color: 'white' }}></textarea>
            </div>

            <div className="input-group">
              <label>Cover Image URL (optional)</label>
              <input type="text" value={imageUrl} onChange={e => setImageUrl(e.target.value)} placeholder="https://..." style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border)', color: 'white' }} />
            </div>

            <div className="input-group">
              <label>Media Link (Podcast/Video URL, optional)</label>
              <input type="text" value={mediaUrl} onChange={e => setMediaUrl(e.target.value)} placeholder="https://..." style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border)', color: 'white' }} />
            </div>

            <button type="submit" className="btn btn-primary" style={{ justifySelf: 'start', padding: '0.75rem 2rem' }}>Submit for Review</button>
          </form>
        </section>
      </main>
    </div>
  );
}
