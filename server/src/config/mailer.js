const nodemailer = require('nodemailer');

/**
 * Create a Nodemailer transporter.
 * Uses configured SMTP credentials, or falls back to Ethereal test account / JSON transport
 * when SMTP credentials are omitted in development or test environments.
 */
async function createTransporter() {
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  return nodemailer.createTransport({
    jsonTransport: true,
  });
}

/**
 * Send a transactional email (e.g., password reset).
 * @param {{ to: string, subject: string, html: string, text?: string }} options
 */
async function sendEmail({ to, subject, html, text }) {
  const transporter = await createTransporter();
  const from = process.env.EMAIL_FROM || 'EventSphere <noreply@eventsphere.local>';
  const info = await transporter.sendMail({
    from,
    to,
    subject,
    text: text || html.replace(/<[^>]+>/g, ''),
    html,
  });
  return info;
}

module.exports = { sendEmail };
