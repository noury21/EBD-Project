import mongoose from 'mongoose';

// The food court stores on campus. Each order is from one store and picked up at its counter.
export const OUTLETS = ['Essen', 'Bimbo', 'Demsh2', 'Loaded', 'Puro', 'Seven Two', 'Gad', 'Muliri'];
export const MENU_CATEGORIES = ['Meals', 'Sandwiches', 'Snacks', 'Drinks', 'Desserts'];
export const ORDER_STATUSES = ['Placed', 'Preparing', 'Ready', 'Collected', 'Cancelled'];

// One item on a store's menu
const menuItemSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  description: { type: String, trim: true, maxlength: 300, default: '' },
  category: { type: String, enum: MENU_CATEGORIES, required: true },
  outlet: { type: String, enum: OUTLETS, required: true },
  price: { type: Number, required: true, min: 0 },
  isAvailable: { type: Boolean, default: true },
}, { timestamps: true });

// An order from one store, ordered ahead and picked up at the counter.
// The names and prices are copied, so later menu changes do not change old orders.
const foodOrderSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  outlet: { type: String, trim: true },
  pickupAt: { type: Date },
  pickupCode: { type: String }, // shown at the counter, e.g. "PU-417"
  items: [{
    _id: false,
    menuItem: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', required: true },
    name: { type: String, required: true },
    outlet: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1, max: 10 },
  }],
  total: { type: Number, required: true, min: 0 },
  note: { type: String, trim: true, maxlength: 300, default: '' },
  status: { type: String, enum: ORDER_STATUSES, default: 'Placed' },
}, { timestamps: true });

export const MenuItem = mongoose.model('MenuItem', menuItemSchema);
export const FoodOrder = mongoose.model('FoodOrder', foodOrderSchema);
