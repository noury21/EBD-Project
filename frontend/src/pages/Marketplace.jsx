import { useEffect, useState } from 'react';
import { API_URL } from '../api';

const LISTINGS_URL = `${API_URL}/listings`;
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
  const res = await fetch(`${LISTINGS_URL}${path}`, {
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
      type="button"
      className={`tab ${tab === name ? 'active' : ''}`}
      aria-pressed={tab === name}
      onClick={() => setTab(name)}
    >
      {label}
    </button>
  );

  return (
    <main className="page page-wide">
      <div className="page-header">
        <div>
          <h1>Marketplace</h1>
          <p className="subtitle">Buy and sell books, calculators and more with other GIU students.</p>
        </div>
      </div>

      {message && <p className="alert alert-success" role="status">{message}</p>}
      {error && <p className="error" role="alert">{error}</p>}

      <div className="split">
        <form className="card auth-form" onSubmit={handleSubmit}>
          <h2 className="card-title">{editingId ? 'Edit listing' : 'Sell an item'}</h2>

          <div className="field">
            <label htmlFor="item-details">Item details *</label>
            <textarea
              id="item-details"
              name="itemDetails"
              value={form.itemDetails}
              onChange={handleChange}
              rows={3}
              placeholder="e.g. Casio fx-991ES calculator, works perfectly"
              required
            />
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="item-price">Price (EGP) *</label>
              <input id="item-price" type="number" name="price" value={form.price} onChange={handleChange} min="0" step="any" required />
            </div>

            <div className="field">
              <label htmlFor="item-condition">Condition *</label>
              <select id="item-condition" name="condition" value={form.condition} onChange={handleChange}>
                {CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="item-contact">Contact information *</label>
            <input
              id="item-contact"
              name="contactInformation"
              value={form.contactInformation}
              onChange={handleChange}
              placeholder="e.g. WhatsApp 01xxxxxxxxx"
              required
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn-primary">{editingId ? 'Save changes' : 'Post listing'}</button>
            {editingId && (
              <button type="button" onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>
        </form>

        <div>
          <div className="tabs" role="group" aria-label="Which listings to show">
            {tabButton('browse', `Available listings (${available.length})`)}
            {tabButton('mine', `My listings (${mine.length})`)}
          </div>

          {loading && <p className="loading">Loading listings…</p>}

          {!loading && tab === 'browse' && (
            available.length === 0 ? (
              <div className="empty"><strong>Nothing for sale yet</strong>Be the first to post an item.</div>
            ) : (
              <div className="listing-grid">
                {available.map((l) => (
                  <article key={l._id} className="listing">
                    <div className="item-head">
                      <span className="price">{formatPrice(l.price)}</span>
                      <span className="badge">{l.condition}</span>
                    </div>
                    <p>{l.itemDetails}</p>
                    <p className="small"><strong>Contact:</strong> {l.contactInformation}</p>
                    <p className="listing-footer">
                      Sold by {l.seller?.name || 'a student'} · posted {formatDate(l.createdAt)}
                      {mine.some((m) => m._id === l._id) && <> · <span className="badge badge-brand">Your listing</span></>}
                    </p>
                  </article>
                ))}
              </div>
            )
          )}

          {!loading && tab === 'mine' && (
            mine.length === 0 ? (
              <div className="empty"><strong>No listings yet</strong>Items you post will show up here.</div>
            ) : (
              <div className="listing-grid">
                {mine.map((l) => (
                  <article key={l._id} className={`listing ${l.availabilityStatus === 'Sold' ? 'sold' : ''}`}>
                    <div className="item-head">
                      <span className="price">{formatPrice(l.price)}</span>
                      <span className={`badge ${l.availabilityStatus === 'Sold' ? '' : 'badge-success'}`}>
                        {l.availabilityStatus}
                      </span>
                    </div>
                    <p>{l.itemDetails}</p>
                    <p className="small"><strong>Condition:</strong> {l.condition}</p>
                    <p className="small"><strong>Contact:</strong> {l.contactInformation}</p>
                    <p className="listing-footer">Posted {formatDate(l.createdAt)}</p>

                    <div className="listing-actions">
                      {l.availabilityStatus === 'Available' && (
                        <>
                          <button className="btn-sm" onClick={() => startEditing(l)}>Edit</button>
                          <button className="btn-sm" onClick={() => handleMarkSold(l._id)}>Mark as sold</button>
                        </>
                      )}
                      <button className="btn-danger btn-sm" onClick={() => handleDelete(l._id)}>Delete</button>
                    </div>
                  </article>
                ))}
              </div>
            )
          )}
        </div>
      </div>
    </main>
  );
}
