import mongoose from 'mongoose';

const listingSchema = new mongoose.Schema({
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  itemDetails: { type: String, required: true, trim: true, maxlength: 1000 },
  price: { type: Number, required: true, min: 0 },
  condition: { type: String, required: true, trim: true },
  contactInformation: { type: String, required: true, trim: true },
  availabilityStatus: { type: String, enum: ['Available', 'Sold'], default: 'Available' }
}, { timestamps: true });

const Listing = mongoose.model('Listing', listingSchema);

export default Listing;

// Replace the seller id with their name and email
const SELLER = { path: 'seller', select: 'name email' };

// The functions below are the only code that touches the listings collection.

// Every listing that is still for sale, newest first
export const getAvailableListings = () => {
  return Listing.find({ availabilityStatus: 'Available' }).sort({ createdAt: -1 }).populate(SELLER);
};

// All of one student's listings (available and sold), newest first
export const getListingsBySeller = (sellerId) => {
  return Listing.find({ seller: sellerId }).sort({ createdAt: -1 }).populate(SELLER);
};

export const getListingById = (id) => {
  // "abc" can never be an _id: not found
  if (!mongoose.isValidObjectId(id)) return null;
  return Listing.findById(id);
};

export const addListing = async (data) => {
  const listing = await Listing.create(data);
  return listing.populate(SELLER);
};

export const updateListing = (id, data) => {
  // new: true sends back the listing after the update
  return Listing.findByIdAndUpdate(id, data, { new: true, runValidators: true }).populate(SELLER);
};

export const removeListing = (id) => {
  return Listing.findByIdAndDelete(id);
};