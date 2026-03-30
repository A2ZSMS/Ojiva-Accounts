require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRoutes         = require('./routes/auth');
const userRoutes         = require('./routes/users');
const customerRoutes     = require('./routes/customers');
const financialRoutes    = require('./routes/financial');
const onboardingRoutes   = require('./routes/onboarding');
const migrationRoutes    = require('./routes/migration');
const alertRoutes        = require('./routes/alerts');
const reportRoutes       = require('./routes/reports');
const vendorRoutes       = require('./routes/vendors');
const requestRoutes      = require('./routes/onboardingRequests');
const dashboardRoutes    = require('./routes/dashboard');

const app = express();

app.use(cors({ origin: process.env.FRONTEND_URL || '*', credentials: true }));
app.use(express.json());

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok', app: 'Ojiva Dashboard API' }));

// Routes
app.use('/api/auth',               authRoutes);
app.use('/api/users',              userRoutes);
app.use('/api/customers',          customerRoutes);
app.use('/api/financial',          financialRoutes);
app.use('/api/onboarding',         onboardingRoutes);
app.use('/api/migration',          migrationRoutes);
app.use('/api/alerts',             alertRoutes);
app.use('/api/reports',            reportRoutes);
app.use('/api/vendors',            vendorRoutes);
app.use('/api/onboarding-requests', requestRoutes);
app.use('/api/dashboard',          dashboardRoutes);

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Ojiva Dashboard API running on port ${PORT}`));
