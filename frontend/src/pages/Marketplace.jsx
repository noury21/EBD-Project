import { useEffect, useState } from 'react';

// NOTE: match these two lines to how the rest of the frontend does it
const API_URL = 'http://localhost:3000/api/listings';
const getToken = () => localStorage.getItem('token');

const CONDITIONS = ['New', 'Like new', 'Good', 'Fair', 'Poor'];

const emptyForm = {
  itemDetails: '',
  price: '',
  condition: 'Good',
  contactInformation: '',
};

// Calls the backend with the logged-in user's token
const api = async (path, method = 'GET', body) => {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return null; // DELETE sends no body

  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Something went wrong');
  return data;
};

const formatPrice = (price) => `${Number(price).toLocaleString()} EGP`;
const formatDate = (date) => new Date(date).toLocaleDateString();

const cardStyle = { border: '1px solid #ddd', borderRadius: 8, padding: 16, marginBottom: 12 };

export default function Marketplace() {
  const [tab, setTab] = useState('browse'); // 'browse' or 'mine'
  const [available, setAvailable] = useState([]);
  const [mine, setMine] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null); // id of the listing being edited, or null
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadListings = async () => {
    try {
      const [availableData, mineData] = await Promise.all([api(''), api('/mine')]);
      setAvailable(availableData);
      setMine(mineData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadListings();
  }, []);

  const showMessage = (text) => {
    setMessage(text);
    setError('');
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    const body = { ...form, price: Number(form.price) };

    try {
      if (editingId) {
        await api(`/${editingId}`, 'PUT', body);
        showMessage('Your listing was updated');
      } else {
        await api('', 'POST', body);
        showMessage('Your listing is now on the marketplace');
      }
      resetForm();
      setTab('mine');
      loadListings();
    } catch (err) {
      setError(err.message);
    }
  };

  const startEditing = (listing) => {
    setEditingId(listing._id);
    setForm({
      itemDetails: listing.itemDetails,
      price: String(listing.price),
      condition: listing.condition,
      contactInformation: listing.contactInformation,
    });
    setMessage('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMarkSold = async (id) => {
    try {
      await api(`/${id}/sold`, 'PATCH');
      showMessage('Listing marked as sold');
      if (editingId === id) resetForm();
      loadListings();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this listing? This cannot be undone.')) return;
    try {
      await api(`/${id}`, 'DELETE');
      showMessage('Listing deleted');
      if (editingId === id) resetForm();
      loadListings();
    } catch (err) {
      setError(err.message);
    }
  };

  const tabButton = (name, label) => (
    <button
      onClick={() => setTab(name)}
      style={{ fontWeight: tab === name ? 'bold' : 'normal', textDecoration: tab === name ? 'underline' : 'none' }}
    >
      {label}
    </button>
  );

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: 20 }}>
      <h1>Marketplace</h1>

      {message && <p style={{ color: '#2f855a' }}>{message}</p>}
      {error && <p style={{ color: '#c53030' }}>{error}</p>}

      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12, marginBottom: 32 }}>
        <h2>{editingId ? 'Edit listing' : 'Sell an item'}</h2>

        <label>
          Item details *
          <textarea
            name="itemDetails"
            value={form.itemDetails}
            onChange={handleChange}
            rows={3}
            placeholder="e.g. Casio fx-991ES calculator, works perfectly"
            required
          />
        </label>

        <label>
          Price (EGP) *
          <input type="number" name="price" value={form.price} onChange={handleChange} min="0" step="any" required />
        </label>

        <label>
          Condition *
          <select name="condition" value={form.condition} onChange={handleChange}>
            {CONDITIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label>
          Contact information *
          <input
            name="contactInformation"
            value={form.contactInformation}
            onChange={handleChange}
            placeholder="e.g. WhatsApp 01xxxxxxxxx"
            required
          />
        </label>

        <div style={{ display: 'flex', gap: 8 }}>
          <button type="submit">{editingId ? 'Save changes' : 'Post listing'}</button>
          {editingId && (
            <button type="button" onClick={resetForm}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {tabButton('browse', `Available listings (${available.length})`)}
        {tabButton('mine', `My listings (${mine.length})`)}
      </div>

      {loading && <p>Loading...</p>}

      {!loading && tab === 'browse' && (
        available.length === 0 ? (
          <p>There are no items for sale right now.</p>
        ) : (
          available.map((l) => (
            <div key={l._id} style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <strong>{formatPrice(l.price)}</strong>
                <span>{l.condition}</span>
              </div>
              <p>{l.itemDetails}</p>
              <p>Contact: {l.contactInformation}</p>
              <p style={{ fontSize: 12, color: '#718096' }}>
                Sold by {l.seller?.name || 'a student'} · posted {formatDate(l.createdAt)}
                {mine.some((m) => m._id === l._id) && ' · (your listing)'}
              </p>
            </div>
          ))
        )
      )}

      {!loading && tab === 'mine' && (
        mine.length === 0 ? (
          <p>You haven't listed anything yet.</p>
        ) : (
          mine.map((l) => (
            <div key={l._id} style={{ ...cardStyle, opacity: l.availabilityStatus === 'Sold' ? 0.6 : 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <strong>{formatPrice(l.price)}</strong>
                <span style={{ fontWeight: 'bold', color: l.availabilityStatus === 'Sold' ? '#718096' : '#2f855a' }}>
                  {l.availabilityStatus}
                </span>
              </div>
              <p>{l.itemDetails}</p>
              <p>Condition: {l.condition}</p>
              <p>Contact: {l.contactInformation}</p>
              <p style={{ fontSize: 12, color: '#718096' }}>Posted {formatDate(l.createdAt)}</p>

              <div style={{ display: 'flex', gap: 8 }}>
                {l.availabilityStatus === 'Available' && (
                  <>
                    <button onClick={() => startEditing(l)}>Edit</button>
                    <button onClick={() => handleMarkSold(l._id)}>Mark as sold</button>
                  </>
                )}
                <button onClick={() => handleDelete(l._id)}>Delete</button>
              </div>
            </div>
          ))
        )
      )}
    </div>
  );
}
