// Every campus service from the full product: where it lives, who can use it, and how it is described.
// The Services page, the home page and the routes in App.jsx all read this list.
export const CAMPUS_SERVICES = [
  { path: '/schedules', icon: '🗓️', title: 'Schedules', text: 'Course and group timetables.', group: 'Academic', roles: ['student', 'ta', 'lecturer', 'admin'] },
  { path: '/group-changes', icon: '🔀', title: 'Group changes', text: 'Ask to switch tutorial group.', group: 'Academic', roles: ['student', 'admin'] },
  { path: '/exam-seats', icon: '💺', title: 'Exam seats', text: 'See your assigned seat in the exam hall.', group: 'Academic', roles: ['student', 'lecturer'] },
  { path: '/assessments', icon: '✏️', title: 'Online assessments', text: 'Multiple-choice quizzes, marked instantly.', group: 'Academic', roles: ['student', 'lecturer'] },
  { path: '/coursework', icon: '📝', title: 'Course work', text: 'Quiz, assignment, project, lab test and midterm grades in each course.', group: 'Academic', roles: ['student', 'lecturer'] },
  { path: '/remarking', icon: '🔍', title: 'Remarking', text: 'Ask for a grade to be checked again.', group: 'Academic', roles: ['student', 'lecturer'] },
  { path: '/evaluations', icon: '⭐', title: 'Course evaluations', text: 'Rate your courses anonymously.', group: 'Academic', roles: ['student', 'ta', 'lecturer', 'admin'] },
  { path: '/course-registration', icon: '☀️', title: 'Summer & language courses', text: 'Register for summer or German courses.', group: 'Academic', roles: ['student', 'admin'] },
  { path: '/thesis-internship', icon: '🎓', title: 'Thesis & internships', text: 'Propose a thesis or register an internship.', group: 'Academic', roles: ['student', 'lecturer'] },
  { path: '/financial', icon: '💳', title: 'Financial requests', text: 'Installments, refunds and scholarships.', group: 'Academic', roles: ['student', 'admin'] },
  { path: '/food', icon: '🍔', title: 'Food court', text: 'Order ahead from Essen, Puro, Gad and more, then just pick it up.', group: 'Food court', roles: ['student', 'ta', 'lecturer', 'admin'] },
  { path: '/events', icon: '🎉', title: 'Events', text: 'Register for talks, fairs and more.', group: 'Campus life', roles: ['student', 'ta', 'lecturer', 'admin'] },
  { path: '/carpool', icon: '🚗', title: 'Carpooling', text: 'Share a ride to campus.', group: 'Campus life', roles: ['student', 'ta', 'lecturer', 'admin'] },
];

export const servicesFor = (role) => CAMPUS_SERVICES.filter((s) => s.roles.includes(role));
