require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');

/* ── Module routes ── */
const authRoutes         = require('./modules/auth/routes');
const userRoutes         = require('./modules/users/routes');
const customerRoutes     = require('./modules/customers/routes');
const financialRoutes    = require('./modules/financial/routes');
const onboardingRoutes   = require('./modules/onboarding/routes');
const migrationRoutes    = require('./modules/migration/routes');
const alertRoutes        = require('./modules/alerts/routes');
const reportRoutes       = require('./modules/reports/routes');
const vendorRoutes       = require('./modules/vendors/routes');
const requestRoutes      = require('./modules/onboarding/requestRoutes');
const dashboardRoutes    = require('./modules/dashboard/routes');
const accountingRoutes   = require('./modules/accounting/routes');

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
app.use('/api/accounting',         accountingRoutes);

// Serve React frontend in production
if (process.env.NODE_ENV === 'production') {
  const frontendDist = path.join(__dirname, '../../frontend/dist');
  app.use(express.static(frontendDist));
  // React Router — serve index.html for all non-API routes
  app.get('*', (req, res) => {
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Ojiva Dashboard API running on port ${PORT}`));
