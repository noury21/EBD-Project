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

GIU App is a university services web application for students and staff (TAs and lecturers) at the German International University. It brings selected academic and campus services into one platform. Students can view their grades and attendance, submit examination requests, and use a marketplace to list and discover second-hand stationery. TAs can manage attendance for their assigned courses, while lecturers can enter grades for their assigned courses. The aim is to reduce reliance on scattered systems, paper forms, and informal messaging groups by providing role-based access to relevant university services.

## 3. Features

### 3.1 The full product

- Secure login for students and staff. There is no public registration: the university creates every account (students, teaching assistants and lecturers) and gives each user their email and password.
- Role-based dashboards and permissions for students, teaching assistants, and lecturers.
- Students can view their current and previous grades and academic transcript.
- Lecturers can enter, edit, and delete grades for students in their assigned courses.
- Students can view attendance records and absence warnings.
- Teaching assistants can open and close attendance sessions for their assigned courses; students can mark themselves present using a session code.
- Students can submit examination excuses and make-up examination registration requests and follow their request status.
- Authorized staff can review examination requests in the complete product. Staff review and approval workflows are outside the use cases implemented for this course.
- Students can create, browse, edit, mark as sold, and delete their own marketplace listings.
- Students can send purchase requests for marketplace items. Purchase-request handling is part of the complete product and is not included in the course implementation.
- Students can view their course schedules, group schedules, and submit group-change requests.
- Students and staff can browse food court menu items and prices, place food orders, and view order status.
- Students and staff can reserve food court tables and manage or cancel their reservations.
- Additional university services may include exam-seat selection, online assessments, remarking requests, course evaluations, financial requests, course-work uploads, summer and language course registration, thesis and internship services, bus and trip reservations, event registration, and carpooling. These are part of the full product vision and are not included in the course implementation.

### 3.2 The use cases we will build

| # | Use case | What the user does | What they see | What is stored |
|---|---|---|---|---|
| 1 | Login | Logs in with the email and password the university gave them, and logs out. Accounts are created by the university, not by self-registration (agreed with our TA). | Their home page, with their name and role-based links in the header | A User with a name, email, role (student, TA or lecturer) and the password hashed |
| 2 | Enter and check grades | A lecturer adds a grade for a student in a course, edits it, or deletes it. A student opens their grades and views results by course and semester. | Lecturers see the grades they entered. Students see only their own grades and results. | A Grade document linked to the student, course, and lecturer who entered it. |
| 3 | Mark and show attendance | A teaching assistant opens an attendance session for a course and group, then closes it. A student enters the session code to mark themselves present. | Teaching assistants see session details and attendance records. Students see their attendance by course and any absence warning. | An AttendanceSession document and Attendance documents linking each student to the relevant session. |
| 4 | Submit an exam excuse and make-up registration request | A student submits an excuse for a midterm or final exam, provides the reason and supporting-document link, and indicates whether they request make-up registration. The student can edit or withdraw a request while it is pending. | The student sees confirmation, their submitted requests, and each request's current status. Staff review/approval is outside this course use case. | An AcademicRequest document linked to the student, including exam details, reason, attachment link, make-up request, and status. |
| 5 | Sell items on the marketplace | A student creates a listing, edits their own listing, marks it as sold, or deletes it. Other students browse available listings. Purchase requests are part of the full product but are not built in this course. | Students see available listings and a “My listings” view showing their own listings and their status. | A Listing document linked to the seller, including item details, price, condition, contact information, and availability status. |

Assigning courses to lecturers and teaching assistants is part of the full product. In the course implementation, a lecturer can grade any student and a teaching assistant can open a session for any course, and each of them sees and changes only the grades or sessions they created.

### 3.3 Who can use what

| Page | Student | Teaching assistant | Lecturer |
|---|---|---|---|
| Log in, home page, log out | ✓ | ✓ | ✓ |
| Grades | Their own grades | Shown, but empty (TAs have no grades) | The grades they entered (edit, delete) |
| Add a grade | | | ✓ |
| Attendance | Mark present, see their attendance and warnings | Open and close sessions, see who attended | |
| Exam Requests | ✓ | | |
| Marketplace | ✓ | | |

The back end checks the role on every request, so hiding a link is not the only protection.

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
}, { timestamps: true });
```

### Grade

```js
const gradeSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  lecturer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  courseName: { type: String, required: true },
  semester: { type: String, required: true },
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
  sessionCode: { type: String, required: true },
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

## 6. API

Every route except login needs the header `Authorization: Bearer <token>`, using the token returned by login.

| Method | Path | Who | What it does |
|---|---|---|---|
| POST | `/api/auth/login` | Anyone | Log in with `{ email, password }`; returns a token and the user |
| GET | `/api/auth/me` | Logged in | The logged-in user |
| GET | `/api/grades` | Logged in | A lecturer gets the grades they entered; a student gets their own |
| GET | `/api/grades/students` | Lecturer | The students to choose from when adding a grade |
| POST | `/api/grades` | Lecturer | Add a grade |
| PUT | `/api/grades/:id` | Lecturer | Edit a grade they entered |
| DELETE | `/api/grades/:id` | Lecturer | Delete a grade they entered |
| POST | `/api/attendance/sessions` | TA | Open a session; the server creates the session code |
| GET | `/api/attendance/sessions` | TA | The sessions they opened |
| PUT | `/api/attendance/sessions/:id/close` | TA | Close a session |
| GET | `/api/attendance/sessions/:id/records` | TA | Who attended a session |
| POST | `/api/attendance/mark` | Student | Mark themselves present with `{ sessionCode }` |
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

## 7. Run it locally

### Prerequisites

- Node.js 18 or newer
- A MongoDB Atlas cluster. Add your IP address to its Network Access list, or the server cannot connect.



### Back end

```bash
cd backend
npm install
# create backend/.env from backend/.env.example (see the table below)
npm run seed-users
npm start
```

The API runs on http://localhost:3000.

There is no registration page, so `npm run seed-users` creates the test accounts you log in with:
2 lecturers, 2 teaching assistants and 6 students. It prints each email and password and saves them
to `backend/test-users.credentials.txt`. Running it again skips accounts that already exist.

To create one more account: `npm run create-user -- <email> <student|ta|lecturer> "<Full Name>"`.
It prints the new account's password.

To change the role of an existing account: `npm run set-role -- <email> <student|ta|lecturer>`.

| Variable in `.env` | What it is |
|---|---|
| `MONGODB_URI` | The connection string of your MongoDB Atlas database |
| `JWT_SECRET` | Any long random text, used to sign login tokens |
| `PORT` | The port the API listens on (use `3000`, the front end calls http://localhost:3000) |

### Front end

```bash
cd frontend
npm install
npm run dev
```

The app runs on http://localhost:5173. Log in with any account from `backend/test-users.credentials.txt`.
