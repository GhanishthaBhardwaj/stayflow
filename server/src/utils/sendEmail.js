const nodemailer = require('nodemailer');
const env = require('../config/env');

const sendEmail = async ({ to, subject, text }) => {
  if (!env.isProduction) {
    console.log(`Email to ${to}: ${subject}\n${text}`);
    return;
  }
  const transporter = nodemailer.createTransport({
    host: env.email.host,
    port: env.email.port,
    auth: { user: env.email.user, pass: env.email.pass },
  });
  await transporter.sendMail({ from: env.email.from, to, subject, text });
};

module.exports = sendEmail;
