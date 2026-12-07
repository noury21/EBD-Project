import express from 'express';
import { protect, allowRoles } from '../../middleware/auth.js';
import * as schedule from '../../controllers/campus/scheduleController.js';
import * as food from '../../controllers/campus/foodController.js';
import * as seats from '../../controllers/campus/examSeatController.js';
import * as assess from '../../controllers/campus/assessmentController.js';
import * as evals from '../../controllers/campus/evaluationController.js';
import * as offer from '../../controllers/campus/offeringController.js';
import * as events from '../../controllers/campus/eventController.js';
import * as carpool from '../../controllers/campus/carpoolController.js';
import { groupChange, financial, thesisInternship, remark } from '../../controllers/campus/requestsController.js';

// Campus services from the full product (beyond the five course use cases).
// Every route needs a logged-in user; allowRoles limits who can do what.
const STAFF = ['lecturer', 'ta', 'admin'];
const EVERYONE = ['student', 'ta', 'lecturer', 'admin'];

const router = (build) => {
  const r = express.Router();
  r.use(protect);
  build(r);
  return r;
};

// A "student asks, staff decides" request: list, create, cancel, review
const requestRouter = (handlers, reviewerRoles) => router((r) => {
  r.get('/', allowRoles('student', ...reviewerRoles), handlers.list);
  r.post('/', allowRoles('student'), handlers.create);
  r.patch('/:id/cancel', allowRoles('student'), handlers.cancel);
  r.patch('/:id/review', allowRoles(...reviewerRoles), handlers.review);
});

export const campusRoutes = {
  // Course schedules, group schedules and group-change requests
  '/api/schedules': router((r) => {
    r.get('/', schedule.listSchedule);
    r.post('/', allowRoles(...STAFF), schedule.addScheduleEntry);
    r.delete('/:id', allowRoles(...STAFF), schedule.removeScheduleEntry);
  }),
  '/api/group-changes': requestRouter(groupChange, ['admin']),

  // Food court: order ahead from a store and pick up at its counter
  '/api/food': router((r) => {
    r.get('/outlets', food.listOutlets);
    r.get('/menu', food.listMenu);
    r.post('/menu', allowRoles('admin'), food.addMenuItem);
    r.patch('/menu/:id', allowRoles('admin'), food.updateMenuItem);
    r.post('/orders', allowRoles('student', 'ta', 'lecturer'), food.placeOrder);
    r.get('/orders/mine', allowRoles('student', 'ta', 'lecturer'), food.myOrders);
    r.patch('/orders/:id/cancel', allowRoles('student', 'ta', 'lecturer'), food.cancelOrder);
    r.get('/orders', allowRoles('admin'), food.allOrders);
    r.patch('/orders/:id/status', allowRoles('admin'), food.setOrderStatus);
  }),

  // Academic services
  '/api/exam-seats': router((r) => {
    r.get('/', allowRoles('student', 'lecturer'), seats.listExams);
    r.post('/', allowRoles('lecturer'), seats.createExam);
    r.delete('/:id', allowRoles('lecturer'), seats.deleteExam);
    r.get('/:id/seats', allowRoles('student', 'lecturer'), seats.seatMap);
  }),
  '/api/assessments': router((r) => {
    r.get('/', allowRoles('student', 'lecturer'), assess.listAssessments);
    r.post('/', allowRoles('lecturer'), assess.createAssessment);
    r.get('/:id', allowRoles('student', 'lecturer'), assess.getAssessment);
    r.patch('/:id', allowRoles('lecturer'), assess.setOpen);
    r.delete('/:id', allowRoles('lecturer'), assess.deleteAssessment);
    r.post('/:id/attempts', allowRoles('student'), assess.submitAttempt);
    r.get('/:id/attempts', allowRoles('lecturer'), assess.listAttempts);
  }),
  '/api/remark-requests': requestRouter(remark, ['lecturer']),
  '/api/evaluations': router((r) => {
    r.get('/mine', allowRoles('student'), evals.myEvaluations);
    r.post('/', allowRoles('student'), evals.submitEvaluation);
    r.get('/summary', allowRoles(...STAFF), evals.evaluationSummary);
  }),
  '/api/financial-requests': requestRouter(financial, ['admin']),
  '/api/course-offerings': router((r) => {
    r.get('/', offer.listOfferings);
    r.post('/', allowRoles('admin'), offer.createOffering);
    r.delete('/:id', allowRoles('admin'), offer.deleteOffering);
    r.post('/:id/register', allowRoles('student'), offer.register);
    r.patch('/:id/drop', allowRoles('student'), offer.drop);
    r.get('/:id/registrations', allowRoles('admin'), offer.listRegistrations);
  }),
  '/api/thesis-internship': requestRouter(thesisInternship, ['lecturer']),

  // Campus life
  '/api/events': router((r) => {
    r.get('/', events.listEvents);
    r.post('/', allowRoles(...STAFF), events.createEvent);
    r.delete('/:id', allowRoles(...STAFF), events.deleteEvent);
    r.post('/:id/register', allowRoles(...EVERYONE), events.registerForEvent);
    r.delete('/:id/register', allowRoles(...EVERYONE), events.unregisterFromEvent);
    r.get('/:id/registrations', allowRoles(...STAFF), events.listEventRegistrations);
  }),
  '/api/carpool': router((r) => {
    r.use(allowRoles('student', 'ta', 'lecturer'));
    r.get('/', carpool.listRides);
    r.post('/', carpool.offerRide);
    r.patch('/:id/cancel', carpool.cancelRide);
    r.post('/:id/join', carpool.joinRide);
    r.delete('/:id/join', carpool.leaveRide);
  }),
};
