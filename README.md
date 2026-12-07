# GIU App

**Course:** Electronic Business Development (BINF 503) · Winter 2026
**Instructor:** Dr. Nourhan Hamdi
**Teaching Assistants:** Mr. Nour Gaser, Mr. Omar Alaa, Ms. Mariam Khalid, Mr. Younes Zied, Mr. Mahmoud Hani

## 1. Team

| Name | Student ID | Tutorial group | GitHub username |
|---|---|---|---|
| Hassan Wael | 16002058 | T3 | hassanalamir |
| Fady Rober | 16001778 | T3 | fadyrober42-a11y |
| Ali Osama | 16003128 | T3 | ali007soliman-pixel |
| Youssef Essam | 16001942 | T3 | hamo888 |
| Nour Medhat | 16001233 | T1 | noury21 |

## 2. The idea

GIU App is a university services web application for students and staff (TAs and lecturers) at the German International University. It brings selected academic and campus services into one platform. Students can view their grades and attendance, submit examination requests, and use a marketplace to list and discover second-hand stationery. TAs can manage attendance for their assigned courses, while lecturers can enter quiz, assignment, project, lab test, midterm and final grades for theirs. The aim is to reduce reliance on scattered systems, paper forms, and informal messaging groups by providing role-based access to relevant university services.

## 3. Features

### 3.1 The full product

- Secure login for students and staff. There is no public registration: the university creates every account (students, teaching assistants and lecturers) and gives each user their email and password.
- Role-based dashboards and permissions for students, teaching assistants, and lecturers.
- Students can view their current and previous grades and academic transcript.
- Lecturers can enter, edit, and delete quiz, assignment, project, lab test, midterm, and final grades for students in their assigned courses.
- Students can view attendance records and absence warnings.
- Teaching assistants can open and close attendance sessions for their assigned courses and record each student as attended or absent.
- Students can submit examination excuses and make-up examination registration requests and follow their request status.
- Authorized staff can review examination requests in the complete product. Staff review and approval workflows are outside the use cases implemented for this course.
- Students can create, browse, edit, mark as sold, and delete their own marketplace listings.
- Students can send purchase requests for marketplace items. Purchase-request handling is part of the complete product and is not included in the course implementation.
- Students can view their course schedules and the timetable of their tutorial group (T1 to T10; lectures are for all groups), and submit group-change requests.
- Students and staff can order ahead from the campus food court stores (Essen, Bimbo, Demsh2, Loaded, Puro, Seven Two, Gad, Muliri), for example during a tutorial, choose a pickup time, and collect the order at the counter with a pickup code instead of queueing.
- Students and staff can reserve food court tables and manage or cancel their reservations.
- Additional university services: exam-seat assignment, online assessments, remarking requests, course evaluations, course-work grades, summer and language course registration, thesis and internship services, and event registration. Food court ordering and carpooling are open to everyone and are linked from the top menu.

The schedules, food court ordering and the additional services above are built as extra campus services, beyond the five course use cases (see 3.4). Food court table reservations, bus and trip reservations, staff review of exam requests, marketplace purchase requests, and transcripts are not built.

### 3.2 The use cases we will build

| # | Use case | What the user does | What they see | What is stored |
|---|---|---|---|---|
| 1 | Login | Logs in with the email and password the university gave them, and logs out. Accounts are created by the university, not by self-registration. | Their home page, with their name and role-based links in the header | A User with a name, email, role (student, TA or lecturer) and the password hashed |
| 2 | Enter and check grades | A lecturer adds a grade for a student in one of the courses they are assigned to (a quiz, assignment, project, lab test, midterm or final), edits it, or deletes it. A student opens their grades, sees each course's grades by type, and picks a previous semester to see its grades. | Lecturers see the grades they entered. Students see only their own grades and results. | A Grade document linked to the student, course, and the lecturer who entered it. |
| 3 | Mark and show attendance | A teaching assistant opens an attendance session for one of the courses and tutorial groups they are assigned to, picks each student from a list and records them as attended or absent, then closes the session. | Teaching assistants see session details and attendance records. Students see their attendance by course and any absence warning. | An AttendanceSession document and Attendance documents linking each student to the relevant session. |
| 4 | Submit an exam excuse and make-up registration request | A student submits an excuse for a midterm or final exam, provides the reason and supporting-document link, and indicates whether they request make-up registration. The student can edit or withdraw a request while it is pending. | The student sees confirmation, their submitted requests, and each request's current status. Staff review/approval is outside this course use case. | An AcademicRequest document linked to the student, including exam details, reason, attachment link, make-up request, and status. |
| 5 | Sell items on the marketplace | A student creates a listing, edits their own listing, marks it as sold, or deletes it. Other students browse available listings. Purchase requests are part of the full product but are not built in this course. | Students see available listings and a “My listings” view showing their own listings and their status. | A Listing document linked to the seller, including item details, price, condition, contact information, and availability status. |

**Changes from the approved plan (Submission 1), agreed in writing with our TA on 8 December 2026:**

- Use case 1: login only. There is no self-registration: the university creates every account.
- Use case 2: grades have a type (quiz, assignment, project, lab test, midterm or final), students can pick a previous semester, and lecturers can only grade the courses they are assigned to.
- Use case 3: students no longer enter a session code. The teaching assistant picks each student from a list and records them as attended or absent, only in the courses and tutorial groups they are assigned to.
- Sections 3.3 (who can use what), 3.4 (extra campus services) and 7 (API) were added.

Each lecturer is assigned the courses they teach, and can only add grades in those courses (the server refuses any other course). Each teaching assistant is assigned the courses and tutorial groups they teach, and can only open sessions for those. Each of them sees and changes only the grades or sessions they created.

### 3.3 Who can use what

| Page | Student | Teaching assistant | Lecturer |
|---|---|---|---|
| Log in, home page, log out | ✓ | ✓ | ✓ |
| Grades | Their own grades, by course and type, for this or a previous semester | | The grades they entered (edit, delete) |
| Add a grade | | | ✓ |
| Attendance | See their attendance by course, session by session, and warnings | Open and close sessions in their assigned courses and groups, record each student as attended or absent | |
| Exam Requests | ✓ | | |
| Marketplace | ✓ | | |

The back end checks the role on every request, so hiding a link is not the only protection.

### 3.4 Extra campus services (full product, beyond the use cases)

These are not part of the five graded use cases. They open from **Services** in the header. There is no admin role: lecturers review group changes and run the summer and language courses, and food court orders move along by the clock.

| Service | Students | Teaching assistants | Lecturers |
|---|---|---|---|
| Schedules | View the timetable by course and tutorial group (T1–T10) | View, add and remove their own slots | View, add and remove their own slots |
| Group changes | Request a group change, cancel while pending | | Approve or reject |
| Exam seats | See their assigned seat on the hall map | | Create exams (seats are assigned automatically), see the seat plan |
| Online assessments | Take an open multiple-choice assessment once; marked by the server | | Create, open, close, delete, see results |
| Course work | Their quiz, assignment, project, lab test and midterm grades by course, for this or a previous semester | | The course-work grades they gave (edit, delete) |
| Remarking | Ask for one of their grades to be remarked | | Approve or reject requests on grades they gave |
| Course evaluations | Rate a course once per semester | See anonymous averages and comments | See anonymous averages and comments |
| Summer & language courses | Register or drop (limited places) | | Add or delete courses, see who registered |
| Thesis & internships | Propose a thesis or register an internship | | Approve or reject |
| Food court | Order ahead from one store, choose a pickup time, get a pickup code, follow and cancel orders (until 10 minutes before pickup). The order turns Preparing 10 minutes before pickup and Ready at the pickup time; the menus come from `npm run seed-campus` | Same as students | Same as students |
| Events | Register or cancel | Register; organise events and see the guest list | Same as TAs |
| Carpooling | Offer a ride, join or leave one, cancel own ride | Same as students | Same as students |

## 4. Who owns what

| Member | Use case |
|---|---|
| Nour Medhat | 1. Login |
| Hassan Wael | 2. Enter and check grades |
| Ali Osama | 3. Mark and show attendance |
| Fady Rober | 4. Submit an exam excuse and make-up registration request |
| Youssef Essam | 5. Sell items on the marketplace |

## 5. Data model

### User

```js
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true }, // stored hashed with bcrypt, never as plain text
  role: { type: String, enum: ['student', 'ta', 'lecturer'], default: 'student' },
  // The courses (and groups) a lecturer or TA teaches: lecturers grade only these,
  // TAs take attendance only in these
  assignments: [{ courseName: { type: String, required: true }, group: { type: String, required: true } }],
}, { timestamps: true });
```

### Grade

```js
const gradeSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  lecturer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // the lecturer who graded
  courseName: { type: String, required: true },
  semester: { type: String, required: true }, // e.g. "Winter 2026"
  type: { type: String, enum: ['Quiz', 'Assignment', 'Project', 'Lab test', 'Midterm', 'Final'] },
  title: { type: String, trim: true, maxlength: 60, default: '' }, // e.g. "Quiz 2"
  gradeValue: { type: Number, required: true },
  maxGrade: { type: Number, default: 100 }
}, { timestamps: true });
```
### Attendance

```js
const attendanceSchema = new mongoose.Schema({
  session: { type: mongoose.Schema.Types.ObjectId, ref: 'AttendanceSession', required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['Present', 'Absent'], default: 'Present' }
}, { timestamps: true });
```

### AttendanceSession

```js
const attendanceSessionSchema = new mongoose.Schema({
  courseName: { type: String, required: true },
  group: { type: String, required: true },
  ta: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });
```

### AcademicRequest

```js
const academicRequestSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  examDetails: { type: String, required: true, trim: true, maxlength: 200 },
  reason: { type: String, required: true, trim: true, maxlength: 2000 },
  supportingDocumentLink: { type: String, required: true, trim: true, maxlength: 2048 },
  requestType: { type: String, enum: ['Excuse', 'Make-up Registration'], required: true },
  status: { type: String, enum: ['Pending', 'Approved', 'Rejected', 'Withdrawn'], default: 'Pending' }
}, { timestamps: true });
```
`Make-up Registration` means the student submitted an excuse and also requested a make-up exam. A withdrawn request stays visible in the student's history.

### Listing

```js
const listingSchema = new mongoose.Schema({
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  itemDetails: { type: String, required: true, trim: true, maxlength: 1000 },
  price: { type: Number, required: true, min: 0 },
  condition: { type: String, required: true, trim: true },
  contactInformation: { type: String, required: true, trim: true },
  availabilityStatus: { type: String, enum: ['Available', 'Sold'], default: 'Available' }
}, { timestamps: true });
```

## 6. Run it locally

### Prerequisites

- **Node.js 20.19 or newer** (Vite and Mongoose need it). Check with `node -v`.
- **A MongoDB Atlas database.** In Atlas, under **Network Access**, add your IP address (or `0.0.0.0/0` while testing), or the server cannot connect.

### Back end

1. Install the packages:
   ```bash
   cd backend
   npm install
   ```
2. Create `backend/.env` (only the first time: this replaces an existing `.env`), then open it and fill in `MONGODB_URI` and `JWT_SECRET` (see the table below):
   ```bash
   cp .env.example .env
   ```
3. Create the test accounts (it prints their passwords) and the sample data (grades, timetable, food court menus, ...), then start the API:
   ```bash
   npm run seed-users
   npm run seed-campus
   npm start
   ```

The API runs on http://localhost:3000. When it is ready it prints `Connected to MongoDB Atlas successfully!` and `Server is running on http://localhost:3000`.

| Variable in `.env` | What it is |
|---|---|
| `MONGODB_URI` | The connection string of your MongoDB Atlas database, e.g. `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/giu-app` |
| `JWT_SECRET` | Any long random text, used to sign login tokens |
| `PORT` | The port the API listens on. Leave it empty to use `3000`, the address the front end calls |

### Front end

In a second terminal, while the back end is running:

```bash
cd frontend
npm install
npm run dev
```

The app runs on http://localhost:5173.

### Log in

There is no registration page: the university creates every account. `npm run seed-users` creates these test accounts, prints each email with its password, and saves them to `backend/test-users.credentials.txt` (not committed to git):

| Role | Emails | What to try |
|---|---|---|
| Student | `student1@test.giu.edu` to `student6@test.giu.edu` | Grades (this and previous semesters), Attendance, Exam Requests, Marketplace |
| Lecturer | `lecturer1@test.giu.edu` (all 7 courses), `lecturer2@test.giu.edu` (FinTech, Operation Management, AI in Business) | Add a grade, edit or delete it |
| Teaching assistant | `ta1@test.giu.edu` (T1 and T2 of Database, Auditing Analytics, AI in Business, Electronic Business Development), `ta2@test.giu.edu` (T3 and T4 of FinTech, Operation Management, Research Methodology) | Open an attendance session, record each student, close it |

Everyone can also use the Food court, Carpooling and the other campus services from the top menu and **Services**.

### Good to know

- Running `npm run seed-users` again skips accounts that already exist and keeps their passwords. It gives courses to test lecturers and TAs that have none, and deletes any old admin account (what it created moves to `lecturer1`).
- `npm run seed-campus` only fills collections that are empty, so running it again changes nothing. It adds the 5-BI timetable (by GIU period), a final exam for each 5-BI course, a sample menu for each food court store, an assessment, random grades for every student in the 5-BI courses (full results for the two previous semesters, and this semester's course work so far), summer and language courses, and events. It also removes data left from removed features (course-work uploads, financial requests, menu items of stores that are not on campus).
- Create one more account: `npm run create-user -- <email> <student|ta|lecturer> "<Full Name>"` (prints the password).
- Change the role of an account: `npm run set-role -- <email> <student|ta|lecturer>`.
- Let a lecturer grade a course, or a TA take attendance in it: `npm run assign-course -- <email> "<course>" [group]` (the group is `All` unless given, for example `T3`). Add `--remove` to take it away.
- Newer npm versions may print `npm warn install-scripts` about `bcrypt` (back end) or `fsevents` (front end) during `npm install`. It can be ignored: both work without running those scripts.
- `npm run dev` in `backend` restarts the API whenever a file changes.
- If login says "Could not reach the server", check that the back end is running on port 3000.

## 7. API

Every route except `/api/health` and login needs the header `Authorization: Bearer <token>`, using the token returned by login.

`GET /api/health` returns `{ "status": "ok" }` (200) when the API is running.

| Method | Path | Who | What it does |
|---|---|---|---|
| POST | `/api/auth/login` | Anyone | Log in with `{ email, password }`; returns a token and the user |
| GET | `/api/auth/me` | Logged in | The logged-in user |
| GET | `/api/grades` | Logged in | A lecturer gets the grades they entered; a student gets their own |
| GET | `/api/grades/students` | Lecturer | The students to choose from when adding a grade |
| GET | `/api/grades/my-courses` | Lecturer | The courses they are assigned to, as `[{ courseName, group }]` |
| POST | `/api/grades` | Lecturer | Add a grade: student, course, semester, type, optional title, grade and maximum |
| PUT | `/api/grades/:id` | Lecturer | Edit a grade they entered |
| DELETE | `/api/grades/:id` | Lecturer | Delete a grade they entered |
| GET | `/api/attendance/my-courses` | TA | The courses and groups they are assigned to, as `[{ courseName, group }]` |
| POST | `/api/attendance/sessions` | TA | Open a session for `{ courseName, group }`; refused (403) unless they are assigned to it |
| GET | `/api/attendance/sessions` | TA | The sessions they opened |
| PUT | `/api/attendance/sessions/:id/close` | TA | Close a session |
| GET | `/api/attendance/sessions/:id/records` | TA | Who attended a session |
| PUT | `/api/attendance/sessions/:id/records` | TA | Record one student with `{ student, status }`, status `Present` or `Absent`; recording again changes it |
| GET | `/api/attendance/students` | TA | The students to choose from when recording attendance |
| GET | `/api/attendance/my` | Student | Their attendance records, totals by course and warnings |
| GET | `/api/academic-requests` | Student | Their exam requests |
| POST | `/api/academic-requests` | Student | Submit an exam excuse (and make-up request) |
| PUT | `/api/academic-requests/:id` | Student | Edit a pending request |
| PATCH | `/api/academic-requests/:id/withdraw` | Student | Withdraw a pending request |
| GET | `/api/listings` | Student | Available marketplace listings |
| GET | `/api/listings/mine` | Student | Their own listings |
| POST | `/api/listings` | Student | Create a listing |
| PUT | `/api/listings/:id` | Student | Edit their own listing |
| PATCH | `/api/listings/:id/sold` | Student | Mark their own listing as sold |
| DELETE | `/api/listings/:id` | Student | Delete their own listing |

### Security

- Passwords are hashed with bcrypt; the plain password is never stored.
- Login returns a JWT that expires after 7 days.
- After 10 failed logins for one email within 15 minutes, that email is blocked from the same address for the rest of the 15 minutes.
- There is no registration route, so nobody can create an account through the API.

### Extra campus services

All need a login; the role rules are in 3.4 and are enforced in `backend/routes/campus/index.js`. Models are in `backend/models/campus/`, controllers in `backend/controllers/campus/`.

| Base path | Routes |
|---|---|
| `/api/schedules` | `GET /` (filter `?course=&group=`), `POST /`, `DELETE /:id` |
| `/api/group-changes` | `GET /`, `POST /`, `PATCH /:id/cancel`, `PATCH /:id/review` |
| `/api/thesis-internship` | same four routes as group changes |
| `/api/remark-requests` | same four routes as group changes |
| `/api/food` | `GET /outlets`, `GET /menu`, `POST /orders`, `GET /orders/mine`, `PATCH /orders/:id/cancel` |
| `/api/exam-seats` | `GET /`, `POST /`, `DELETE /:id`, `GET /:id/seats` |
| `/api/assessments` | `GET /`, `POST /`, `GET /:id`, `PATCH /:id`, `DELETE /:id`, `POST /:id/attempts`, `GET /:id/attempts` |
| `/api/evaluations` | `GET /mine`, `POST /`, `GET /summary` |
| `/api/course-offerings` | `GET /`, `POST /`, `DELETE /:id`, `POST /:id/register`, `PATCH /:id/drop`, `GET /:id/registrations` |
| `/api/events` | `GET /`, `POST /`, `DELETE /:id`, `POST /:id/register`, `DELETE /:id/register`, `GET /:id/registrations` |
| `/api/carpool` | `GET /`, `POST /`, `PATCH /:id/cancel`, `POST /:id/join`, `DELETE /:id/join` |

Prices and food-order totals are always taken from the database, assessment answers are never sent to students before they submit, and double bookings (exam seats, carpool seats) are checked on the server. Exam seats are assigned by the server in name order (A1, A2, ...) when an exam is created; a student added later gets the next free seat.
