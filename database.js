const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

// Ensure data folder exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Password hashing helper using native crypto
function hashPassword(password, salt = null) {
  if (!salt) {
    salt = crypto.randomBytes(16).toString('hex');
  }
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

function verifyPassword(password, storedHash, salt) {
  try {
    const { hash } = hashPassword(password, salt);
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(storedHash, 'hex'));
  } catch (e) {
    return false;
  }
}

// Generate unique IDs
function generateId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
}

// Default initial state
function getDefaultData() {
  const adminCreds = hashPassword('admin123');
  const doc1Creds = hashPassword('doctor123');
  const doc2Creds = hashPassword('doctor123');
  const stu1Creds = hashPassword('student123');
  const stu2Creds = hashPassword('student123');

  const adminId = 'usr_admin_001';
  const doc1Id = 'usr_doc_001';
  const doc2Id = 'usr_doc_002';
  const stu1Id = 'usr_stu_001';
  const stu2Id = 'usr_stu_002';

  const courses = [
    {
      id: 'crs_english_01',
      title: 'English',
      code: 'ENG-101',
      description: 'Comprehensive English language and academic writing skills for modern university students.',
      department: 'Management Information Systems (MIS)',
      academicYear: 'First year',
      tags: ['First year', 'Second year'],
      doctorId: doc1Id,
      doctorName: 'Dr. Malak Mohamed',
      imageUrl: '/images/course_english.jpg',
      createdAt: '2026-08-19T10:00:00.000Z'
    },
    {
      id: 'crs_business_02',
      title: 'Introduction to Business',
      code: 'BUS-101',
      description: 'Foundations of business environment, corporate strategy, ethics, and contemporary commercial operations.',
      department: 'Commerce',
      academicYear: 'First year',
      tags: ['First year', 'Commerce'],
      doctorId: doc1Id,
      doctorName: 'Dr. Malak Mohamed',
      imageUrl: '/images/course_business.jpg',
      createdAt: '2026-08-19T11:00:00.000Z'
    },
    {
      id: 'crs_accounting_03',
      title: 'Principles of Accounting',
      code: 'ACC-101',
      description: 'Core concepts of financial reporting, journal entries, balance sheets, and analytical accounting procedures.',
      department: 'Commerce',
      academicYear: 'First year',
      tags: ['First year', 'Commerce'],
      doctorId: doc2Id,
      doctorName: 'Dr. Tarek Hassan',
      imageUrl: '/images/course_accounting.jpg',
      createdAt: '2026-08-19T12:00:00.000Z'
    },
    {
      id: 'crs_management_04',
      title: 'Principles of Management',
      code: 'MGT-201',
      description: 'Exploration of organizational structure, leadership, team coordination, planning, and operational control.',
      department: 'Commerce',
      academicYear: 'Second year',
      tags: ['Second year', 'Commerce'],
      doctorId: doc1Id,
      doctorName: 'Dr. Malak Mohamed',
      imageUrl: '/images/course_management.jpg',
      createdAt: '2026-08-19T13:00:00.000Z'
    },
    {
      id: 'crs_economics_05',
      title: 'Microeconomics',
      code: 'ECO-101',
      description: 'Theory of market forces, price determination, consumer behavior, and firm production decisions.',
      department: 'Commerce',
      academicYear: 'First year',
      tags: ['First year', 'Commerce'],
      doctorId: doc2Id,
      doctorName: 'Dr. Tarek Hassan',
      imageUrl: '/images/course_economics.jpg',
      createdAt: '2026-08-19T14:00:00.000Z'
    },
    {
      id: 'crs_math_06',
      title: 'Business Mathematics',
      code: 'MTH-102',
      description: 'Applied calculus, financial mathematics, linear programming, and statistical modeling for commerce & MIS.',
      department: 'Engineering',
      academicYear: 'First year',
      tags: ['First year', 'Engineering'],
      doctorId: doc2Id,
      doctorName: 'Dr. Tarek Hassan',
      imageUrl: '/images/course_math.jpg',
      createdAt: '2026-08-19T15:00:00.000Z'
    }
  ];

  const lectures = [
    {
      id: 'lec_eng_01',
      courseId: 'crs_english_01',
      courseTitle: 'English',
      doctorId: doc1Id,
      doctorName: 'Dr. Malak Mohamed',
      title: 'Lecture 1: Academic Writing & Sentence Structure',
      description: 'Introduction to effective sentence crafting, paragraph cohesion, and formal academic syntax in English.',
      department: 'Management Information Systems (MIS)',
      academicYear: 'First year',
      materials: [
        {
          id: 'mat_01_pdf',
          originalName: 'Lecture_01_Academic_Writing.pdf',
          fileName: 'Lecture_01_Academic_Writing.pdf',
          fileType: 'application/pdf',
          size: 245800,
          filePath: 'uploads/samples/Lecture_01_Academic_Writing.pdf',
          uploadedAt: '2026-08-20T09:00:00.000Z'
        },
        {
          id: 'mat_01_ppt',
          originalName: 'Lecture_01_Slides_Presentation.pptx',
          fileName: 'Lecture_01_Slides_Presentation.pptx',
          fileType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
          size: 512000,
          filePath: 'uploads/samples/Lecture_01_Slides_Presentation.pptx',
          uploadedAt: '2026-08-20T09:05:00.000Z'
        }
      ],
      createdAt: '2026-08-20T09:00:00.000Z'
    },
    {
      id: 'lec_bus_01',
      courseId: 'crs_business_02',
      courseTitle: 'Introduction to Business',
      doctorId: doc1Id,
      doctorName: 'Dr. Malak Mohamed',
      title: 'Lecture 1: Foundations of Global Business Enterprises',
      description: 'An overview of business structures, legal forms of ownership, and competitive dynamics in the 21st century.',
      department: 'Commerce',
      academicYear: 'First year',
      materials: [
        {
          id: 'mat_02_pdf',
          originalName: 'Business_Enterprises_Chapter_1.pdf',
          fileName: 'Business_Enterprises_Chapter_1.pdf',
          fileType: 'application/pdf',
          size: 320400,
          filePath: 'uploads/samples/Business_Enterprises_Chapter_1.pdf',
          uploadedAt: '2026-08-21T10:15:00.000Z'
        },
        {
          id: 'mat_02_docx',
          originalName: 'Case_Study_Analysis_Notes.docx',
          fileName: 'Case_Study_Analysis_Notes.docx',
          fileType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          size: 145000,
          filePath: 'uploads/samples/Case_Study_Analysis_Notes.docx',
          uploadedAt: '2026-08-21T10:20:00.000Z'
        }
      ],
      createdAt: '2026-08-21T10:15:00.000Z'
    },
    {
      id: 'lec_acc_01',
      courseId: 'crs_accounting_03',
      courseTitle: 'Principles of Accounting',
      doctorId: doc2Id,
      doctorName: 'Dr. Tarek Hassan',
      title: 'Lecture 1: The Accounting Equation & Double-Entry Bookkeeping',
      description: 'Mastering the fundamental accounting equation (Assets = Liabilities + Equity) and recording transactions.',
      department: 'Commerce',
      academicYear: 'First year',
      materials: [
        {
          id: 'mat_03_pdf',
          originalName: 'Accounting_Equation_Lecture_Notes.pdf',
          fileName: 'Accounting_Equation_Lecture_Notes.pdf',
          fileType: 'application/pdf',
          size: 410000,
          filePath: 'uploads/samples/Accounting_Equation_Lecture_Notes.pdf',
          uploadedAt: '2026-08-22T11:30:00.000Z'
        }
      ],
      createdAt: '2026-08-22T11:30:00.000Z'
    },
    {
      id: 'lec_mgt_01',
      courseId: 'crs_management_04',
      courseTitle: 'Principles of Management',
      doctorId: doc1Id,
      doctorName: 'Dr. Malak Mohamed',
      title: 'Lecture 1: Strategic Management & Leadership Frameworks',
      description: 'Understanding managerial roles, leadership styles, SWOT analysis, and modern organizational design.',
      department: 'Commerce',
      academicYear: 'Second year',
      materials: [
        {
          id: 'mat_04_pdf',
          originalName: 'Strategic_Leadership_Slides.pdf',
          fileName: 'Strategic_Leadership_Slides.pdf',
          fileType: 'application/pdf',
          size: 380000,
          filePath: 'uploads/samples/Strategic_Leadership_Slides.pdf',
          uploadedAt: '2026-08-23T14:00:00.000Z'
        }
      ],
      createdAt: '2026-08-23T14:00:00.000Z'
    },
    {
      id: 'lec_eco_01',
      courseId: 'crs_microeconomics_05',
      courseTitle: 'Microeconomics',
      doctorId: doc2Id,
      doctorName: 'Dr. Tarek Hassan',
      title: 'Lecture 1: Supply, Demand, and Market Equilibrium',
      description: 'Deep dive into demand curves, supply elasticities, shifts, price floors, and market equilibrium points.',
      department: 'Commerce',
      academicYear: 'First year',
      materials: [
        {
          id: 'mat_05_pdf',
          originalName: 'Supply_Demand_Equilibrium_Guide.pdf',
          fileName: 'Supply_Demand_Equilibrium_Guide.pdf',
          fileType: 'application/pdf',
          size: 290000,
          filePath: 'uploads/samples/Supply_Demand_Equilibrium_Guide.pdf',
          uploadedAt: '2026-08-24T12:00:00.000Z'
        }
      ],
      createdAt: '2026-08-24T12:00:00.000Z'
    },
    {
      id: 'lec_mth_01',
      courseId: 'crs_math_06',
      courseTitle: 'Business Mathematics',
      doctorId: doc2Id,
      doctorName: 'Dr. Tarek Hassan',
      title: 'Lecture 1: Matrix Algebra and Financial Calculations',
      description: 'Matrix multiplication, determinants, and solving systems of linear equations for economic forecasting.',
      department: 'Engineering',
      academicYear: 'First year',
      materials: [
        {
          id: 'mat_06_pdf',
          originalName: 'Matrix_Algebra_Formulas.pdf',
          fileName: 'Matrix_Algebra_Formulas.pdf',
          fileType: 'application/pdf',
          size: 340000,
          filePath: 'uploads/samples/Matrix_Algebra_Formulas.pdf',
          uploadedAt: '2026-08-25T16:00:00.000Z'
        }
      ],
      createdAt: '2026-08-25T16:00:00.000Z'
    }
  ];

  return {
    users: [
      {
        id: adminId,
        name: 'System Administrator',
        email: 'admin@mlt.com',
        passwordHash: adminCreds.hash,
        salt: adminCreds.salt,
        role: 'admin',
        department: 'Administration',
        academicYear: '',
        studentId: '',
        specialization: 'System Management',
        phone: '+20 454636457',
        status: 'active',
        createdAt: '2026-08-15T00:00:00.000Z'
      },
      {
        id: doc1Id,
        name: 'Dr. Malak Mohamed',
        email: 'dr.malak@mlt.com',
        passwordHash: doc1Creds.hash,
        salt: doc1Creds.salt,
        role: 'doctor',
        department: 'Commerce',
        academicYear: '',
        studentId: '',
        specialization: 'Business Administration & Management',
        phone: '+20 1012345678',
        status: 'active',
        createdAt: '2026-08-16T00:00:00.000Z'
      },
      {
        id: doc2Id,
        name: 'Dr. Tarek Hassan',
        email: 'dr.tarek@mlt.com',
        passwordHash: doc2Creds.hash,
        salt: doc2Creds.salt,
        role: 'doctor',
        department: 'Engineering',
        academicYear: '',
        studentId: '',
        specialization: 'Information Systems & Applied Mathematics',
        phone: '+20 1098765432',
        status: 'active',
        createdAt: '2026-08-16T00:00:00.000Z'
      },
      {
        id: stu1Id,
        name: 'Ahmed Youssef',
        email: 'student.ahmed@mlt.com',
        passwordHash: stu1Creds.hash,
        salt: stu1Creds.salt,
        role: 'student',
        department: 'Commerce',
        academicYear: 'First year',
        studentId: 'STU-2026-001',
        specialization: '',
        phone: '+20 1122334455',
        status: 'active',
        createdAt: '2026-08-17T00:00:00.000Z'
      },
      {
        id: stu2Id,
        name: 'Sara Mahmoud',
        email: 'student.sara@mlt.com',
        passwordHash: stu2Creds.hash,
        salt: stu2Creds.salt,
        role: 'student',
        department: 'Management Information Systems (MIS)',
        academicYear: 'Second year',
        studentId: 'STU-2026-002',
        specialization: '',
        phone: '+20 1155667788',
        status: 'active',
        createdAt: '2026-08-17T00:00:00.000Z'
      }
    ],
    courses,
    lectures,
    siteContent: {
      siteTitle: 'Edu-modern-learning-skills',
      heroTitle: 'Making a difference in education.',
      heroLead: 'Our mission is to provide students with the best educational experience. Comprehensive resources & guides, an active student community, 24/7 academic support make it a pleasure to learn with us.',
      phone: '+20 454636457',
      email: 'info@mlt.com',
      address: 'Cairo, Egypt',
      stats: {
        completionRate: '5x',
        websiteVisitors: '120,000',
        coursesCompleted: '50,000',
        studentRetention: '90%'
      }
    },
    contactMessages: [
      {
        id: 'msg_001',
        name: 'Kareem Mostafa',
        phone: '+20 123456789',
        email: 'kareem@example.com',
        company: 'Modern Academy',
        subject: 'Lecture Schedule Inquiry',
        question: 'Could you please provide the updated timetable for the upcoming semester lectures in MIS?',
        status: 'read',
        createdAt: '2026-08-25T14:30:00.000Z'
      }
    ]
  };
}

class Database {
  constructor() {
    this.data = null;
    this.load();
  }

  load() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf8');
        this.data = JSON.parse(raw);
      } else {
        this.data = getDefaultData();
        this.save();
      }
    } catch (e) {
      console.error('Error loading DB file, resetting to default:', e);
      this.data = getDefaultData();
      this.save();
    }
  }

  save() {
    try {
      const tempPath = `${DB_FILE}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(this.data, null, 2), 'utf8');
      fs.renameSync(tempPath, DB_FILE);
    } catch (e) {
      console.error('Error saving DB:', e);
    }
  }

  // --- User Operations ---
  findUserByEmail(email) {
    if (!email) return null;
    return this.data.users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());
  }

  findUserById(id) {
    return this.data.users.find(u => u.id === id);
  }

  getAllUsers(filterRole = null) {
    if (filterRole) {
      return this.data.users.filter(u => u.role === filterRole);
    }
    return this.data.users;
  }

  createUser({ name, email, password, role, department, academicYear, studentId, specialization, phone }) {
    if (this.findUserByEmail(email)) {
      throw new Error('An account with this email already exists.');
    }

    if (!['admin', 'doctor', 'student'].includes(role)) {
      throw new Error('Invalid user role.');
    }

    const { hash, salt } = hashPassword(password);
    const prefix = role === 'admin' ? 'usr_admin' : role === 'doctor' ? 'usr_doc' : 'usr_stu';
    const newUser = {
      id: generateId(prefix),
      name: name.trim(),
      email: email.trim().toLowerCase(),
      passwordHash: hash,
      salt: salt,
      role: role,
      department: department || '',
      academicYear: academicYear || '',
      studentId: studentId || '',
      specialization: specialization || '',
      phone: phone || '',
      status: 'active',
      createdAt: new Date().toISOString()
    };

    this.data.users.push(newUser);
    this.save();
    return this.sanitizeUser(newUser);
  }

  updateUser(id, updates) {
    const user = this.findUserById(id);
    if (!user) {
      throw new Error('User not found.');
    }

    if (updates.email && updates.email.toLowerCase() !== user.email.toLowerCase()) {
      const existing = this.findUserByEmail(updates.email);
      if (existing && existing.id !== id) {
        throw new Error('Email is already taken by another account.');
      }
      user.email = updates.email.trim().toLowerCase();
    }

    if (updates.name) user.name = updates.name.trim();
    if (updates.department !== undefined) user.department = updates.department;
    if (updates.academicYear !== undefined) user.academicYear = updates.academicYear;
    if (updates.studentId !== undefined) user.studentId = updates.studentId;
    if (updates.specialization !== undefined) user.specialization = updates.specialization;
    if (updates.phone !== undefined) user.phone = updates.phone;
    if (updates.status !== undefined) user.status = updates.status;

    if (updates.password && updates.password.trim().length > 0) {
      const { hash, salt } = hashPassword(updates.password);
      user.passwordHash = hash;
      user.salt = salt;
    }

    user.updatedAt = new Date().toISOString();
    this.save();
    return this.sanitizeUser(user);
  }

  deleteUser(id) {
    const index = this.data.users.findIndex(u => u.id === id);
    if (index === -1) {
      throw new Error('User not found.');
    }
    const user = this.data.users[index];
    if (user.role === 'admin' && this.data.users.filter(u => u.role === 'admin').length <= 1) {
      throw new Error('Cannot delete the last administrator account.');
    }
    this.data.users.splice(index, 1);
    this.save();
    return true;
  }

  sanitizeUser(user) {
    if (!user) return null;
    const { passwordHash, salt, ...safeUser } = user;
    return safeUser;
  }

  // --- Course Operations ---
  getAllCourses() {
    return this.data.courses;
  }

  findCourseById(id) {
    return this.data.courses.find(c => c.id === id);
  }

  createCourse({ title, code, description, department, academicYear, doctorId, doctorName, imageUrl, tags }) {
    const newCourse = {
      id: generateId('crs'),
      title: title.trim(),
      code: code || '',
      description: description || '',
      department: department || 'General',
      academicYear: academicYear || 'First year',
      tags: tags || [academicYear || 'First year'],
      doctorId: doctorId || '',
      doctorName: doctorName || '',
      imageUrl: imageUrl || '/images/course_default.jpg',
      createdAt: new Date().toISOString()
    };
    this.data.courses.push(newCourse);
    this.save();
    return newCourse;
  }

  updateCourse(id, updates) {
    const course = this.findCourseById(id);
    if (!course) throw new Error('Course not found.');
    Object.assign(course, updates, { updatedAt: new Date().toISOString() });
    this.save();
    return course;
  }

  deleteCourse(id) {
    const index = this.data.courses.findIndex(c => c.id === id);
    if (index === -1) throw new Error('Course not found.');
    this.data.courses.splice(index, 1);
    // Also remove related lectures
    this.data.lectures = this.data.lectures.filter(l => l.courseId !== id);
    this.save();
    return true;
  }

  // --- Lecture Operations ---
  getAllLectures(filterDoctorId = null) {
    if (filterDoctorId) {
      return this.data.lectures.filter(l => l.doctorId === filterDoctorId);
    }
    return this.data.lectures;
  }

  findLectureById(id) {
    return this.data.lectures.find(l => l.id === id);
  }

  getLecturesByCourse(courseId) {
    return this.data.lectures.filter(l => l.courseId === courseId);
  }

  createLecture({ courseId, courseTitle, doctorId, doctorName, title, description, department, academicYear, materials }) {
    const newLecture = {
      id: generateId('lec'),
      courseId: courseId || '',
      courseTitle: courseTitle || 'General Course',
      doctorId: doctorId,
      doctorName: doctorName,
      title: title.trim(),
      description: description || '',
      department: department || 'General',
      academicYear: academicYear || 'First year',
      materials: materials || [],
      createdAt: new Date().toISOString()
    };
    this.data.lectures.unshift(newLecture);
    this.save();
    return newLecture;
  }

  updateLecture(id, updates) {
    const lecture = this.findLectureById(id);
    if (!lecture) throw new Error('Lecture not found.');

    if (updates.title) lecture.title = updates.title.trim();
    if (updates.description !== undefined) lecture.description = updates.description;
    if (updates.courseId !== undefined) lecture.courseId = updates.courseId;
    if (updates.courseTitle !== undefined) lecture.courseTitle = updates.courseTitle;
    if (updates.department !== undefined) lecture.department = updates.department;
    if (updates.academicYear !== undefined) lecture.academicYear = updates.academicYear;
    if (updates.materials !== undefined) lecture.materials = updates.materials;

    lecture.updatedAt = new Date().toISOString();
    this.save();
    return lecture;
  }

  deleteLecture(id) {
    const index = this.data.lectures.findIndex(l => l.id === id);
    if (index === -1) throw new Error('Lecture not found.');
    this.data.lectures.splice(index, 1);
    this.save();
    return true;
  }

  // --- Materials & File downloads ---
  findMaterialById(materialId) {
    for (const lecture of this.data.lectures) {
      if (lecture.materials) {
        const mat = lecture.materials.find(m => m.id === materialId);
        if (mat) {
          return { material: mat, lecture };
        }
      }
    }
    return null;
  }

  // --- Site Content & Contact ---
  getSiteContent() {
    return this.data.siteContent;
  }

  updateSiteContent(updates) {
    this.data.siteContent = { ...this.data.siteContent, ...updates };
    this.save();
    return this.data.siteContent;
  }

  addContactMessage({ name, phone, email, company, subject, question }) {
    const msg = {
      id: generateId('msg'),
      name: name.trim(),
      phone: phone || '',
      email: email.trim(),
      company: company || '',
      subject: subject.trim(),
      question: question.trim(),
      status: 'new',
      createdAt: new Date().toISOString()
    };
    this.data.contactMessages.unshift(msg);
    this.save();
    return msg;
  }

  getContactMessages() {
    return this.data.contactMessages;
  }

  // Statistics helper
  getStatistics() {
    const students = this.data.users.filter(u => u.role === 'student');
    const doctors = this.data.users.filter(u => u.role === 'doctor');
    const totalLectures = this.data.lectures.length;
    const totalCourses = this.data.courses.length;

    let totalMaterials = 0;
    this.data.lectures.forEach(l => {
      if (l.materials) totalMaterials += l.materials.length;
    });

    return {
      totalStudents: students.length,
      totalDoctors: doctors.length,
      totalLectures: totalLectures,
      totalCourses: totalCourses,
      totalMaterials: totalMaterials,
      totalMessages: this.data.contactMessages.length
    };
  }
}

module.exports = {
  db: new Database(),
  hashPassword,
  verifyPassword,
  generateId
};
