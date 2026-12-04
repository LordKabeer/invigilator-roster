process.env.JWT_SECRET = 'test-secret';
process.env.DB_PATH = './db/test.db';

const request = require('supertest');
const bcrypt = require('bcryptjs');
const db = require('../db/db');
const app = require('../server');

let admin, inv;

async function login(email) {
  const r = await request(app).post('/api/auth/login')
    .send({ email, password: 'Password1' });
  return r.body.token;
}

beforeAll(async () => {
  db.exec(`DELETE FROM assignments; DELETE FROM availability;
           DELETE FROM exams; DELETE FROM venues; DELETE FROM users;`);
  const add = db.prepare(
    'INSERT INTO users (full_name, email, password_hash, role) VALUES (?,?,?,?)');
  const h = bcrypt.hashSync('Password1', 4);
  add.run('Test Admin', 'admin@test.com', h, 'admin');
  add.run('Test Inv', 'inv@test.com', h, 'invigilator');
  admin = await login('admin@test.com');
  inv = await login('inv@test.com');
});

afterAll(() => db.close());

const auth = t => ({ Authorization: 'Bearer ' + t });

test('login with a wrong password returns 401', async () => {
  const r = await request(app).post('/api/auth/login')
    .send({ email: 'admin@test.com', password: 'wrongpass1' });
  expect(r.status).toBe(401);
});

test('login with an invalid email returns 400', async () => {
  const r = await request(app).post('/api/auth/login')
    .send({ email: 'notanemail', password: '123456' });
  expect(r.status).toBe(400);
});

test('venues without a token returns 401', async () => {
  expect((await request(app).get('/api/venues')).status).toBe(401);
});

test('invigilator cannot create a venue (403)', async () => {
  const r = await request(app).post('/api/venues').set(auth(inv))
    .send({ name: 'X', capacity: 10 });
  expect(r.status).toBe(403);
});

let hallId;
test('admin can create a venue (201)', async () => {
  const r = await request(app).post('/api/venues').set(auth(admin))
    .send({ name: 'Hall', capacity: 300, location: 'Main' });
  expect(r.status).toBe(201);
  hallId = r.body.id;
});

test('venue too small for the exam returns 409', async () => {
  const small = await request(app).post('/api/venues').set(auth(admin))
    .send({ name: 'Small', capacity: 20 });
  const r = await request(app).post('/api/exams').set(auth(admin)).send({
    course_code: 'CSC4306', exam_date: '2026-12-10', start_time: '09:00',
    end_time: '11:00', student_count: 100, venue_id: small.body.id });
  expect(r.status).toBe(409);
});

test('overlapping exam in the same venue returns 409', async () => {
  const exam = { course_code: 'CSC4306', exam_date: '2026-12-11',
    start_time: '09:00', end_time: '11:00', student_count: 100, venue_id: hallId };
  expect((await request(app).post('/api/exams').set(auth(admin)).send(exam)).status).toBe(201);
  const r = await request(app).post('/api/exams').set(auth(admin))
    .send({ ...exam, course_code: 'CSC4301', start_time: '10:00', end_time: '12:00' });
  expect(r.status).toBe(409);
});

test('auto-assign picks the invigilator and respects the ratio', async () => {
  const e = await request(app).post('/api/exams').set(auth(admin)).send({
    course_code: 'CSC4310', exam_date: '2026-12-12', start_time: '09:00',
    end_time: '11:00', student_count: 30, venue_id: hallId });
  const r = await request(app).post(`/api/exams/${e.body.id}/auto-assign`).set(auth(admin));
  expect(r.status).toBe(201);
  expect(r.body.needed).toBe(1);
  expect(r.body.assigned).toHaveLength(1);
});