# Security Review by Umma Tasiu Bako

- Passwords are scrambled (hashed) with bcrypt, never saved as plain text.
- Login allows only 20 tries per 15 minutes, so nobody can keep guessing passwords.
- Database queries use "?" placeholders, which stops SQL injection.
- Pages show user text with textContent, which stops XSS.
- The .env file with our secrets is not on GitHub.
