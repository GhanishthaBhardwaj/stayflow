const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const env = require('./config/env');
const routes = require('./routes');
const sanitizeBody = require('./middleware/sanitize');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();

if (env.isProduction) app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        upgradeInsecureRequests: null,
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", 'https://checkout.razorpay.com'],
        frameSrc: ["'self'", 'https://api.razorpay.com', 'https://checkout.razorpay.com'],
        connectSrc: ["'self'", 'https://api.razorpay.com', 'https://lumberjack.razorpay.com', 'https://fonts.googleapis.com'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https://*.tile.openstreetmap.org', 'https://images.unsplash.com', 'https://openweathermap.org', 'https:'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      },
    },
  })
);

if (!env.isProduction) {
  app.use(cors({ origin: env.clientUrl, credentials: true }));
}

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(sanitizeBody);
if (!env.isTest) app.use(morgan('dev'));

app.use('/api', routes);

const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
if (env.isProduction) {
  app.use(express.static(clientDist));
  app.get(/^\/(?!api(\/|$)).*/, (req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

app.use(notFound);
app.use(errorHandler);

module.exports = app;
