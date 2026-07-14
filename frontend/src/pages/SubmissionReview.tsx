import React, { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';
import { Link } from 'react-router-dom';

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

export default function SubmissionReview() {
  const { token } = useAuth();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  // Review state
  const [reviewText, setReviewText] = useState('');
  const [reviewingId, setReviewingId] = useState<string | null>(null);

  const fetchSubmissions = () => {
    fetch('/api/submissions')
      .then(res => res.json())
      .then(data => { setSubmissions(data); setLoading(false); })
      .catch(console.error);
  };

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const handleReview = async (e: React.FormEvent, id: string) => {
    e.preventDefault();
    if (!token) return;
    try {
      const res = await fetch(`/api/submissions/${id}/review`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ admin_review: reviewText })
      });
      if (res.ok) {
        fetchSubmissions();
        setReviewingId(null);
        setReviewText('');
      } else alert('Failed to submit review');
    } catch (err) { console.error(err); }
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '2rem auto' }}>
      <header style={{ textAlign: 'center', marginBottom: '2rem', position: 'relative' }}>
        <Link to="/admin" style={{ position: 'absolute', left: 0, top: '10px', color: 'var(--accent-primary)', textDecoration: 'none' }}>
          &larr; Back to Dashboard
        </Link>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 700, color: '#fff' }}>Submission Review</h1>
        <p style={{ color: 'var(--text-muted)' }}>Review student literature for competitions</p>
      </header>

      {loading && <p>Loading submissions...</p>}
      
      <div style={{ display: 'grid', gap: '1.5rem' }}>
        {submissions.map(sub => (
          <div key={sub.id} className="glass-panel" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <span className="category-badge">{sub.literature_type.toUpperCase()}</span>
              <span style={{ color: sub.status === 'pending' ? '#fca5a5' : '#86efac' }}>Status: {sub.status}</span>
            </div>
            <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>Submitted by: {sub.student_email}</p>
            
            <div style={{ background: 'rgba(0,0,0,0.2)', padding: '1rem', borderRadius: '8px', marginBottom: '1rem', whiteSpace: 'pre-wrap' }}>
              {sub.literature_type === 'drawing' ? (
                <img src={sub.media_url} alt="Submission" style={{ maxWidth: '100%', borderRadius: '8px' }} />
              ) : (
                sub.content
              )}
            </div>

            {sub.admin_review && (
              <div style={{ marginBottom: '1rem', padding: '1rem', borderLeft: '3px solid var(--accent-primary)', background: 'rgba(255,255,255,0.05)' }}>
                <strong>Your Review:</strong> {sub.admin_review}
              </div>
            )}

            {sub.prize && (
              <div style={{ marginBottom: '1rem', padding: '1rem', borderLeft: '3px solid #fbbf24', background: 'rgba(251,191,36,0.1)' }}>
                <strong>Staff Prize:</strong> {sub.prize}
              </div>
            )}

            {sub.status === 'pending' && (
              reviewingId === sub.id ? (
                <form onSubmit={(e) => handleReview(e, sub.id)}>
                  <textarea value={reviewText} onChange={e => setReviewText(e.target.value)} required rows={3} placeholder="Write your review here..." style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', marginBottom: '1rem' }}></textarea>
                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <button type="submit" className="btn btn-primary">Submit Review</button>
                    <button type="button" className="btn btn-secondary" onClick={() => setReviewingId(null)}>Cancel</button>
                  </div>
                </form>
              ) : (
                <button className="btn btn-primary" onClick={() => { setReviewingId(sub.id); setReviewText(''); }}>Write Review</button>
              )
            )}
          </div>
        ))}
        {!loading && submissions.length === 0 && <p>No submissions found.</p>}
      </div>
    </div>
  );
}
