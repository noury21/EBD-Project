import { makeRequestHandlers } from './requestWorkflow.js';
import { text, optionalText, amount, oneOf, day, HttpError, findOr404 } from './helpers.js';
import GroupChangeRequest from '../../models/campus/GroupChangeRequest.js';
import { TUTORIAL_GROUPS } from '../../models/campus/Schedule.js';
import FinancialRequest, { FINANCIAL_KINDS } from '../../models/campus/FinancialRequest.js';
import ThesisInternshipRequest from '../../models/campus/ThesisInternshipRequest.js';
import RemarkRequest from '../../models/campus/RemarkRequest.js';
import Grade from '../../models/Grade.js';

// Group change: a student asks; administration decides
export const groupChange = makeRequestHandlers({
  Model: GroupChangeRequest,
  label: 'Group change request',
  buildFields: async (req) => {
    const b = req.body ?? {};
    const fields = {
      courseName: text(b.courseName, 'Course', 100),
      currentGroup: oneOf(b.currentGroup, 'Current group', TUTORIAL_GROUPS),
      requestedGroup: oneOf(b.requestedGroup, 'Requested group', TUTORIAL_GROUPS),
      reason: text(b.reason, 'Reason', 1000),
    };
    if (fields.currentGroup.toLowerCase() === fields.requestedGroup.toLowerCase()) {
      throw new HttpError(400, 'The requested group must be different from your current group');
    }
    const open = await GroupChangeRequest.exists({ student: req.user._id, courseName: fields.courseName, status: 'Pending' });
    if (open) throw new HttpError(409, 'You already have a pending group change for this course');
    return fields;
  },
});

// Financial request: a student asks; administration (finance) decides
export const financial = makeRequestHandlers({
  Model: FinancialRequest,
  label: 'Financial request',
  buildFields: async (req) => {
    const b = req.body ?? {};
    return {
      kind: oneOf(b.kind, 'Type', FINANCIAL_KINDS),
      amount: amount(b.amount, 'Amount (EGP)', 1_000_000),
      reason: text(b.reason, 'Reason', 1500),
    };
  },
});

// Thesis or internship: a student proposes; any lecturer can review
export const thesisInternship = makeRequestHandlers({
  Model: ThesisInternshipRequest,
  label: 'Thesis or internship request',
  buildFields: async (req) => {
    const b = req.body ?? {};
    const kind = oneOf(b.kind, 'Type', ['Thesis', 'Internship']);
    const fields = {
      kind,
      title: text(b.title, kind === 'Thesis' ? 'Thesis topic' : 'Internship role', 200),
      organisation: kind === 'Internship' ? text(b.organisation, 'Company', 120) : optionalText(b.organisation, 'Department', 120),
      supervisor: text(b.supervisor, 'Supervisor', 100),
      startDate: day(b.startDate, 'Start date'),
      endDate: day(b.endDate, 'End date'),
      details: text(b.details, 'Details', 3000),
    };
    if (fields.endDate < fields.startDate) throw new HttpError(400, 'The end date must be after the start date');
    return fields;
  },
});

// Remarking: a student asks about one of their own grades; only the lecturer who gave it reviews
export const remark = makeRequestHandlers({
  Model: RemarkRequest,
  label: 'Remark request',
  reviewScope: (req) => ({ lecturer: req.user._id }),
  buildFields: async (req) => {
    const b = req.body ?? {};
    const grade = await findOr404(Grade, b.grade, 'Grade');
    if (String(grade.student) !== String(req.user._id)) throw new HttpError(403, 'You can only ask to remark your own grades');
    const open = await RemarkRequest.exists({ student: req.user._id, grade: grade._id, status: 'Pending' });
    if (open) throw new HttpError(409, 'You already have a pending remark request for this grade');
    return {
      grade: grade._id,
      lecturer: grade.lecturer,
      courseName: grade.courseName,
      semester: grade.semester,
      gradeShown: `${grade.gradeValue} / ${grade.maxGrade}`,
      reason: text(b.reason, 'Reason', 1000),
    };
  },
});
