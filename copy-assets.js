const fs = require('fs');
const path = require('path');

const srcDir = 'C:\\Users\\venom\\.gemini\\antigravity-ide\\brain\\6ad4ac5d-e89d-4759-a9d8-bef0233e7ec0';
const destDir = path.join(__dirname, 'public', 'images');

if (!fs.existsSync(destDir)) {
  fs.mkdirSync(destDir, { recursive: true });
}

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
  const files = fs.readdirSync(srcDir);
  for (const [prefix, targetName] of Object.entries(mapping)) {
    const found = files.find(f => f.startsWith(prefix) && f.endsWith('.jpg'));
    if (found) {
      fs.copyFileSync(path.join(srcDir, found), path.join(destDir, targetName));
      console.log(`Copied ${found} -> ${targetName}`);
    } else {
      console.warn(`Could not find ${prefix} in ${srcDir}`);
    }
  }
} catch (err) {
  console.error('Copy assets error:', err);
}
