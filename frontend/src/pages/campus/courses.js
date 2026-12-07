// The 5-BI courses, offered as suggestions when staff type a course name
export const COURSES = [
  'Database',
  'FinTech',
  'Electronic Business Development',
  'Auditing Analytics',
  'Operation Management',
  'Research Methodology',
  'AI in Business',
];

// The GIU teaching periods
export const PERIODS = [
  { name: 'First', start: '08:30', end: '10:00' },
  { name: 'Second', start: '10:15', end: '11:45' },
  { name: 'Third', start: '12:00', end: '13:30' },
  { name: 'Fourth', start: '13:45', end: '15:15' },
  { name: 'Fifth', start: '15:45', end: '17:15' },
  { name: 'Sixth', start: '17:45', end: '19:15' },
  { name: 'Seventh', start: '19:45', end: '21:15' },
];

// The period a class starting at "HH:MM" falls in (the last one that starts at or before it)
export function periodOf(startTime) {
  let index = 0;
  PERIODS.forEach((p, i) => { if (p.start <= startTime) index = i; });
  return index;
}

// Students are split into tutorial groups T1 to T10; lectures are for all of them
export const TUTORIAL_GROUPS = Array.from({ length: 10 }, (_, i) => `T${i + 1}`);

// What a grade can be for (the server accepts the same list)
export const GRADE_TYPES = ['Quiz', 'Assignment', 'Project', 'Lab test', 'Midterm', 'Final'];
// Course work: every type except the final exam
export const COURSEWORK_TYPES = GRADE_TYPES.filter((t) => t !== 'Final');

// GIU semesters: Winter runs September to January, Spring February to June, Summer July and August
const SEASONS = ['Spring', 'Summer', 'Winter'];

export function semesterOf(date = new Date()) {
  const month = date.getMonth() + 1;
  const year = date.getFullYear();
  if (month === 1) return `Winter ${year - 1}`;
  if (month <= 6) return `Spring ${year}`;
  if (month <= 8) return `Summer ${year}`;
  return `Winter ${year}`;
}

// A number that sorts semesters in time order; names in another format sort first
export function semesterRank(name) {
  const match = /^(Spring|Summer|Winter) (\d{4})$/.exec(name);
  return match ? Number(match[2]) * 3 + SEASONS.indexOf(match[1]) : -1;
}

// The current semester and the ones before it, newest first
export function recentSemesters(count = 6) {
  const rank = semesterRank(semesterOf());
  return Array.from({ length: count }, (_, i) => {
    const r = rank - i;
    return `${SEASONS[r % 3]} ${Math.floor(r / 3)}`;
  });
}

// The portal code of each course
export const COURSE_CODES = {
  'Research Methodology': 'BINF 501',
  'Auditing Analytics': 'BINF 502',
  'Electronic Business Development': 'BINF 503',
  FinTech: 'BUAD 519',
  'Operation Management': 'BUAD 520',
  'AI in Business': 'INCS 514',
  Database: 'INCS 515',
};

// "Winter 2026 - BINF 502 - Auditing Analytics", as the portal lists courses
export function courseLabel(name, semester = semesterOf()) {
  return [semester, COURSE_CODES[name], name].filter(Boolean).join(' - ');
}

// "W26 - BINF 502 - Auditing Analytics - T1 @2026.09.17", as the portal describes a session
export function sessionLabel(session) {
  const date = new Date(session.createdAt);
  const [season, year] = semesterOf(date).split(' ');
  const short = { Winter: 'W', Spring: 'S', Summer: 'SU' }[season] + year.slice(2);
  const day = `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;
  return `${[short, COURSE_CODES[session.courseName], session.courseName].filter(Boolean).join(' - ')} - ${session.group} @${day}`;
}

// The courses in code order (BINF 501 first), as the portal lists them
export const COURSES_BY_CODE = [...COURSES].sort((a, b) => COURSE_CODES[a].localeCompare(COURSE_CODES[b]));
