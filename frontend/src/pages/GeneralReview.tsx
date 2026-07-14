import React, { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';

interface Article {
  id: string;
  title: string;
  excerpt: string;
  author: string;
  category: string;
  status: string;
  created_at: string;
}

export default function GeneralReview() {
  const { token, user } = useAuth();
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchArticles = () => {
    fetch('/api/admin/articles', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => { setArticles(data); setLoading(false); })
      .catch(console.error);
  };

  useEffect(() => {
    fetchArticles();
  }, []);

  const updateStatus = async (id: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/articles/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        fetchArticles();
      } else alert('Failed to update status');
    } catch (err) { console.error(err); }
  };

  return (
    <div style={{ maxWidth: '1200px', margin: '2rem auto' }}>
      <header style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 700, color: '#fff' }}>Editorial Workflow</h1>
        <p style={{ color: 'var(--text-muted)' }}>Manage general article submissions and lifecycle.</p>
      </header>

      {loading && <p>Loading articles...</p>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {articles.filter(a => a.status !== 'published').map(article => (
          <div key={article.id} className="glass-panel" style={{ padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span className="category-badge">{article.category}</span>
                <span style={{ 
                  padding: '0.2rem 0.6rem', 
                  borderRadius: '12px', 
                  fontSize: '0.8rem', 
                  background: article.status === 'approved' ? 'rgba(134,239,172,0.2)' : 'rgba(251,191,36,0.2)',
                  color: article.status === 'approved' ? '#86efac' : '#fbbf24'
                }}>
                  {article.status.replace('_', ' ').toUpperCase()}
                </span>
              </div>
              <h3 style={{ fontSize: '1.25rem' }}>{article.title}</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>By {article.author}</p>
            </div>
            
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {article.status === 'under_review' && (
                <>
                  <button className="btn btn-secondary" style={{ background: '#22c55e', color: 'black' }} onClick={() => updateStatus(article.id, 'approved')}>Approve</button>
                  <button className="btn btn-secondary" style={{ background: '#ef4444', color: 'white' }} onClick={() => updateStatus(article.id, 'rejected')}>Reject</button>
                </>
              )}
              {article.status === 'approved' && user?.role === 'admin' && (
                <button className="btn btn-primary" onClick={() => updateStatus(article.id, 'published')}>Publish to Live</button>
              )}
            </div>
          </div>
        ))}
        {!loading && articles.filter(a => a.status !== 'published').length === 0 && (
          <p>No articles pending review.</p>
        )}
      </div>
    </div>
  );
}
