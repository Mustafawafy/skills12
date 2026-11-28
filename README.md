# Edu-Modern Learning Skills Platform

A full-stack recreation of the educational platform at [https://edu-modern-learning-skills.odoo.com/](https://edu-modern-learning-skills.odoo.com/) using **HTML5, CSS3, and JavaScript**, powered by a **Node.js backend, persistent database, role-based access control (RBAC), and secure lecture file management**.

---

## 🌟 Key Features

### 1. High-Fidelity Website Recreation
- Recreates the original layout, colors, typography, floating pill navbar, and styling of [Edu-Modern Learning Skills](https://edu-modern-learning-skills.odoo.com/).
- **Homepage (`/`)**:
  - Hero Cover: *"Making a difference in education."* with high-res academic banner.
  - Numbers Grid with 4 stat metrics: *Course completion rate (5x), Website visitors (120,000), Courses Completed (50,000), Student Retention (90%)*.
  - Feature Sections: *"Unique experiences to foster student engagement"*, *"The Innovation Behind Our Educational Approach"*, and *"Unveil Our Exclusive Collections"*.
  - Reference Partnerships and complete footer with social media icons and campus contacts.
- **Lectures Catalog (`/slides`)**:
  - Filter courses by **Academic Year** (*First year, Second year, Third year, Fourth year*).
  - Filter courses by **Department** (*Commerce, Engineering, MIS*).
  - Real-time search by subject keyword.
  - Pre-seeded courses: *English, Introduction to Business, Principles of Accounting, Principles of Management, Microeconomics, Business Mathematics*.
- **Course & Lesson Detail (`/slides/:id` or `/slide-detail.html?id=...`)**:
  - Course cover banner, professor in charge, last updated timestamp.
  - Lesson list with descriptions and attached downloadable lecture materials (PDF, Word, PowerPoint, Video).
- **About Us (`/about-us`)** and **Contact Us (`/contactus`)** with a functioning inquiry submission form that saves directly into the database.

---

### 2. Role-Based Access Control (RBAC) & Accounts

The platform implements **three distinct user roles**, enforced on both the backend and client-side:

| Role | Default Email | Default Password | Permissions & Dashboard |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@mlt.com` | `admin123` | **Full Platform Control:** dedicated dashboard (`/admin`), create/edit/delete students and doctors, manage all lectures, create courses, edit live website content, view visitor contact inquiries. |
| **Doctor / Instructor** | `dr.malak@mlt.com`<br>`dr.tarek@mlt.com` | `doctor123`<br>`doctor123` | **Instructor Workspace:** personal dashboard (`/doctor`), add new lectures, upload files (PDF, DOCX, PPTX, MP4), edit/delete own lectures. Strict isolation: cannot modify other doctors or access admin. |
| **Student** | `student.ahmed@mlt.com`<br>`student.sara@mlt.com` | `student123`<br>`student123` | **Student Portal:** personal dashboard (`/student`), browse curriculum courses, view lecture details, securely download study materials uploaded by doctors. Cannot upload or access admin. |

> **Security Rule:** Only the administrator can create student and doctor accounts. Public self-registration is closed to maintain institutional access control.

---

### 3. Dedicated Dashboards

- **Admin Dashboard (`/admin`)**:
  - Real-time statistics: Total Students, Total Doctors, Total Lectures, Total Uploaded Files.
  - User Management: Create new student or doctor with academic year, department, student ID, and specialization. Edit status or reset passwords.
  - Lecture Management: View, audit, and delete any lecture across the university.
  - Course Management: Create new courses and assign faculty doctors.
  - Content Management: Change the homepage headline, mission text, and contact numbers in real-time.
- **Doctor Dashboard (`/doctor`)**:
  - Drag-and-drop file upload dropzone supporting PDF, Word, PowerPoint, and Video.
  - Personal lecture library management with edit and delete actions.
- **Student Dashboard (`/student`)**:
  - Curriculum subjects overview and direct, authorized download buttons for all lecture materials.

---

### 4. Technical Architecture

- **Frontend**: Clean HTML5 semantic layout, vanilla CSS3 design system matching Odoo reference, vanilla JavaScript.
- **Backend**: Node.js HTTP REST API server (`server.js`) with zero-dependency architecture that runs seamlessly on any machine.
- **Database**: Persistent JSON database engine (`database.js`) with ACID-compliant atomic file updates and initial seeding.
- **Security & Password Hashing**: Passwords are cryptographically hashed using Node's native `crypto.scryptSync` with unique random cryptographic salts.
- **Protected File Downloads**: Direct download endpoint `/api/lectures/download/:id` verifies the user's role and authentication before streaming the file. Unauthenticated visitors are blocked with `401 Unauthorized`.

---

## 🚀 How to Run the Project

### Option A: 1-Click Launch (Windows)
Double-click the **`start.bat`** file located in the project root directory.

### Option B: Terminal Command
Run the server using Node.js:
```bash
node server.js
```
*(Or if Node was installed via Winget: `"C:\Program Files\nodejs\node.exe" server.js`)*

The server will start at:
```
http://localhost:3000
```

---

## 🧪 Testing the Platform

1. Open your browser and navigate to `http://localhost:3000`.
2. Click **"Sign in"** in the top navigation bar (or visit `http://localhost:3000/login`).
3. Use the **One-Click Demo Role Accounts** on the login page:
   - Click **Admin** to enter the Administrator Dashboard.
   - Click **Doctor** to upload lectures and attached files.
   - Click **Student** to browse courses and download lecture notes.
4. Test creating a new student account as an Administrator, log out, and log in with the new student's credentials!
