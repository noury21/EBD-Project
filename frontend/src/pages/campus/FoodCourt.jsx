import { useEffect, useState } from 'react';
import { api } from '../../campusApi';
import { useApi, useAction } from '../../hooks';
import { PageHeader, Notices, ListState, Field, StatusBadge } from '../../components/ui';
import { money, when } from '../../format';

const CATEGORY_ICONS = { Meals: '🍛', Sandwiches: '🥙', Snacks: '🥨', Drinks: '🥤', Desserts: '🍰' };
const CATEGORY_ORDER = Object.keys(CATEGORY_ICONS);
const byCategory = (a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category) || a.name.localeCompare(b.name);


// Pickup times every 15 minutes, from at least 15 minutes from now, for the next 6 hours
function pickupSlots() {
  const first = new Date(Date.now() + 15 * 60 * 1000);
  first.setSeconds(0, 0);
  first.setMinutes(Math.ceil(first.getMinutes() / 15) * 15);
  return Array.from({ length: 24 }, (_, i) => new Date(first.getTime() + i * 15 * 60 * 1000));
}
const clock = (date) => new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const storeOf = (order) => order.outlet ?? order.items[0]?.outlet;

// Everyone: choose a store, order ahead from its menu, pick it up at the counter.
// The order moves along by itself: Preparing 10 minutes before pickup, Ready at the pickup time.
export default function FoodCourt() {
  const outlets = useApi('/food/outlets');
  const menu = useApi('/food/menu');
  const orders = useApi('/food/orders/mine');
  const action = useAction();
  const [store, setStore] = useState(null);
  const [cart, setCart] = useState({}); // menuItemId -> quantity, all from one store
  const [note, setNote] = useState('');
  const [slots, setSlots] = useState(pickupSlots);
  const [pickupAt, setPickupAt] = useState(() => slots[0].toISOString());

  // Check for "Ready" every 30 seconds while the page is open
  const reloadOrders = orders.reload;
  useEffect(() => {
    const timer = setInterval(reloadOrders, 30000);
    return () => clearInterval(timer);
  }, [reloadOrders]);

  const allItems = menu.data ?? [];
  const items = allItems.filter((i) => i.outlet === store).sort(byCategory);
  const lines = items.filter((i) => cart[i._id]);
  const total = lines.reduce((sum, i) => sum + i.price * cart[i._id], 0);

  function chooseStore(name) {
    if (name === store) return;
    if (lines.length > 0 && !window.confirm(`Your order from ${store} will be emptied. Switch to ${name}?`)) return;
    setCart({});
    setStore(name);
  }

  const setQty = (id, qty) => setCart((c) => {
    const next = { ...c };
    if (qty <= 0) delete next[id];
    else next[id] = Math.min(qty, 10);
    return next;
  });

  async function placeOrder() {
    const body = { items: lines.map((i) => ({ menuItem: i._id, quantity: cart[i._id] })), pickupAt, note };
    const order = await action.run(() => api('/food/orders', { method: 'POST', body }));
    if (order) {
      action.setMessage(`Order placed! Pick it up at ${order.outlet} at ${clock(order.pickupAt)}. Your code is ${order.pickupCode}.`);
      orders.setData((list) => [order, ...(list ?? [])]);
      setCart({});
      setNote('');
      const fresh = pickupSlots();
      setSlots(fresh);
      setPickupAt(fresh[0].toISOString());
    }
  }

  async function cancel(id) {
    if (!window.confirm('Cancel this order?')) return;
    const order = await action.run(() => api(`/food/orders/${id}/cancel`, { method: 'PATCH' }), 'Order cancelled.');
    if (order) orders.setData((list) => list.map((o) => (o._id === id ? order : o)));
  }

  const active = (orders.data ?? []).filter((o) => ['Placed', 'Preparing', 'Ready'].includes(o.status));
  const past = (orders.data ?? []).filter((o) => !active.includes(o));

  return (
    <main className="page page-wide">
      <PageHeader title="Food court" subtitle="Order from your tutorial, skip the queue, and just pick it up at the counter." />
      <Notices message={action.message} error={action.error} />

      {active.length > 0 && (
        <section className="section-title">
          <h2>Waiting for pickup</h2>
          <div className="listing-grid">
            {active.map((o) => <OrderCard key={o._id} order={o} onCancel={cancel} busy={action.busy} />)}
          </div>
        </section>
      )}

      <h2 className="section-title">1. Choose a store</h2>
      <ListState loading={outlets.loading || menu.loading} error={outlets.error || menu.error} />
      <div className="store-grid" role="group" aria-label="Stores">
        {(outlets.data ?? []).map((name) => {
          const count = allItems.filter((i) => i.outlet === name).length;
          return (
            <button key={name} type="button" className={`store ${store === name ? 'active' : ''}`} onClick={() => chooseStore(name)} aria-pressed={store === name}>
              <span className="store-mark">{name[0]}</span>
              <span className="store-name">{name}</span>
              <span className="store-count">{count} {count === 1 ? 'item' : 'items'}</span>
            </button>
          );
        })}
      </div>

      {store && (
        <div className="split split-reverse section-title">
          <div>
            <h2>2. Pick from the {store} menu</h2>
            <ListState empty={items.length === 0} emptyTitle="No items yet" emptyText={`${store} has not put its menu online yet.`} />
            <div className="listing-grid">
              {items.map((i) => (
                <article key={i._id} className="listing">
                  <div className="item-head">
                    <span className="price">{money(i.price)}</span>
                    <span className="badge">{CATEGORY_ICONS[i.category]} {i.category}</span>
                  </div>
                  <strong>{i.name}</strong>
                  {i.description && <p className="small muted">{i.description}</p>}
                  <div className="qty">
                    <button type="button" className="btn-sm" onClick={() => setQty(i._id, (cart[i._id] ?? 0) - 1)} disabled={!cart[i._id]} aria-label={`One less ${i.name}`}>−</button>
                    <span aria-live="polite">{cart[i._id] ?? 0}</span>
                    <button type="button" className="btn-sm" onClick={() => setQty(i._id, (cart[i._id] ?? 0) + 1)} aria-label={`One more ${i.name}`}>+</button>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <aside className="card auth-form sticky">
            <h2 className="card-title">🧾 3. Your order from {store}</h2>
            {lines.length === 0 ? <p className="muted">Add items with the + buttons.</p> : (
              <ul className="receipt">
                {lines.map((i) => (
                  <li key={i._id}><span>{cart[i._id]} × {i.name}</span><strong>{money(i.price * cart[i._id])}</strong></li>
                ))}
                <li className="receipt-total"><span>Total</span><strong>{money(total)}</strong></li>
              </ul>
            )}
            <Field label="Pick up at">
              <select value={pickupAt} onChange={(e) => setPickupAt(e.target.value)}>
                {slots.map((d) => <option key={d.toISOString()} value={d.toISOString()}>{clock(d)}</option>)}
              </select>
            </Field>
            <Field label="Note for the store (optional)">
              <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="e.g. no onions" />
            </Field>
            <button type="button" className="btn-primary" disabled={lines.length === 0 || action.busy} onClick={placeOrder}>Place order</button>
            <p className="hint">Pay at the counter when you pick it up.</p>
          </aside>
        </div>
      )}

      <h2 className="section-title">Past orders</h2>
      <ListState loading={orders.loading} error={orders.error} empty={past.length === 0} emptyTitle="No past orders" emptyText="Collected and cancelled orders show up here." />
      <ul className="exam-request-list">
        {past.map((o) => (
          <li key={o._id}>
            <div className="item-head">
              <h4>{storeOf(o)}: {o.items.map((i) => `${i.quantity} × ${i.name}`).join(', ')}</h4>
              <StatusBadge status={o.status} />
            </div>
            <div className="item-meta">
              <span>Total <strong>{money(o.total)}</strong></span>
              <span>Ordered {when(o.createdAt)}</span>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}

// An open order: its pickup code, store, time and progress
function OrderCard({ order: o, onCancel, busy }) {
  const ready = o.status === 'Ready';
  return (
    <article className={`listing pickup ${ready ? 'ready' : ''}`}>
      <div className="item-head">
        <strong>{storeOf(o)}</strong>
        <StatusBadge status={o.status} />
      </div>
      {o.pickupCode && <div className="pickup-code" aria-label={`Pickup code ${o.pickupCode}`}>{o.pickupCode}</div>}
      <p className="small">
        {ready ? <strong>Ready! Show this code at the {storeOf(o)} counter.</strong> : <>Pick up at <strong>{o.pickupAt ? clock(o.pickupAt) : 'the counter'}</strong></>}
      </p>
      <OrderProgress status={o.status} />
      <ul className="receipt">
        {o.items.map((i) => <li key={i.menuItem}><span>{i.quantity} × {i.name}</span><span>{money(i.price * i.quantity)}</span></li>)}
        <li className="receipt-total"><span>Pay at pickup</span><strong>{money(o.total)}</strong></li>
      </ul>
      {o.note && <p className="small">📝 {o.note}</p>}
      {o.status === 'Placed' && (
        <div className="listing-actions">
          <button className="btn-danger btn-sm" onClick={() => onCancel(o._id)} disabled={busy}>Cancel order</button>
        </div>
      )}
    </article>
  );
}

const STEPS = ['Placed', 'Preparing', 'Ready', 'Collected'];

function OrderProgress({ status }) {
  if (status === 'Cancelled') return null;
  const at = STEPS.indexOf(status);
  return (
    <ol className="progress" aria-label={`Order status: ${status}`}>
      {STEPS.map((s, i) => <li key={s} className={i <= at ? 'done' : ''}>{s}</li>)}
    </ol>
  );
}
