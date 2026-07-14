import React, { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';

interface Competition {
  id: string;
  title: string;
  description: string;
  deadline: string;
  created_at: string;
}

export default function Competitions() {
  const { user, token } = useAuth();
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Admin form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState('');

  // Student submission form state
  const [selectedCompId, setSelectedCompId] = useState<string | null>(null);
  const [literatureType, setLiteratureType] = useState('poem');
  const [content, setContent] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');

  const fetchCompetitions = () => {
    fetch('/api/competitions')
      .then(res => res.json())
      .then(data => { setCompetitions(data); setLoading(false); })
      .catch(console.error);
  };

  useEffect(() => {
    fetchCompetitions();
  }, []);

  const handleCreateComp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      const res = await fetch('/api/competitions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ title, description, deadline: new Date(deadline).toISOString() })
      });
      if (res.ok) {
        fetchCompetitions();
        setTitle(''); setDescription(''); setDeadline('');
      } else alert('Failed to create');
    } catch (err) { console.error(err); }
  };

  const handleSubmitLiterature = async (e: React.FormEvent, compId: string) => {
    e.preventDefault();
    if (!token) return;
    try {
      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ competition_id: parseInt(compId), literature_type: literatureType, content, media_url: mediaUrl })
      });
      if (res.ok) {
        alert('Submitted successfully!');
        setSelectedCompId(null);
        setContent(''); setMediaUrl('');
      } else alert('Failed to submit');
    } catch (err) { console.error(err); }
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '2rem auto' }}>
      <header style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 700, color: '#fff' }}>Magazine Competitions</h1>
        <p style={{ color: 'var(--text-muted)' }}>Participate in our latest literary events</p>
      </header>

      {user?.role === 'admin' && (
        <section className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem' }}>
          <h2>Create New Competition</h2>
          <form onSubmit={handleCreateComp} style={{ display: 'grid', gap: '1rem', marginTop: '1rem' }}>
            <div className="input-group">
              <label>Title</label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>
            <div className="input-group">
              <label>Description</label>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} required rows={3} style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white' }}></textarea>
            </div>
            <div className="input-group">
              <label>Deadline</label>
              <input type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary">Create Competition</button>
          </form>
        </section>
      )}

      <section>
        {loading && <p>Loading competitions...</p>}
        <div style={{ display: 'grid', gap: '1.5rem' }}>
          {competitions.map(comp => (
            <div key={comp.id} className="glass-panel" style={{ padding: '1.5rem' }}>
              <h3 style={{ fontSize: '1.5rem', color: 'var(--accent-primary)' }}>{comp.title}</h3>
              <p style={{ margin: '1rem 0' }}>{comp.description}</p>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Deadline: {new Date(comp.deadline).toLocaleString()}</p>
              
              {user?.role === 'student' && (
                <div style={{ marginTop: '1rem' }}>
                  {selectedCompId === comp.id ? (
                    <form onSubmit={(e) => handleSubmitLiterature(e, comp.id)} style={{ marginTop: '1rem', padding: '1rem', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                      <h4 style={{ marginBottom: '1rem' }}>Submit your work</h4>
                      <div className="input-group" style={{ marginBottom: '1rem' }}>
                        <label>Type</label>
                        <select value={literatureType} onChange={(e) => setLiteratureType(e.target.value)} style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white' }}>
                          <option value="poem">Poem</option>
                          <option value="story">Story</option>
                          <option value="drawing">Drawing</option>
                        </select>
                      </div>
                      
                      {literatureType === 'drawing' ? (
                        <div className="input-group" style={{ marginBottom: '1rem' }}>
                          <label>Image URL</label>
                          <input type="text" value={mediaUrl} onChange={(e) => setMediaUrl(e.target.value)} required placeholder="https://..." />
                        </div>
                      ) : (
                        <div className="input-group" style={{ marginBottom: '1rem' }}>
                          <label>Content</label>
                          <textarea value={content} onChange={(e) => setContent(e.target.value)} required rows={5} style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white' }}></textarea>
                        </div>
                      )}
                      
                      <div style={{ display: 'flex', gap: '1rem' }}>
                        <button type="submit" className="btn btn-primary">Submit</button>
                        <button type="button" className="btn btn-secondary" onClick={() => setSelectedCompId(null)}>Cancel</button>
                      </div>
                    </form>
                  ) : (
                    <button className="btn btn-primary" onClick={() => setSelectedCompId(comp.id)}>Participate</button>
                  )}
                </div>
              )}
            </div>
          ))}
          {!loading && competitions.length === 0 && <p>No active competitions.</p>}
        </div>
      </section>
    </div>
  );
}
