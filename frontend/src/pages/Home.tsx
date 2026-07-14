import React, { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';
import { Link } from 'react-router-dom';

interface Article {
  id: string;
  title: string;
  excerpt: string;
  author: string;
  category: string;
  image_url: string;
  created_at: string;
}

export default function Home() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/articles')
      .then(res => res.json())
      .then(data => { setArticles(data); setLoading(false); })
      .catch(console.error);
  }, []);

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem 1rem' }}>
      <header style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <h1 style={{ fontSize: '3rem', fontWeight: 800, background: 'var(--gradient-text)', WebkitBackgroundClip: 'text', color: 'transparent', marginBottom: '1rem' }}>
          E-Magazine 2026
        </h1>
        <p style={{ fontSize: '1.25rem', color: 'var(--text-muted)' }}>
          Discover the latest stories, research, and creative works from our community.
        </p>
      </header>

      {loading && <p style={{ textAlign: 'center' }}>Loading published articles...</p>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '2rem' }}>
        {articles.map((article) => (
          <article key={article.id} className="glass-panel" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            {article.image_url ? (
              <img src={article.image_url} alt={article.title} style={{ width: '100%', height: '200px', objectFit: 'cover' }} />
            ) : (
              <div style={{ width: '100%', height: '200px', background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                No Image
              </div>
            )}
            <div style={{ padding: '1.5rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
              <span className="category-badge" style={{ alignSelf: 'flex-start', marginBottom: '0.5rem' }}>{article.category}</span>
              <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', color: 'var(--text-main)' }}>{article.title}</h3>
              <p style={{ color: 'var(--text-muted)', marginBottom: '1rem', flex: 1 }}>{article.excerpt}</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                <span style={{ fontSize: '0.9rem', color: 'var(--accent-primary)' }}>By {article.author}</span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{new Date(article.created_at).toLocaleDateString()}</span>
              </div>
            </div>
          </article>
        ))}
      </div>
      
      {!loading && articles.length === 0 && (
        <div style={{ textAlign: 'center', padding: '3rem', background: 'rgba(255,255,255,0.05)', borderRadius: '12px' }}>
          <h2>No articles published yet.</h2>
          <p style={{ color: 'var(--text-muted)' }}>Check back soon for our first issue!</p>
        </div>
      )}
    </div>
  );
}
