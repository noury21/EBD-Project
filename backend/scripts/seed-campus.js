import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Grade from '../models/Grade.js';
import ScheduleEntry from '../models/campus/Schedule.js';
import { MenuItem, OUTLETS } from '../models/campus/Food.js';
import { ExamSitting, SeatBooking } from '../models/campus/ExamSeat.js';
import { Assessment } from '../models/campus/Assessment.js';
import { CourseOffering } from '../models/campus/CourseOffering.js';
import { Event } from '../models/campus/Event.js';

// Sample data for the campus services, so every page has something to show.
// Each collection is only filled when it is empty, so running it again changes nothing.
// Run npm run seed-users first: some samples belong to the test lecturer.

if (!process.env.MONGODB_URI) {
  console.error('MONGODB_URI is missing from backend/.env');
  process.exit(1);
}

// The 5-BI courses and the GIU periods
const RESEARCH = 'Research Methodology';
const OPERATIONS = 'Operation Management';
const EBD = 'Electronic Business Development';
const AUDITING = 'Auditing Analytics';
const DATABASES = 'Database';
const AI = 'AI in Business';
const FINTECH = 'FinTech';
const COURSES = [RESEARCH, OPERATIONS, EBD, AUDITING, DATABASES, AI, FINTECH];
// Course names as the portal writes them, and the names used in this app
const PORTAL_NAMES = {
  'Research Methodology for Business Informatics': RESEARCH,
  'Operations Management': OPERATIONS,
  Databases: DATABASES,
  'Artificial Intelligence in Business': AI,
  'Financial Technologies': FINTECH,
};
const PERIODS = [['08:30', '10:00'], ['10:15', '11:45'], ['12:00', '13:30'], ['13:45', '15:15'], ['15:45', '17:15'], ['17:45', '19:15'], ['19:45', '21:15']];

const daysFromNow = (n, hour = 9, minute = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(hour, minute, 0, 0);
  return d;
};
const dayString = (n) => {
  const d = daysFromNow(n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Adds each sample that is not there yet, matched on the given fields
const seedEach = async (Model, label, docs, keys) => {
  let added = 0;
  for (const doc of docs) {
    const match = Object.fromEntries(keys.map((k) => [k, doc[k]]));
    if (!(await Model.exists(match))) {
      await Model.create(doc);
      added += 1;
    }
  }
  console.log(added > 0 ? `Added ${added} ${label}` : `Skipped ${label}: all there already`);
};

// Fills a collection only if it is empty
const seed = async (Model, label, makeDocs) => {
  if (await Model.estimatedDocumentCount() > 0) {
    console.log(`Skipped ${label}: already has data`);
    return;
  }
  const docs = makeDocs();
  await Model.insertMany(docs);
  console.log(`Added ${docs.length} ${label}`);
};

try {
  await mongoose.connect(process.env.MONGODB_URI);

  const lecturer = await User.findOne({ role: 'lecturer' }).sort({ createdAt: 1 });
  if (!lecturer) throw new Error('No lecturer account found. Run npm run seed-users first.');

  // Sample data that used the portal's long course names gets the short names
  let renamed = 0;
  for (const Model of [ScheduleEntry, ExamSitting, Assessment]) {
    for (const [from, to] of Object.entries(PORTAL_NAMES)) {
      renamed += (await Model.updateMany({ courseName: from }, { courseName: to })).modifiedCount;
    }
  }
  if (renamed > 0) console.log(`Renamed the course in ${renamed} schedule entries, exams and quizzes`);

  // Groups are the tutorial groups T1 to T10; a lecture is for all of them
  let regrouped = 0;
  for (const [from, to] of Object.entries({ '5-BI L001': 'All', '5-BI T001': 'T1', '5-BI P001': 'T1' })) {
    regrouped += (await ScheduleEntry.updateMany({ group: from }, { group: to })).modifiedCount;
  }
  if (regrouped > 0) console.log(`Moved ${regrouped} schedule entries to the tutorial groups`);

  // The sample timetable and exams from before the real course names are removed, so the
  // ones below can replace them (and the seats of those exams)
  const oldSlots = await ScheduleEntry.deleteMany({ instructor: { $in: ['Dr. Test Lecturer', 'Dr. Second Lecturer', 'Test TA One', 'Test TA Two'] } });
  if (oldSlots.deletedCount > 0) console.log(`Removed ${oldSlots.deletedCount} old sample schedule entries`);
  const oldExams = await ExamSitting.find({ courseName: { $in: ['Web Development', 'Databases', DATABASES] }, hall: { $in: ['Exam Hall 1', 'Exam Hall 2'] } }).select('_id');
  if (oldExams.length > 0) {
    await SeatBooking.deleteMany({ exam: { $in: oldExams.map((e) => e._id) } });
    await ExamSitting.deleteMany({ _id: { $in: oldExams.map((e) => e._id) } });
    console.log(`Removed ${oldExams.length} old sample exams`);
  }

  // The 5-BI timetable of tutorial group T1, as on the GIU portal: [day, period, course, room, group, kind]
  await seedEach(ScheduleEntry, 'schedule entries', [
    ['Saturday', 1, RESEARCH, 'C.308', 'T1', 'Tutorial'],
    ['Saturday', 2, OPERATIONS, 'M1.305', 'All', 'Lecture'],
    ['Saturday', 3, EBD, 'A2.208', 'T1', 'Lab'],
    ['Saturday', 4, OPERATIONS, 'C.312', 'T1', 'Tutorial'],
    ['Sunday', 1, AUDITING, 'S3.334', 'All', 'Lecture'],
    ['Sunday', 3, DATABASES, 'S3.234', 'All', 'Lecture'],
    ['Sunday', 4, AI, 'S3.234', 'All', 'Lecture'],
    ['Sunday', 5, FINTECH, 'C.308', 'T1', 'Tutorial'],
    ['Monday', 1, DATABASES, 'C.410', 'T1', 'Tutorial'],
    ['Monday', 2, RESEARCH, 'M1.205', 'All', 'Lecture'],
    ['Monday', 3, EBD, 'M1.105', 'All', 'Lecture'],
    ['Thursday', 2, DATABASES, 'A2.215', 'T1', 'Lab'],
    ['Thursday', 3, AI, 'A2.215', 'T1', 'Lab'],
    ['Thursday', 4, FINTECH, 'M1.205', 'All', 'Lecture'],
    ['Thursday', 5, AUDITING, 'A2.108', 'T1', 'Lab'],
  ].map(([day, period, courseName, room, group, kind]) => ({
    courseName, group, kind, day, startTime: PERIODS[period - 1][0], endTime: PERIODS[period - 1][1], room, createdBy: lecturer._id,
  })), ['day', 'startTime', 'courseName', 'group']);

  // Menu items from before the food court had its real stores are removed, so the
  // sample menu below can replace them
  const oldItems = await MenuItem.deleteMany({ outlet: { $nin: OUTLETS } });
  if (oldItems.deletedCount > 0) console.log(`Removed ${oldItems.deletedCount} menu items of stores that are not on campus`);

  // The menus: there is no admin, so the food court menus are set here
  await seed(MenuItem, 'menu items', () => [
    ['Schnitzel Sandwich', 'Breaded chicken, lettuce and mustard mayo', 'Sandwiches', 'Essen', 120],
    ['Currywurst & Fries', 'German sausage in curry ketchup', 'Meals', 'Essen', 140],
    ['Pretzel', 'Fresh, with butter', 'Snacks', 'Essen', 35],
    ['Turkey & Cheese Croissant', '', 'Sandwiches', 'Bimbo', 85],
    ['Chocolate Muffin', '', 'Desserts', 'Bimbo', 45],
    ['Cappuccino', '', 'Drinks', 'Bimbo', 60],
    ['Chicken Shawarma Wrap', 'Garlic sauce and pickles', 'Sandwiches', 'Demsh2', 95],
    ['Shawarma Plate', 'With rice, fries and garlic sauce', 'Meals', 'Demsh2', 165],
    ['Falafel Sandwich', 'Tahini and salad', 'Sandwiches', 'Demsh2', 30],
    ['Loaded Fries', 'Cheese sauce, jalapeños and beef bacon', 'Snacks', 'Loaded', 90],
    ['Classic Beef Burger', 'Cheddar, lettuce and house sauce', 'Sandwiches', 'Loaded', 150],
    ['Crispy Chicken Burger', '', 'Sandwiches', 'Loaded', 130],
    ['Espresso', 'Double shot', 'Drinks', 'Puro', 40],
    ['Iced Latte', 'With full-fat or oat milk', 'Drinks', 'Puro', 70],
    ['Spanish Latte', '', 'Drinks', 'Puro', 75],
    ['Club Sandwich', 'Chicken, turkey, egg and cheese', 'Sandwiches', 'Seven Two', 110],
    ['Caesar Salad', '', 'Meals', 'Seven Two', 100],
    ['Fresh Orange Juice', '', 'Drinks', 'Seven Two', 50],
    ['Foul Sandwich', '', 'Sandwiches', 'Gad', 15],
    ['Ta3meya Sandwich', '', 'Sandwiches', 'Gad', 15],
    ['Egg & Pastrami Sandwich', '', 'Sandwiches', 'Gad', 35],
    ['Nutella Waffle', '', 'Desserts', 'Muliri', 80],
    ['Lotus Crepe', '', 'Desserts', 'Muliri', 85],
    ['Iced Mocha', '', 'Drinks', 'Muliri', 75],
  ].map(([name, description, category, outlet, price]) => ({ name, description, category, outlet, price })));

  // The sample quiz used to be for Web Development, which is not a 5-BI course
  const renamedQuiz = await Assessment.updateMany({ courseName: 'Web Development', title: 'HTTP and REST basics' }, { courseName: EBD });
  if (renamedQuiz.modifiedCount > 0) console.log('Moved the sample quiz to Electronic Business Development');

  // Course work no longer takes uploads: students see their course-work grades instead.
  // Remove the assignments and uploaded files left from the old upload feature.
  for (const name of ['assignments', 'submissions']) {
    const removed = (await mongoose.connection.db.collection(name).deleteMany({})).deletedCount;
    if (removed > 0) console.log(`Removed ${removed} old course-work ${name}`);
  }

  // Financial requests were removed with the admin role
  const oldFinance = (await mongoose.connection.db.collection('financialrequests').deleteMany({})).deletedCount;
  if (oldFinance > 0) console.log(`Removed ${oldFinance} old financial requests`);

  // One final per course, every other day starting in two weeks
  await seedEach(ExamSitting, 'exams', COURSES.map((courseName, i) => ({
    courseName,
    examType: 'Final',
    date: dayString(14 + i * 2),
    startTime: i % 2 === 0 ? '09:00' : '12:30',
    hall: i % 2 === 0 ? 'Exam Hall A' : 'Exam Hall B',
    rows: 10,
    seatsPerRow: 12,
    createdBy: lecturer._id,
  })), ['courseName', 'examType']);

  await seed(Assessment, 'assessments', () => [{
    title: 'HTTP and REST basics',
    courseName: EBD,
    createdBy: lecturer._id,
    isOpen: true,
    questions: [
      { text: 'Which HTTP method is usually used to create a resource?', options: ['GET', 'POST', 'DELETE', 'HEAD'], correctIndex: 1 },
      { text: 'Which status code means "Not Found"?', options: ['200', '301', '404', '500'], correctIndex: 2 },
      { text: 'What does JSON stand for?', options: ['Java Source Object Notation', 'JavaScript Object Notation', 'Joined Server Output Network'], correctIndex: 1 },
    ],
  }]);

  await seed(CourseOffering, 'summer and language courses', () => [
    { kind: 'Summer', code: 'CSEN 401', title: 'Computer Programming Lab (summer)', term: 'Summer 2027', schedule: 'Sun, Tue, Thu 10:00-13:00', startDate: dayString(60), fee: 9500, capacity: 40 },
    { kind: 'Summer', code: 'MATH 203', title: 'Mathematics III (summer)', term: 'Summer 2027', schedule: 'Sat, Mon, Wed 09:00-12:00', startDate: dayString(60), fee: 9500, capacity: 60 },
    { kind: 'Language', code: 'GER A1', title: 'German A1', term: 'Spring 2027', schedule: 'Mon & Wed 15:30-17:00', startDate: dayString(21), fee: 3200, capacity: 25 },
    { kind: 'Language', code: 'GER B1', title: 'German B1', term: 'Spring 2027', schedule: 'Sun & Tue 15:30-17:00', startDate: dayString(21), fee: 3600, capacity: 20 },
  ].map((o) => ({ ...o, createdBy: lecturer._id })));

  // Random grades in the 5-BI courses for every student: full results (with the final) for the
  // two previous semesters, and this semester's course work so far (no final yet), so Grades
  // and Course work have something to show. The marks are made up.
  const SEASONS = ['Spring', 'Summer', 'Winter'];
  const semesterName = (rank) => `${SEASONS[rank % 3]} ${Math.floor(rank / 3)}`;
  const now = new Date();
  const month = now.getMonth() + 1;
  // Winter runs September to January, Spring February to June, Summer July and August
  let rank = (month === 1 ? now.getFullYear() - 1 : now.getFullYear()) * 3
    + (month === 1 || month >= 9 ? 2 : month <= 6 ? 0 : 1);
  const thisSemester = semesterName(rank);
  // The two semesters before this one, without summer (an optional semester)
  const previousSemesters = [];
  while (previousSemesters.length < 2) {
    rank -= 1;
    if (rank % 3 !== 1) previousSemesters.push(semesterName(rank));
  }

  // An earlier version of this script used made-up course names for the previous semesters
  const OLD_SAMPLE_COURSES = ['Business Process Management', 'Data Structures and Algorithms', 'Marketing Management',
    'Statistics II', 'Software Engineering', 'Introduction to Information Systems', 'Accounting II', 'Statistics I',
    'Object-Oriented Programming', 'Microeconomics'];
  const oldSamples = await Grade.deleteMany({ courseName: { $in: OLD_SAMPLE_COURSES }, semester: { $in: ['Spring 2026', 'Winter 2025'] } });
  if (oldSamples.deletedCount > 0) console.log(`Removed ${oldSamples.deletedCount} sample grades with made-up course names`);

  // Courses with labs also get a lab test
  const WITH_LAB = [DATABASES, AI, AUDITING];
  // [type, title, out of]
  const FULL = [
    ['Quiz', 'Quiz 1', 10], ['Quiz', 'Quiz 2', 10], ['Quiz', 'Quiz 3', 10],
    ['Assignment', 'Assignment 1', 10], ['Assignment', 'Assignment 2', 10],
    ['Project', 'Project', 20], ['Lab test', 'Lab test', 10],
    ['Midterm', '', 30], ['Final', '', 40],
  ];
  // Mid-semester: the first quizzes, the first assignment, the lab test and the midterm
  const SO_FAR = FULL.filter(([type, title]) => ['Quiz 1', 'Quiz 2', 'Assignment 1', 'Lab test'].includes(title) || type === 'Midterm');

  const students = await User.find({ role: 'student' }).select('_id');
  const sampleGrades = [];
  for (const student of students) {
    // Each student is a little stronger or weaker overall: 55% to 95%
    const level = 0.55 + Math.random() * 0.4;
    for (const [semester, parts] of [[thisSemester, SO_FAR], ...previousSemesters.map((sem) => [sem, FULL])]) {
      for (const courseName of COURSES) {
        for (const [type, title, maxGrade] of parts) {
          if (type === 'Lab test' && !WITH_LAB.includes(courseName)) continue;
          const share = Math.min(1, Math.max(0.3, level + (Math.random() - 0.5) * 0.3));
          sampleGrades.push({
            student: student._id, lecturer: lecturer._id, courseName, semester, type, title, maxGrade,
            gradeValue: Math.round(share * maxGrade),
          });
        }
      }
    }
  }
  // Add only the grades that are not there yet (one query, then one insert)
  const gradeKey = (g) => `${g.student}|${g.courseName}|${g.semester}|${g.type}|${g.title}`;
  const have = new Set((await Grade.find({ semester: { $in: [thisSemester, ...previousSemesters] } })
    .select('student courseName semester type title')).map(gradeKey));
  const missing = sampleGrades.filter((g) => !have.has(gradeKey(g)));
  if (missing.length > 0) await Grade.insertMany(missing);
  console.log(missing.length > 0
    ? `Added ${missing.length} random grades (${[thisSemester, ...previousSemesters].join(', ')}) for ${students.length} students`
    : 'Skipped sample grades: all there already');

  await seed(Event, 'events', () => [
    { title: 'German Culture Day', description: 'Food, music and talks about studying in Germany.', location: 'Main Plaza', startsAt: daysFromNow(6, 12, 0), capacity: 300 },
    { title: 'Career Fair 2027', description: 'Meet companies hiring interns and graduates.', location: 'Sports Hall', startsAt: daysFromNow(12, 10, 0), capacity: 800 },
    { title: 'Hackathon kick-off', description: '24-hour team coding challenge. Teams of up to 4.', location: 'Building C, Lab B2', startsAt: daysFromNow(20, 9, 0), capacity: 60 },
  ].map((e) => ({ ...e, createdBy: lecturer._id })));
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
