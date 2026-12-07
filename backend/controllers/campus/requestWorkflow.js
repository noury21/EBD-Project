import mongoose from 'mongoose';
import { handle, HttpError, findOr404, optionalText, oneOf } from './helpers.js';

// Builds the four handlers shared by every "student asks, staff decides" request:
// list, create, cancel (student, while pending) and review (staff: approve or reject).
//   Model        the mongoose model
//   label        e.g. 'Financial request', used in messages
//   buildFields  async (req) => the fields to save; throws HttpError(400) when invalid
//   reviewScope  (req) => the filter of requests this reviewer may see and decide
export const makeRequestHandlers = ({ Model, label, buildFields, reviewScope = () => ({}) }) => {
  const populate = [
    { path: 'student', select: 'name email' },
    { path: 'reviewedBy', select: 'name' },
  ];

  return {
    // Students see their own requests; reviewers see the ones in their scope
    list: handle(async (req, res) => {
      const filter = req.user.role === 'student' ? { student: req.user._id } : reviewScope(req);
      const requests = await Model.find(filter).sort({ createdAt: -1 }).populate(populate);
      res.status(200).json(requests);
    }),

    create: handle(async (req, res) => {
      const fields = await buildFields(req);
      const request = await Model.create({ ...fields, student: req.user._id });
      res.status(201).json(await request.populate(populate));
    }),

    cancel: handle(async (req, res) => {
      const request = await findOr404(Model, req.params.id, label);
      if (String(request.student) !== String(req.user._id)) throw new HttpError(403, `This is not your ${label.toLowerCase()}`);
      if (request.status !== 'Pending') throw new HttpError(400, 'Only a pending request can be cancelled');
      request.status = 'Cancelled';
      await request.save();
      res.status(200).json(await request.populate(populate));
    }),

    // body: { status: 'Approved' | 'Rejected', note }
    review: handle(async (req, res) => {
      const status = oneOf(req.body?.status, 'Decision', ['Approved', 'Rejected']);
      const reviewNote = optionalText(req.body?.note, 'Note', 1000);
      if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, `${label} not found`);
      const request = await Model.findOneAndUpdate(
        { ...reviewScope(req), _id: req.params.id, status: 'Pending' },
        { status, reviewNote, reviewedBy: req.user._id, reviewedAt: new Date() },
        { new: true },
      ).populate(populate);
      if (!request) throw new HttpError(404, `${label} not found, or it is no longer pending`);
      res.status(200).json(request);
    }),
  };
};
