import { MenuItem, FoodOrder, OUTLETS, MENU_CATEGORIES, ORDER_STATUSES } from '../../models/campus/Food.js';
import { handle, text, optionalText, amount, oneOf, int, dateTime, findOr404, HttpError } from './helpers.js';

const MINUTE = 60 * 1000;

// "Seven Two" -> "ST", "Puro" -> "PU": the start of the code the counter calls out
const codePrefix = (outlet) => {
  const words = outlet.toUpperCase().split(/\s+/);
  return words.length > 1 ? words.map((w) => w[0]).join('').slice(0, 2) : words[0].slice(0, 2);
};

// GET /api/food/outlets   (everyone) — the stores, in the order shown on the page
export const listOutlets = handle(async (req, res) => {
  res.status(200).json(OUTLETS);
});

// GET /api/food/menu   (everyone) — admins also see items that are switched off
export const listMenu = handle(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { isAvailable: true };
  if (req.query.outlet) filter.outlet = oneOf(req.query.outlet, 'Store', OUTLETS);
  const items = await MenuItem.find(filter).sort({ category: 1, name: 1 });
  res.status(200).json(items);
});

// POST /api/food/menu   (admin)
export const addMenuItem = handle(async (req, res) => {
  const b = req.body ?? {};
  const item = await MenuItem.create({
    name: text(b.name, 'Name', 80),
    description: optionalText(b.description, 'Description', 300),
    category: oneOf(b.category, 'Category', MENU_CATEGORIES),
    outlet: oneOf(b.outlet, 'Store', OUTLETS),
    price: amount(b.price, 'Price', 10000),
  });
  res.status(201).json(item);
});

// PATCH /api/food/menu/:id   (admin) body: { price?, isAvailable? }
export const updateMenuItem = handle(async (req, res) => {
  const item = await findOr404(MenuItem, req.params.id, 'Menu item');
  const b = req.body ?? {};
  if (b.price !== undefined) item.price = amount(b.price, 'Price', 10000);
  if (b.isAvailable !== undefined) item.isAvailable = Boolean(b.isAvailable);
  await item.save();
  res.status(200).json(item);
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
  const orders = await FoodOrder.find({ customer: req.user._id }).sort({ createdAt: -1 }).limit(50);
  res.status(200).json(orders);
});

// PATCH /api/food/orders/:id/cancel   (the customer, only before the kitchen starts)
export const cancelOrder = handle(async (req, res) => {
  const order = await FoodOrder.findOneAndUpdate(
    { _id: (await findOr404(FoodOrder, req.params.id, 'Order'))._id, customer: req.user._id, status: 'Placed' },
    { status: 'Cancelled' },
    { new: true },
  );
  if (!order) throw new HttpError(400, 'Only your own orders can be cancelled, and only before preparation starts');
  res.status(200).json(order);
});

// GET /api/food/orders?outlet=Puro   (admin) — the open orders, soonest pickup first
export const allOrders = handle(async (req, res) => {
  const filter = { status: { $in: ['Placed', 'Preparing', 'Ready'] } };
  if (req.query.outlet) filter.outlet = oneOf(req.query.outlet, 'Store', OUTLETS);
  const orders = await FoodOrder.find(filter)
    .sort({ pickupAt: 1, createdAt: 1 })
    .populate('customer', 'name email');
  res.status(200).json(orders);
});

// The only moves the food court can make
const NEXT_STATUS = { Placed: ['Preparing', 'Cancelled'], Preparing: ['Ready'], Ready: ['Collected'] };

// PATCH /api/food/orders/:id/status   (admin) body: { status }
export const setOrderStatus = handle(async (req, res) => {
  const status = oneOf(req.body?.status, 'Status', ORDER_STATUSES);
  const order = await findOr404(FoodOrder, req.params.id, 'Order');
  if (!NEXT_STATUS[order.status]?.includes(status)) {
    throw new HttpError(400, `An order that is ${order.status} cannot become ${status}`);
  }
  order.status = status;
  await order.save();
  res.status(200).json(await order.populate('customer', 'name email'));
});
