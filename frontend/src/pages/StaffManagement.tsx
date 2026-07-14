import { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';
import { Link } from 'react-router-dom';

interface Staff {
  id: string;
  name: string;
  position: string;
  department: string;
  bio: string;
  image_url?: string;
  created_at?: string;
}

export default function StaffManagement() {
  const { token } = useAuth();
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [currentStaff, setCurrentStaff] = useState<Staff>({
    id: '', name: '', position: '', department: '', bio: '', image_url: ''
  });

  const fetchStaff = () => {
    setLoading(true);
    fetch('/api/staff')
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch');
        return res.json();
      })
      .then(data => {
        setStaffList(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setError("Error loading staff profiles");
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setCurrentStaff(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    const url = isEditing 
      ? `/api/staff/${currentStaff.id}` 
      : '/api/staff';
    const method = isEditing ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(currentStaff)
      });
      if (!res.ok) throw new Error('Failed to save staff profile');
      fetchStaff();
      setIsEditing(false);
      setCurrentStaff({ id: '', name: '', position: '', department: '', bio: '', image_url: '' });
    } catch (err) {
      console.error(err);
      alert('Error saving staff profile');
    }
  };

  const handleEdit = (staff: Staff) => {
    setCurrentStaff(staff);
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string) => {
    if (!token || !window.confirm("Are you sure you want to delete this staff profile?")) return;

    try {
      const res = await fetch(`/api/staff/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!res.ok) throw new Error('Failed to delete');
      fetchStaff();
    } catch (err) {
      console.error(err);
      alert('Error deleting staff profile');
    }
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setCurrentStaff({ id: '', name: '', position: '', department: '', bio: '', image_url: '' });
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '2rem auto' }}>
      <header style={{ textAlign: 'center', marginBottom: '2rem', position: 'relative' }}>
        <Link to="/admin" style={{ position: 'absolute', left: 0, top: '10px', color: 'var(--accent-primary)', textDecoration: 'none' }}>
          &larr; Back to Articles
        </Link>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 700, color: '#fff' }}>Staff Management</h1>
        <p style={{ color: 'var(--text-muted)' }}>Manage E-Magazine Staff Profiles</p>
      </header>

      <section className="glass-panel" style={{ padding: '2rem', marginBottom: '3rem' }}>
        <h2 style={{ marginBottom: '1.5rem', fontSize: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.5rem' }}>
          {isEditing ? 'Edit Staff Profile' : 'Add New Staff Member'}
        </h2>
        
        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="input-group">
              <label>Name</label>
              <input type="text" name="name" value={currentStaff.name} onChange={handleChange} required />
            </div>
            <div className="input-group">
              <label>Position</label>
              <input type="text" name="position" value={currentStaff.position} onChange={handleChange} required />
            </div>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="input-group">
              <label>Department</label>
              <input type="text" name="department" value={currentStaff.department} onChange={handleChange} required />
            </div>
            <div className="input-group">
              <label>Image URL (Optional)</label>
              <input type="text" name="image_url" value={currentStaff.image_url} onChange={handleChange} />
            </div>
          </div>

          <div className="input-group">
            <label>Bio</label>
            <textarea name="bio" value={currentStaff.bio} onChange={handleChange} rows={3} style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white' }}></textarea>
          </div>

          <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
            <button type="submit" className="btn btn-primary">
              {isEditing ? 'Update Profile' : 'Add Staff Member'}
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
          Existing Staff Profiles
        </h2>
        
        {loading && <p>Loading staff profiles...</p>}
        {error && <p style={{ color: '#fca5a5' }}>{error}</p>}
        
        <div style={{ display: 'grid', gap: '1rem' }}>
          {!loading && !error && staffList.map(staff => (
            <div key={staff.id} className="glass-panel" style={{ padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: '1.25rem', marginBottom: '0.25rem' }}>{staff.name}</h3>
                <span className="category-badge" style={{ display: 'inline-block', marginBottom: '0.5rem', fontSize: '0.8rem' }}>{staff.department}</span>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{staff.position}</p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }} onClick={() => handleEdit(staff)}>Edit</button>
                <button className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem', background: 'var(--accent-color)' }} onClick={() => handleDelete(staff.id)}>Delete</button>
              </div>
            </div>
          ))}
          {!loading && !error && staffList.length === 0 && (
            <p style={{ color: 'var(--text-muted)' }}>No staff profiles found.</p>
          )}
        </div>
      </section>
    </div>
  );
}
