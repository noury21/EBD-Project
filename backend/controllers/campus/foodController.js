import { MenuItem, FoodOrder, OUTLETS } from '../../models/campus/Food.js';
import { handle, optionalText, oneOf, int, dateTime, findOr404, HttpError } from './helpers.js';

const MINUTE = 60 * 1000;

// Orders move along by the clock, so no one has to run a pickup queue:
// Preparing 10 minutes before pickup, Ready at the pickup time, Collected 2 hours after it
const moveOrdersAlong = async (customer) => {
  const now = Date.now();
  await FoodOrder.updateMany({ customer, status: { $in: ['Placed', 'Preparing', 'Ready'] }, pickupAt: { $lte: new Date(now - 120 * MINUTE) } }, { status: 'Collected' });
  await FoodOrder.updateMany({ customer, status: { $in: ['Placed', 'Preparing'] }, pickupAt: { $lte: new Date(now) } }, { status: 'Ready' });
  await FoodOrder.updateMany({ customer, status: 'Placed', pickupAt: { $lte: new Date(now + 10 * MINUTE) } }, { status: 'Preparing' });
};

// "Seven Two" -> "ST", "Puro" -> "PU": the start of the code the counter calls out
const codePrefix = (outlet) => {
  const words = outlet.toUpperCase().split(/\s+/);
  return words.length > 1 ? words.map((w) => w[0]).join('').slice(0, 2) : words[0].slice(0, 2);
};

// GET /api/food/outlets   (everyone) — the stores, in the order shown on the page
export const listOutlets = handle(async (req, res) => {
  res.status(200).json(OUTLETS);
});

// GET /api/food/menu   (everyone) — the menus come from npm run seed-campus
export const listMenu = handle(async (req, res) => {
  const filter = { isAvailable: true };
  if (req.query.outlet) filter.outlet = oneOf(req.query.outlet, 'Store', OUTLETS);
  const items = await MenuItem.find(filter).sort({ category: 1, name: 1 });
  res.status(200).json(items);
});

// POST /api/food/orders   body: { items: [{ menuItem, quantity }], pickupAt, note }
// Prices come from the database, never from the browser. All items must be from one store,
// and the pickup time must be at least 10 minutes and at most 12 hours away.
export const placeOrder = handle(async (req, res) => {
  const lines = req.body?.items;
  if (!Array.isArray(lines) || lines.length === 0) throw new HttpError(400, 'Add at least one item to your order');
  if (lines.length > 20) throw new HttpError(400, 'An order can have at most 20 different items');

  const items = [];
  for (const line of lines) {
    const menuItem = await findOr404(MenuItem, line?.menuItem, 'Menu item');
    if (!menuItem.isAvailable) throw new HttpError(400, `${menuItem.name} is not available right now`);
    const quantity = int(line.quantity, `Quantity of ${menuItem.name}`, 1, 10);
    items.push({ menuItem: menuItem._id, name: menuItem.name, outlet: menuItem.outlet, price: menuItem.price, quantity });
  }
  const outlet = items[0].outlet;
  if (items.some((i) => i.outlet !== outlet)) throw new HttpError(400, 'An order can only be from one store. Place a separate order for each store.');

  const pickupAt = dateTime(req.body.pickupAt, 'Pickup time');
  const wait = pickupAt.getTime() - Date.now();
  if (wait < 10 * MINUTE - MINUTE) throw new HttpError(400, 'Choose a pickup time at least 10 minutes from now, so the store has time to prepare it');
  if (wait > 12 * 60 * MINUTE) throw new HttpError(400, 'Choose a pickup time in the next 12 hours');
  const total = Math.round(items.reduce((sum, i) => sum + i.price * i.quantity, 0) * 100) / 100;

  const order = await FoodOrder.create({
    customer: req.user._id,
    outlet,
    pickupAt,
    pickupCode: `${codePrefix(outlet)}-${Math.floor(100 + Math.random() * 900)}`,
    items,
    total,
    note: optionalText(req.body.note, 'Note', 300),
  });
  res.status(201).json(order);
});

// GET /api/food/orders/mine
export const myOrders = handle(async (req, res) => {
  await moveOrdersAlong(req.user._id);
  const orders = await FoodOrder.find({ customer: req.user._id }).sort({ createdAt: -1 }).limit(50);
  res.status(200).json(orders);
});

// PATCH /api/food/orders/:id/cancel   (the customer, only before the kitchen starts)
export const cancelOrder = handle(async (req, res) => {
  await moveOrdersAlong(req.user._id);
  const order = await FoodOrder.findOneAndUpdate(
    { _id: (await findOr404(FoodOrder, req.params.id, 'Order'))._id, customer: req.user._id, status: 'Placed' },
    { status: 'Cancelled' },
    { new: true },
  );
  if (!order) throw new HttpError(400, 'Only your own orders can be cancelled, and only before preparation starts');
  res.status(200).json(order);
});
