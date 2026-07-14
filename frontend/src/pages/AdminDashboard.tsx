import { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';
import { Link } from 'react-router-dom';

interface Article {
  id: string;
  title: string;
  excerpt: string;
  author: string;
  category: string;
  image_url?: string;
  media_url?: string;
  created_at?: string;
}

export default function AdminDashboard() {
  const { token } = useAuth();
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [currentArticle, setCurrentArticle] = useState<Article>({
    id: '', title: '', excerpt: '', author: '', category: '', image_url: '', media_url: ''
  });

  const fetchArticles = () => {
    setLoading(true);
    fetch('/api/admin/articles', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch');
        return res.json();
      })
      .then(data => {
        setArticles(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setError("Error loading articles");
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchArticles();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setCurrentArticle(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    const url = isEditing 
      ? `/api/articles/${currentArticle.id}` 
      : '/api/articles';
    const method = isEditing ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(currentArticle)
      });
      if (!res.ok) throw new Error('Failed to save article');
      fetchArticles();
      setIsEditing(false);
      setCurrentArticle({ id: '', title: '', excerpt: '', author: '', category: '', image_url: '', media_url: '' });
    } catch (err) {
      console.error(err);
      alert('Error saving article');
    }
  };

  const handleEdit = (article: Article) => {
    setCurrentArticle(article);
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string) => {
    if (!token || !window.confirm("Are you sure you want to delete this article?")) return;

    try {
      const res = await fetch(`/api/articles/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!res.ok) throw new Error('Failed to delete');
      fetchArticles();
    } catch (err) {
      console.error(err);
      alert('Error deleting article');
    }
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setCurrentArticle({ id: '', title: '', excerpt: '', author: '', category: '', image_url: '', media_url: '' });
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '2rem auto' }}>
      <header style={{ textAlign: 'center', marginBottom: '2rem', position: 'relative' }}>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 700, color: '#fff' }}>Admin Dashboard</h1>
        <p style={{ color: 'var(--text-muted)' }}>Manage your E-Magazine Content</p>
        <Link to="/admin/staff" style={{ position: 'absolute', right: 0, top: '10px', color: 'var(--accent-primary)', textDecoration: 'none' }}>
          Manage Staff &rarr;
        </Link>
      </header>

      <section className="glass-panel" style={{ padding: '2rem', marginBottom: '3rem' }}>
        <h2 style={{ marginBottom: '1.5rem', fontSize: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.5rem' }}>
          {isEditing ? 'Edit Article' : 'Create New Article'}
        </h2>
        
        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="input-group">
              <label>Title</label>
              <input type="text" name="title" value={currentArticle.title} onChange={handleChange} required />
            </div>
            <div className="input-group">
              <label>Category</label>
              <input type="text" name="category" value={currentArticle.category} onChange={handleChange} required />
            </div>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="input-group">
              <label>Author</label>
              <input type="text" name="author" value={currentArticle.author} onChange={handleChange} required />
            </div>
            <div className="input-group">
              <label>Image URL (Optional)</label>
              <input type="text" name="image_url" value={currentArticle.image_url} onChange={handleChange} />
            </div>
          </div>

          <div className="input-group">
            <label>Excerpt</label>
            <textarea name="excerpt" value={currentArticle.excerpt} onChange={handleChange} required rows={3} style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white' }}></textarea>
          </div>

          <div className="input-group">
            <label>Media / Podcast URL (Optional)</label>
            <input type="text" name="media_url" value={currentArticle.media_url} onChange={handleChange} />
          </div>

          <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
            <button type="submit" className="btn btn-primary">
              {isEditing ? 'Update Article' : 'Create Article'}
            </button>
            {isEditing && (
              <button type="button" className="btn btn-secondary" onClick={cancelEdit}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section>
        <h2 style={{ marginBottom: '1.5rem', fontSize: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.5rem' }}>
          Existing Articles
        </h2>
        
        {loading && <p>Loading articles...</p>}
        {error && <p style={{ color: '#fca5a5' }}>{error}</p>}
        
        <div style={{ display: 'grid', gap: '1rem' }}>
          {!loading && !error && articles.map(article => (
            <div key={article.id} className="glass-panel" style={{ padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: '1.25rem', marginBottom: '0.25rem' }}>{article.title}</h3>
                <span className="category-badge" style={{ display: 'inline-block', marginBottom: '0.5rem', fontSize: '0.8rem' }}>{article.category}</span>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>By {article.author}</p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }} onClick={() => handleEdit(article)}>Edit</button>
                <button className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem', background: 'var(--accent-color)' }} onClick={() => handleDelete(article.id)}>Delete</button>
              </div>
            </div>
          ))}
          {!loading && !error && articles.length === 0 && (
            <p style={{ color: 'var(--text-muted)' }}>No articles found.</p>
          )}
        </div>
      </section>
    </div>
  );
}
