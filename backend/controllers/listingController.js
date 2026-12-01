import {
    getAvailableListings,
    getListingsBySeller,
    getListingById,
    addListing,
    updateListing,
    removeListing,
  } from '../models/Listing.js';
  
  // The fields a student is allowed to set (never seller or availabilityStatus)
  const EDITABLE_FIELDS = ['itemDetails', 'price', 'condition', 'contactInformation'];
  
  // A price must be a number that is 0 or more
  const isValidPrice = (price) => {
    return typeof price === 'number' && !isNaN(price) && price >= 0;
  };
  
  // A text field must be a string that is not empty
  const isFilled = (value) => {
    return typeof value === 'string' && value.trim() !== '';
  };
  
  // Checks the body. Returns an error message, or null if everything is fine.
  // When "partial" is true (editing), fields that are not sent are skipped.
  const validateListing = (body, partial = false) => {
    for (const field of ['itemDetails', 'condition', 'contactInformation']) {
      if (body[field] === undefined && partial) continue;
      if (!isFilled(body[field])) {
        return 'Item details, price, condition and contact information are required';
      }
    }
    if (body.price === undefined && partial) return null;
    if (!isValidPrice(body.price)) {
      return 'Price must be a number that is 0 or more';
    }
    return null;
  };
  
  // Keeps only the fields a student is allowed to set, with spaces trimmed
  const pickEditable = (body) => {
    const data = {};
    EDITABLE_FIELDS.forEach((field) => {
      if (body[field] !== undefined) {
        data[field] = typeof body[field] === 'string' ? body[field].trim() : body[field];
      }
    });
    return data;
  };
  
  // Finds a listing and checks it belongs to the logged-in student.
  // Sends the error response itself and returns null if something is wrong.
  const findOwnListing = async (req, res, action) => {
    const listing = await getListingById(req.params.id);
    if (!listing) {
      res.status(404).json({ message: 'Listing not found' });
      return null;
    }
    if (String(listing.seller) !== String(req.user._id)) {
      res.status(403).json({ message: `This is not your listing to ${action}` });
      return null;
    }
    return listing;
  };
  
  // GET /api/listings   (students)
  // Every listing that is still available, from all students
  export const handleGetAvailable = async (req, res) => {
    try {
      const listings = await getAvailableListings();
      res.status(200).json(listings);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };
  
  // GET /api/listings/mine   (students)
  // The logged-in student's own listings, available and sold
  export const handleGetMine = async (req, res) => {
    try {
      const listings = await getListingsBySeller(req.user._id);
      res.status(200).json(listings);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };
  
  // POST /api/listings   (students)
  // body: { itemDetails, price, condition, contactInformation }
  export const handleCreate = async (req, res) => {
    try {
      const error = validateListing(req.body);
      if (error) {
        return res.status(400).json({ message: error });
      }
  
      // The seller is the logged-in user, never taken from the body
      const listing = await addListing({
        ...pickEditable(req.body),
        seller: req.user._id,
      });
  
      res.status(201).json(listing);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };
  
  // PUT /api/listings/:id   (students, their own listings)
  // body: any of { itemDetails, price, condition, contactInformation }
  export const handleUpdate = async (req, res) => {
    try {
      const listing = await findOwnListing(req, res, 'edit');
      if (!listing) return;
  
      if (listing.availabilityStatus === 'Sold') {
        return res.status(400).json({ message: 'A sold listing cannot be edited' });
      }
  
      const error = validateListing(req.body, true);
      if (error) {
        return res.status(400).json({ message: error });
      }
  
      const updated = await updateListing(req.params.id, pickEditable(req.body));
      res.status(200).json(updated);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };
  
  // PATCH /api/listings/:id/sold   (students, their own listings)
  export const handleMarkSold = async (req, res) => {
    try {
      const listing = await findOwnListing(req, res, 'mark as sold');
      if (!listing) return;
  
      if (listing.availabilityStatus === 'Sold') {
        return res.status(400).json({ message: 'This listing is already marked as sold' });
      }
  
      const updated = await updateListing(req.params.id, { availabilityStatus: 'Sold' });
      res.status(200).json(updated);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };
  
  // DELETE /api/listings/:id   (students, their own listings)
  export const handleDelete = async (req, res) => {
    try {
      const listing = await findOwnListing(req, res, 'delete');
      if (!listing) return;
  
      await removeListing(req.params.id);
      res.status(204).send();
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };