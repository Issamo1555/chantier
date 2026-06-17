const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({ origin: process.env.FRONTEND_URL || '*' }));
app.use(express.json({ limit: '30mb' }));

// Routes
app.use('/api/auth',          require('./routes/auth'));
app.use('/api/dashboard',     require('./routes/dashboard'));
app.use('/api/villas',        require('./routes/villas'));
app.use('/api/avancement',    require('./routes/avancement'));
app.use('/api/problemes',     require('./routes/problemes'));
app.use('/api/utilisateurs',  require('./routes/utilisateurs'));
app.use('/api/planning',      require('./routes/planning'));
app.use('/api/types-travaux', require('./routes/types-travaux'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', env: process.env.NODE_ENV, date: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`✅ Serveur démarré sur le port ${PORT}`);
  console.log(`📡 API disponible: http://localhost:${PORT}/api`);
});
