# GIU App

**Course:** Electronic Business Development (BINF 503) · Winter 2026
**Instructor:** Dr. Nourhan Hamdi
**Teaching Assistants:** Mr. Nour Gaser, Mr. Omar Alaa, Ms. Mariam Khalid, Mr. Younes Zied, Mr. Mahmoud Hani

## 1. Team

| Name | Student ID | Tutorial group | GitHub username |
|---|---|---|---|
| Hassan wael | 16002058  | T3 | hassanalamir |
| Fady Rober | 16001778 | T3 | fadyrober42-a11y |
| Ali Osama | 16003128 | T3 | ali007soliman-pixel |
| youssef essam | 16001942 | T3 | hamo888 |
| Nour medhat | 16001233 | T1 | noury21 |

## 2. The idea

GIU App is a university services web application for students and staff (TA's and lecturers) at the German International University. It brings selected academic and campus services into one platform. Students can view their grades and attendance, submit examination requests, and use a marketplace to list and discover second-hand stationary. TA's can manage attendance for their assigned courses, while lecturers can enter grades for their assigned courses. The aim is to reduce reliance on scattered systems, paper forms, and informal messaging groups by providing role-based access to relevant university services.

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
| 2 | Enter and check grades | A lecturer adds a grade for a student in an assigned course, edits it, or deletes it. A student opens their grades and views results by course and semester. | Lecturers see the grades they are authorized to manage. Students see only their own grades and results. | A Grade document linked to the student, course, and lecturer who entered it. |
| 3 | Mark and show attendance | A teaching assistant opens an attendance session for an assigned course and group, then closes it. A student enters the session code to mark themselves present. | Teaching assistants see session details and attendance records. Students see their attendance by course and any absence warning. | An AttendanceSession document and Attendance documents linking each student to the relevant session. |
| 4 | Submit an exam excuse and make-up registration request | A student submits an excuse for a midterm or final exam, provides the reason and supporting-document link, and indicates whether they request make-up registration. The student can edit or withdraw a request while it is pending. | The student sees confirmation, their submitted requests, and each request's current status. Staff review/approval is outside this course use case. | An AcademicRequest document linked to the student, including exam details, reason, attachment link, make-up request, and status. |
| 5 | Sell items on the marketplace | A student creates a listing, edits their own listing, marks it as sold, or deletes it. Other students browse available listings. Purchase requests are part of the full product but are not built in this course. | Students see available listings and a “My listings” view showing their own listings and their status. | A Listing document linked to the seller, including item details, price, condition, contact information, and availability status. |

## 4. Who owns what

| Member | Use case |
|---|---|
| Nour Medhat | 1. Login |
| Hassan Wael | 2. Enter and check grades |
| Ali Ossama | 3. Mark and show attendance |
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

## 6. Run it locally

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
