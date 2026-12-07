import AcademicRequest from '../models/AcademicRequest.js';

const requestTypes = ['Excuse', 'Make-up Registration'];

export function validateRequest(req, res, next) {
  const body = req.body ?? {};
  const examDetails = typeof body.examDetails === 'string' ? body.examDetails.trim() : '';
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  const link = typeof body.supportingDocumentLink === 'string' ? body.supportingDocumentLink.trim() : '';

  if (!/^(Midterm|Final): \S/.test(examDetails) || examDetails.length > 200) {
    return res.status(400).json({ message: 'Choose an exam type and enter the course and exam date.' });
  }
  if (!reason || reason.length > 2000) {
    return res.status(400).json({ message: 'Enter a reason of up to 2,000 characters.' });
  }

  // URL parsing can silently repair missing hosts or backslashes in pasted links.
  const hasWebAddress = /^https?:\/\/[^\s/\\?#]/i.test(link) && !/[\s\\]/.test(link);
  const url = hasWebAddress && URL.canParse(link) ? new URL(link) : null;
  if (!url || url.username || url.password || url.href.length > 2048) {
    return res.status(400).json({ message: 'Enter a valid HTTP or HTTPS supporting-document link.' });
  }
  if (!requestTypes.includes(body.requestType)) {
    return res.status(400).json({ message: 'Invalid request type.' });
  }

  // Only accept editable fields; the server controls the student and status.
  req.requestFields = {
    examDetails,
    reason,
    supportingDocumentLink: url.href,
    requestType: body.requestType,
  };
  next();
}

export async function listRequests(req, res) {
  // A student can only see their own requests, including withdrawn requests.
  const requests = await AcademicRequest.find({ student: req.user._id })
    .sort({ createdAt: -1 })
    .lean();
  res.json(requests);
}

export async function createRequest(req, res) {
  const request = await AcademicRequest.create({
    ...req.requestFields,
    student: req.user._id,
  });
  res.status(201).json(request);
}

async function updatePendingRequest(req, res, changes) {
  const owned = { _id: req.params.id, student: req.user._id };
  // Check ownership and Pending status in the write so a changed status cannot
  // be overwritten between a separate permission check and the update.
  const request = await AcademicRequest.findOneAndUpdate(
    { ...owned, status: 'Pending' },
    { $set: changes },
    { returnDocument: 'after', runValidators: true },
  );

  if (request) return res.json(request);
  // Do not reveal whether another student's request exists.
  if (await AcademicRequest.exists(owned)) {
    return res.status(409).json({ message: 'Only pending requests can be changed.' });
  }
  return res.status(404).json({ message: 'Exam request not found.' });
}

export function editRequest(req, res) {
  return updatePendingRequest(req, res, req.requestFields);
}

export function withdrawRequest(req, res) {
  // Keep the request in the student's history instead of deleting it.
  return updatePendingRequest(req, res, { status: 'Withdrawn' });
}
