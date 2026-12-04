# Security Review

## Passwords (C3)
- File: db/seed.js and routes/auth.js
- Passwords are hashed with: 
- Where plain passwords are never stored: 

## SQL injection (C5)
- Files checked: routes/venues.js, routes/exams.js, routes/assign.js
- Queries use `?` placeholders: yes / no
- Any query that joins user text into the SQL: 

## XSS (C5)
- Files checked: public/js/admin.js, public/js/duties.js
- User text is shown with textContent (not innerHTML): yes / no

## Secrets (C5)
- .env is listed in .gitignore: yes / no
- .env.example has only placeholder values: yes / no
- JWT_SECRET is read from: 

## Access control
- requireAuth is used in: 
- requireRole('admin') protects: 
- Invigilators can only change their own duties because: 

## Other protections
- helmet: 
- Rate limiting on login: 
- Input validation with express-validator in: 

## Problems found
1. 
