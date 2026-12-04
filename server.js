require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const path = require('path');

const app = express();
app.set('trust proxy', 1);
app.use(helmet());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (req, res) => res.json({ ok: true }));
const swaggerUi = require('swagger-ui-express');
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(require('./docs/openapi.json')));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/venues', require('./routes/venues'));
app.use('/api/exams', require('./routes/exams'));
app.use('/api/exams', require('./routes/assign'));
app.use('/api/assignments', require('./routes/assignments'));
app.use('/api/availability', require('./routes/availability'));
app.use('/api/reports', require('./routes/reports'));

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  app.listen(PORT, () => console.log(`Running on port ${PORT}`));
}
module.exports = app;
