const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');
const crypto = require('crypto');
const { db, verifyPassword, hashPassword, generateId } = require('./database');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

// Ensure uploads folder exists
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Ensure public/images folder exists and copy generated images if available
const IMAGES_DIR = path.join(PUBLIC_DIR, 'images');
if (!fs.existsSync(IMAGES_DIR)) {
  fs.mkdirSync(IMAGES_DIR, { recursive: true });
}

// Automatic asset copier from artifact dir if available
function copyArtifactImages() {
  const artifactDir = 'C:\\Users\\venom\\.gemini\\antigravity-ide\\brain\\6ad4ac5d-e89d-4759-a9d8-bef0233e7ec0';
  const mapping = {
    'hero_education_banner': 'hero_education_banner.jpg',
    'course_english': 'course_english.jpg',
    'course_business': 'course_business.jpg',
    'course_accounting': 'course_accounting.jpg',
    'course_management': 'course_management.jpg',
    'course_economics': 'course_economics.jpg',
    'course_math': 'course_math.jpg'
  };

  try {
    if (fs.existsSync(artifactDir)) {
      const files = fs.readdirSync(artifactDir);
      for (const [prefix, targetName] of Object.entries(mapping)) {
        const destPath = path.join(IMAGES_DIR, targetName);
        if (!fs.existsSync(destPath)) {
          const found = files.find(f => f.startsWith(prefix) && f.endsWith('.jpg'));
          if (found) {
            fs.copyFileSync(path.join(artifactDir, found), destPath);
          }
        }
      }
    }
  } catch (e) {
    // Silent ignore if path is inaccessible
  }
}
copyArtifactImages();

// MIME Types
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.doc': 'application/msword',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.zip': 'application/zip'
};

// Simple In-Memory / Signed Token Session Store
const sessions = new Map();
const JWT_SECRET = 'edu_modern_learning_secret_key_2026';

function createToken(user) {
  const payload = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department,
    academicYear: user.academicYear,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7 // 7 days
  };
  const str = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(str).digest('base64url');
  const token = `${str}.${signature}`;
  sessions.set(token, payload);
  return token;
}

function verifyToken(token) {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [str, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', JWT_SECRET).update(str).digest('base64url');
  if (sig !== expectedSig) return null;

  try {
    const payload = JSON.parse(Buffer.from(str, 'base64url').toString('utf8'));
    if (payload.exp && Date.now() > payload.exp) {
      sessions.delete(token);
      return null;
    }
    return payload;
  } catch (e) {
    return null;
  }
}

// Request Helper: Parse Cookies
function parseCookies(req) {
  const list = {};
  const rc = req.headers.cookie;
  if (rc) {
    rc.split(';').forEach(cookie => {
      const parts = cookie.split('=');
      list[parts.shift().trim()] = decodeURI(parts.join('='));
    });
  }
  return list;
}

// Request Helper: Get Auth User
function getAuthUser(req) {
  const authHeader = req.headers.authorization;
  let token = null;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  } else {
    const cookies = parseCookies(req);
    token = cookies.auth_token;
  }

  if (!token) return null;
  const decoded = verifyToken(token);
  if (!decoded) return null;

  const user = db.findUserById(decoded.id);
  if (!user || user.status === 'inactive') return null;
  return db.sanitizeUser(user);
}

// Helper: Parse JSON Body
function parseJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 50 * 1024 * 1024) { // 50MB max
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      try {
        if (!body.trim()) return resolve({});
        resolve(JSON.parse(body));
      } catch (e) {
        reject(new Error('Invalid JSON format'));
      }
    });
    req.on('error', reject);
  });
}

// Helper: Parse Multipart Body or Form Data
function parseMultipartBody(req) {
  return new Promise((resolve, reject) => {
    const contentType = req.headers['content-type'] || '';
    if (!contentType.includes('multipart/form-data')) {
      return parseJsonBody(req).then(data => resolve({ fields: data, files: [] })).catch(reject);
    }

    const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
    if (!boundaryMatch) {
      return reject(new Error('Missing boundary in multipart request'));
    }
    const boundary = boundaryMatch[1] || boundaryMatch[2];

    const chunks = [];
    req.on('data', chunk => chunks.push(chunk));
    req.on('end', () => {
      try {
        const buffer = Buffer.concat(chunks);
        const parts = splitBuffer(buffer, Buffer.from(`--${boundary}`));
        const fields = {};
        const files = [];

        for (const part of parts) {
          if (part.length === 0 || part.toString().trim() === '--') continue;

          const headerEnd = part.indexOf(Buffer.from('\r\n\r\n'));
          if (headerEnd === -1) continue;

          const headerStr = part.slice(0, headerEnd).toString('utf8');
          let body = part.slice(headerEnd + 4);
          if (body.slice(-2).toString() === '\r\n') {
            body = body.slice(0, -2);
          }

          const dispMatch = headerStr.match(/Content-Disposition: form-data; name="([^"]+)"(?:; filename="([^"]+)")?/i);
          if (!dispMatch) continue;

          const fieldName = dispMatch[1];
          const filename = dispMatch[2];

          if (filename) {
            const typeMatch = headerStr.match(/Content-Type: ([^\r\n]+)/i);
            const mimeType = typeMatch ? typeMatch[1].trim() : 'application/octet-stream';

            // Generate clean storage filename
            const ext = path.extname(filename) || '';
            const safeName = `file_${Date.now()}_${Math.random().toString(36).substr(2, 6)}${ext}`;
            const targetPath = path.join(UPLOADS_DIR, safeName);
            fs.writeFileSync(targetPath, body);

            files.push({
              fieldName,
              originalName: filename,
              fileName: safeName,
              mimeType,
              size: body.length,
              filePath: path.relative(__dirname, targetPath).replace(/\\/g, '/')
            });
          } else {
            fields[fieldName] = body.toString('utf8');
          }
        }

        resolve({ fields, files });
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function splitBuffer(buf, delimiter) {
  const parts = [];
  let start = 0;
  let index;
  while ((index = buf.indexOf(delimiter, start)) !== -1) {
    if (index > start) {
      parts.push(buf.slice(start, index));
    }
    start = index + delimiter.length;
  }
  if (start < buf.length) {
    parts.push(buf.slice(start));
  }
  return parts;
}

// Response Helpers
function sendJson(res, statusCode, data, headers = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    ...headers
  });
  res.end(JSON.stringify(data));
}

function sendError(res, statusCode, message) {
  sendJson(res, statusCode, { error: message });
}

// Static File Server
function serveStaticFile(req, res, filePath) {
  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      return sendError(res, 404, 'File Not Found');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stats.size,
      'Cache-Control': 'public, max-age=3600'
    });

    const stream = fs.createReadStream(filePath);
    stream.pipe(res);
  });
}

// HTTP Server
const server = http.createServer(async (req, res) => {
  // CORS Preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, Cookie'
    });
    return res.end();
  }

  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const user = getAuthUser(req);

  // ==========================================
  // API ROUTES
  // ==========================================

  // --- 1. Authentication ---
  if (pathname === '/api/auth/login' && req.method === 'POST') {
    try {
      const { email, password } = await parseJsonBody(req);
      if (!email || !password) {
        return sendError(res, 400, 'Please provide both email and password.');
      }

      const foundUser = db.findUserByEmail(email);
      if (!foundUser) {
        return sendError(res, 401, 'Invalid email or password.');
      }

      const isValid = verifyPassword(password, foundUser.passwordHash, foundUser.salt);
      if (!isValid) {
        return sendError(res, 401, 'Invalid email or password.');
      }

      if (foundUser.status === 'inactive') {
        return sendError(res, 403, 'Your account is deactivated. Please contact the administrator.');
      }

      const token = createToken(foundUser);
      const safeUser = db.sanitizeUser(foundUser);

      // Set auth cookie
      const cookieHeader = `auth_token=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 7}`;
      return sendJson(res, 200, {
        success: true,
        user: safeUser,
        token: token,
        message: 'Login successful'
      }, { 'Set-Cookie': cookieHeader });
    } catch (e) {
      return sendError(res, 500, e.message);
    }
  }

  if (pathname === '/api/auth/logout' && req.method === 'POST') {
    const cookieHeader = `auth_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
    return sendJson(res, 200, { success: true, message: 'Logged out successfully' }, { 'Set-Cookie': cookieHeader });
  }

  if (pathname === '/api/auth/me' && req.method === 'GET') {
    if (!user) {
      return sendJson(res, 200, { authenticated: false, user: null });
    }
    return sendJson(res, 200, { authenticated: true, user });
  }

  // --- 2. Public / General Data ---
  if (pathname === '/api/site-content' && req.method === 'GET') {
    return sendJson(res, 200, db.getSiteContent());
  }

  if (pathname === '/api/courses' && req.method === 'GET') {
    let courses = db.getAllCourses();
    const { department, year, search } = parsedUrl.query;

    if (department && department !== 'All') {
      courses = courses.filter(c => c.department.toLowerCase().includes(department.toLowerCase()));
    }
    if (year && year !== 'All') {
      courses = courses.filter(c => (c.academicYear && c.academicYear.toLowerCase().includes(year.toLowerCase())) ||
        (c.tags && c.tags.some(t => t.toLowerCase().includes(year.toLowerCase()))));
    }
    if (search) {
      const q = search.toLowerCase();
      courses = courses.filter(c => c.title.toLowerCase().includes(q) || (c.description && c.description.toLowerCase().includes(q)));
    }

    return sendJson(res, 200, courses);
  }

  if (pathname.startsWith('/api/courses/') && req.method === 'GET') {
    const courseId = pathname.replace('/api/courses/', '');
    const course = db.findCourseById(courseId);
    if (!course) {
      return sendError(res, 404, 'Course not found.');
    }
    const lectures = db.getLecturesByCourse(courseId);
    return sendJson(res, 200, { ...course, lectures });
  }

  if (pathname === '/api/lectures' && req.method === 'GET') {
    const { courseId, doctorId } = parsedUrl.query;
    let lectures = db.getAllLectures(doctorId || null);
    if (courseId) {
      lectures = lectures.filter(l => l.courseId === courseId);
    }
    return sendJson(res, 200, lectures);
  }

  if (pathname.startsWith('/api/lectures/') && !pathname.includes('/download/') && req.method === 'GET') {
    const lectureId = pathname.replace('/api/lectures/', '');
    const lecture = db.findLectureById(lectureId);
    if (!lecture) {
      return sendError(res, 404, 'Lecture not found.');
    }
    return sendJson(res, 200, lecture);
  }

  // --- Contact Form Submission ---
  if (pathname === '/api/contact' && req.method === 'POST') {
    try {
      const body = await parseJsonBody(req);
      if (!body.name || !body.email || !body.subject || !body.question) {
        return sendError(res, 400, 'Please fill in all required fields.');
      }
      const msg = db.addContactMessage(body);
      return sendJson(res, 200, { success: true, message: 'Message sent successfully!', id: msg.id });
    } catch (e) {
      return sendError(res, 500, e.message);
    }
  }

  // --- Protected Lecture Material Download ---
  if (pathname.startsWith('/api/lectures/download/') && req.method === 'GET') {
    // Role & Login check: Admin, Doctor, or Student only!
    if (!user) {
      return sendError(res, 401, 'Unauthorized: You must be logged in as a Student, Doctor, or Admin to download lecture materials.');
    }

    const materialId = pathname.replace('/api/lectures/download/', '');
    const matInfo = db.findMaterialById(materialId);
    if (!matInfo) {
      return sendError(res, 404, 'Requested lecture material not found.');
    }

    const { material } = matInfo;
    const fullPath = path.isAbsolute(material.filePath)
      ? material.filePath
      : path.join(__dirname, material.filePath);

    if (!fs.existsSync(fullPath)) {
      return sendError(res, 404, 'File not found on server storage.');
    }

    const stat = fs.statSync(fullPath);
    const mimeType = material.fileType || MIME_TYPES[path.extname(material.originalName)] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': mimeType,
      'Content-Length': stat.size,
      'Content-Disposition': `attachment; filename="${encodeURIComponent(material.originalName)}"`
    });

    const readStream = fs.createReadStream(fullPath);
    return readStream.pipe(res);
  }

  // ==========================================
  // DOCTOR / INSTRUCTOR PROTECTED ROUTES
  // ==========================================
  if (pathname.startsWith('/api/doctor/')) {
    if (!user || (user.role !== 'doctor' && user.role !== 'admin')) {
      return sendError(res, 403, 'Forbidden: Doctor or Admin access required.');
    }

    // Get doctor's own lectures
    if (pathname === '/api/doctor/lectures' && req.method === 'GET') {
      const lectures = user.role === 'admin' ? db.getAllLectures() : db.getAllLectures(user.id);
      return sendJson(res, 200, lectures);
    }

    // Add new lecture with files
    if (pathname === '/api/doctor/lectures' && req.method === 'POST') {
      try {
        const { fields, files } = await parseMultipartBody(req);
        if (!fields.title) {
          return sendError(res, 400, 'Lecture title is required.');
        }

        const course = fields.courseId ? db.findCourseById(fields.courseId) : null;
        const courseTitle = course ? course.title : (fields.courseTitle || 'General Course');

        // Form materials list from uploaded files
        const materials = files.map(f => ({
          id: generateId('mat'),
          originalName: f.originalName,
          fileName: f.fileName,
          fileType: f.mimeType,
          size: f.size,
          filePath: f.filePath,
          uploadedAt: new Date().toISOString()
        }));

        const lecture = db.createLecture({
          courseId: fields.courseId || '',
          courseTitle: courseTitle,
          doctorId: user.id,
          doctorName: user.name,
          title: fields.title,
          description: fields.description || '',
          department: fields.department || user.department || 'Commerce',
          academicYear: fields.academicYear || 'First year',
          materials: materials
        });

        return sendJson(res, 201, { success: true, lecture });
      } catch (e) {
        return sendError(res, 500, e.message);
      }
    }

    // Update lecture
    if (pathname.startsWith('/api/doctor/lectures/') && req.method === 'PUT') {
      try {
        const lectureId = pathname.replace('/api/doctor/lectures/', '');
        const existing = db.findLectureById(lectureId);
        if (!existing) return sendError(res, 404, 'Lecture not found.');

        // Isolation check: Doctors cannot edit other doctors' lectures
        if (user.role !== 'admin' && existing.doctorId !== user.id) {
          return sendError(res, 403, 'Forbidden: You can only edit your own lectures.');
        }

        const updates = await parseJsonBody(req);
        const updated = db.updateLecture(lectureId, updates);
        return sendJson(res, 200, { success: true, lecture: updated });
      } catch (e) {
        return sendError(res, 500, e.message);
      }
    }

    // Delete lecture
    if (pathname.startsWith('/api/doctor/lectures/') && req.method === 'DELETE') {
      try {
        const lectureId = pathname.replace('/api/doctor/lectures/', '');
        const existing = db.findLectureById(lectureId);
        if (!existing) return sendError(res, 404, 'Lecture not found.');

        // Isolation check: Doctors cannot delete other doctors' lectures
        if (user.role !== 'admin' && existing.doctorId !== user.id) {
          return sendError(res, 403, 'Forbidden: You can only delete your own lectures.');
        }

        db.deleteLecture(lectureId);
        return sendJson(res, 200, { success: true, message: 'Lecture deleted.' });
      } catch (e) {
        return sendError(res, 500, e.message);
      }
    }
  }

  // ==========================================
  // ADMIN PROTECTED ROUTES
  // ==========================================
  if (pathname.startsWith('/api/admin/')) {
    if (!user || user.role !== 'admin') {
      return sendError(res, 403, 'Forbidden: Administrator access required.');
    }

    // Dashboard Statistics
    if (pathname === '/api/admin/stats' && req.method === 'GET') {
      return sendJson(res, 200, db.getStatistics());
    }

    // User Management: List users
    if (pathname === '/api/admin/users' && req.method === 'GET') {
      const { role } = parsedUrl.query;
      const users = db.getAllUsers(role || null).map(u => db.sanitizeUser(u));
      return sendJson(res, 200, users);
    }

    // User Management: Create Student or Doctor (Only Admin can create accounts)
    if (pathname === '/api/admin/users' && req.method === 'POST') {
      try {
        const body = await parseJsonBody(req);
        if (!body.name || !body.email || !body.password || !body.role) {
          return sendError(res, 400, 'Name, email, password, and role are required.');
        }

        if (body.role !== 'student' && body.role !== 'doctor') {
          return sendError(res, 400, 'Admin can create student or doctor accounts only.');
        }

        const newUser = db.createUser(body);
        return sendJson(res, 201, { success: true, user: newUser });
      } catch (e) {
        return sendError(res, 400, e.message);
      }
    }

    // User Management: Update user
    if (pathname.startsWith('/api/admin/users/') && req.method === 'PUT') {
      try {
        const userId = pathname.replace('/api/admin/users/', '');
        const updates = await parseJsonBody(req);
        const updated = db.updateUser(userId, updates);
        return sendJson(res, 200, { success: true, user: updated });
      } catch (e) {
        return sendError(res, 400, e.message);
      }
    }

    // User Management: Delete user
    if (pathname.startsWith('/api/admin/users/') && req.method === 'DELETE') {
      try {
        const userId = pathname.replace('/api/admin/users/', '');
        db.deleteUser(userId);
        return sendJson(res, 200, { success: true, message: 'User deleted.' });
      } catch (e) {
        return sendError(res, 400, e.message);
      }
    }

    // Lecture Management: View all
    if (pathname === '/api/admin/lectures' && req.method === 'GET') {
      return sendJson(res, 200, db.getAllLectures());
    }

    // Lecture Management: Edit any
    if (pathname.startsWith('/api/admin/lectures/') && req.method === 'PUT') {
      try {
        const lectureId = pathname.replace('/api/admin/lectures/', '');
        const updates = await parseJsonBody(req);
        const updated = db.updateLecture(lectureId, updates);
        return sendJson(res, 200, { success: true, lecture: updated });
      } catch (e) {
        return sendError(res, 400, e.message);
      }
    }

    // Lecture Management: Delete any
    if (pathname.startsWith('/api/admin/lectures/') && req.method === 'DELETE') {
      try {
        const lectureId = pathname.replace('/api/admin/lectures/', '');
        db.deleteLecture(lectureId);
        return sendJson(res, 200, { success: true, message: 'Lecture deleted.' });
      } catch (e) {
        return sendError(res, 400, e.message);
      }
    }

    // Course Management: Create course
    if (pathname === '/api/admin/courses' && req.method === 'POST') {
      try {
        const body = await parseJsonBody(req);
        if (!body.title) return sendError(res, 400, 'Course title is required.');
        const course = db.createCourse(body);
        return sendJson(res, 201, { success: true, course });
      } catch (e) {
        return sendError(res, 400, e.message);
      }
    }

    // Course Management: Update course
    if (pathname.startsWith('/api/admin/courses/') && req.method === 'PUT') {
      try {
        const courseId = pathname.replace('/api/admin/courses/', '');
        const updates = await parseJsonBody(req);
        const updated = db.updateCourse(courseId, updates);
        return sendJson(res, 200, { success: true, course: updated });
      } catch (e) {
        return sendError(res, 400, e.message);
      }
    }

    // Course Management: Delete course
    if (pathname.startsWith('/api/admin/courses/') && req.method === 'DELETE') {
      try {
        const courseId = pathname.replace('/api/admin/courses/', '');
        db.deleteCourse(courseId);
        return sendJson(res, 200, { success: true, message: 'Course deleted.' });
      } catch (e) {
        return sendError(res, 400, e.message);
      }
    }

    // Content Management: Update website content
    if (pathname === '/api/admin/site-content' && req.method === 'PUT') {
      try {
        const updates = await parseJsonBody(req);
        const updated = db.updateSiteContent(updates);
        return sendJson(res, 200, { success: true, siteContent: updated });
      } catch (e) {
        return sendError(res, 400, e.message);
      }
    }

    // Contact Messages
    if (pathname === '/api/admin/messages' && req.method === 'GET') {
      return sendJson(res, 200, db.getContactMessages());
    }
  }

  // ==========================================
  // FRONTEND PAGE ROUTING (Clean URLs)
  // ==========================================
  if (pathname === '/' || pathname === '/index.html') {
    return serveStaticFile(req, res, path.join(PUBLIC_DIR, 'index.html'));
  }
  if (pathname === '/slides' || pathname === '/slides.html') {
    return serveStaticFile(req, res, path.join(PUBLIC_DIR, 'slides.html'));
  }
  if (pathname.startsWith('/slides/') || pathname === '/slide-detail.html') {
    return serveStaticFile(req, res, path.join(PUBLIC_DIR, 'slide-detail.html'));
  }
  if (pathname === '/about-us' || pathname === '/about' || pathname === '/about.html') {
    return serveStaticFile(req, res, path.join(PUBLIC_DIR, 'about.html'));
  }
  if (pathname === '/contactus' || pathname === '/contact' || pathname === '/contact.html') {
    return serveStaticFile(req, res, path.join(PUBLIC_DIR, 'contact.html'));
  }
  if (pathname === '/web/login' || pathname === '/login' || pathname === '/login.html') {
    return serveStaticFile(req, res, path.join(PUBLIC_DIR, 'login.html'));
  }
  if (pathname === '/admin' || pathname === '/admin.html') {
    return serveStaticFile(req, res, path.join(PUBLIC_DIR, 'admin.html'));
  }
  if (pathname === '/doctor' || pathname === '/doctor.html') {
    return serveStaticFile(req, res, path.join(PUBLIC_DIR, 'doctor.html'));
  }
  if (pathname === '/student' || pathname === '/student.html') {
    return serveStaticFile(req, res, path.join(PUBLIC_DIR, 'student.html'));
  }

  // Static Assets Fallback (css, js, images, etc.)
  const safePath = path.normalize(path.join(PUBLIC_DIR, pathname));
  if (safePath.startsWith(PUBLIC_DIR) && fs.existsSync(safePath) && fs.statSync(safePath).isFile()) {
    return serveStaticFile(req, res, safePath);
  }

  // 404 Handler
  return sendError(res, 404, 'Page or Resource Not Found');
});

// Start listening
server.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`Edu-Modern Learning Skills server running on:`);
  console.log(`http://localhost:${PORT}`);
  console.log(`====================================================`);
  console.log(`Demo Credentials:`);
  console.log(`Admin:   admin@mlt.com        / admin123`);
  console.log(`Doctor:  dr.malak@mlt.com     / doctor123`);
  console.log(`Doctor:  dr.tarek@mlt.com     / doctor123`);
  console.log(`Student: student.ahmed@mlt.com/ student123`);
  console.log(`Student: student.sara@mlt.com / student123`);
  console.log(`====================================================`);
});
