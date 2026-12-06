const env = require('../config/env');

const senderEmail = () => {
  const match = /<(.+)>/.exec(env.email.from || '');
  return match ? match[1] : env.email.from;
};

const sendEmail = async ({ to, subject, text }) => {
  if (!env.brevoKey) {
    console.log(`Email to ${to}: ${subject}
${text}`);
    return;
  }
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': env.brevoKey, 'Content-Type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ sender: { name: 'StayFlow', email: senderEmail() }, to: [{ email: to }], subject, textContent: text }),
  }).catch(() => null);
  if (!response) {
    console.error(`Brevo request failed for ${to}: no response`);
    return;
  }
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    console.error(`Brevo error ${response.status} for ${to}: ${error.message || response.statusText}`);
  }
};

module.exports = sendEmail;
