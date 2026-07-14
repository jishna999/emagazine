import React, { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';

interface Submission {
  id: string;
  competition_id: number;
  student_email: string;
  literature_type: string;
  content: string;
  media_url: string;
  admin_review: string;
  prize: string;
  status: string;
  created_at: string;
}

export default function PrizeAnnouncement() {
  const { token } = useAuth();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  // Prize state
  const [prizeText, setPrizeText] = useState('');
  const [prizeId, setPrizeId] = useState<string | null>(null);

  const fetchSubmissions = () => {
    fetch('/api/submissions')
      .then(res => res.json())
      .then(data => { setSubmissions(data); setLoading(false); })
      .catch(console.error);
  };

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const handlePrize = async (e: React.FormEvent, id: string) => {
    e.preventDefault();
    if (!token) return;
    try {
      const res = await fetch(`/api/submissions/${id}/prize`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ prize: prizeText })
      });
      if (res.ok) {
        fetchSubmissions();
        setPrizeId(null);
        setPrizeText('');
      } else alert('Failed to announce prize');
    } catch (err) { console.error(err); }
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '2rem auto' }}>
      <header style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 700, color: '#fbbf24' }}>Prize Announcements</h1>
        <p style={{ color: 'var(--text-muted)' }}>Staff panel to announce prizes for reviewed literature</p>
      </header>

      {loading && <p>Loading submissions...</p>}
      
      <div style={{ display: 'grid', gap: '1.5rem' }}>
        {submissions.filter(sub => sub.status !== 'pending').map(sub => (
          <div key={sub.id} className="glass-panel" style={{ padding: '1.5rem', border: sub.status === 'won' ? '1px solid #fbbf24' : 'none' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <span className="category-badge">{sub.literature_type.toUpperCase()}</span>
              <span style={{ color: sub.status === 'won' ? '#fbbf24' : '#86efac' }}>Status: {sub.status}</span>
            </div>
            <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>Submitted by: {sub.student_email}</p>
            
            <div style={{ marginBottom: '1rem', padding: '1rem', borderLeft: '3px solid var(--accent-primary)', background: 'rgba(255,255,255,0.05)' }}>
              <strong>Admin Review:</strong> {sub.admin_review}
            </div>

            {sub.prize && (
              <div style={{ marginBottom: '1rem', padding: '1rem', borderLeft: '3px solid #fbbf24', background: 'rgba(251,191,36,0.1)' }}>
                <strong>Prize Awarded:</strong> {sub.prize}
              </div>
            )}

            {sub.status === 'reviewed' && (
              prizeId === sub.id ? (
                <form onSubmit={(e) => handlePrize(e, sub.id)}>
                  <input type="text" value={prizeText} onChange={e => setPrizeText(e.target.value)} required placeholder="e.g., 1st Place - Gold Medal" style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', marginBottom: '1rem' }} />
                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <button type="submit" className="btn btn-primary" style={{ background: '#fbbf24', color: '#000' }}>Announce Prize</button>
                    <button type="button" className="btn btn-secondary" onClick={() => setPrizeId(null)}>Cancel</button>
                  </div>
                </form>
              ) : (
                <button className="btn btn-primary" style={{ background: '#fbbf24', color: '#000' }} onClick={() => { setPrizeId(sub.id); setPrizeText(''); }}>Award Prize</button>
              )
            )}
          </div>
        ))}
        {!loading && submissions.filter(sub => sub.status !== 'pending').length === 0 && <p>No reviewed submissions available to prize.</p>}
      </div>
    </div>
  );
}
