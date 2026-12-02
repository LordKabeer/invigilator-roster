require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./db');

if (!process.env.DEMO_ADMIN_PASSWORD || !process.env.DEMO_INVIGILATOR_PASSWORD) {
  console.error('Set DEMO_ADMIN_PASSWORD and DEMO_INVIGILATOR_PASSWORD in .env');
  process.exit(1);
}

db.prepare('INSERT OR IGNORE INTO departments (name) VALUES (?)').run('Computer Science');
const deptId = db.prepare('SELECT id FROM departments WHERE name = ?').get('Computer Science').id;

const addUser = db.prepare(`INSERT OR IGNORE INTO users
  (full_name, email, password_hash, role, department_id) VALUES (?, ?, ?, ?, ?)`);
addUser.run('Exam Officer', 'admin@demo.com',
  bcrypt.hashSync(process.env.DEMO_ADMIN_PASSWORD, 10), 'admin', deptId);
addUser.run('Demo Invigilator', 'invigilator@demo.com',
  bcrypt.hashSync(process.env.DEMO_INVIGILATOR_PASSWORD, 10), 'invigilator', deptId);
const invHash = bcrypt.hashSync(process.env.DEMO_INVIGILATOR_PASSWORD, 10);
[['Aisha Bello', 'inv1@demo.com'],
 ['Musa Ibrahim', 'inv2@demo.com'],
 ['Hauwa Sani', 'inv3@demo.com']
].forEach(([n, e]) => addUser.run(n, e, invHash, 'invigilator', deptId));

const addVenue = db.prepare('INSERT OR IGNORE INTO venues (name, capacity, location) VALUES (?, ?, ?)');
addVenue.run('Main Hall', 300, 'Main Campus');
addVenue.run('Lecture Theatre 1', 150, 'Science Block');
addVenue.run('Room 101', 60, 'Computer Science Dept');

console.log('Seeded.');