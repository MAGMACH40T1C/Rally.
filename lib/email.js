// email.js — sends Rally.'s emails (sign-in codes, parent permission, sponsor
// checks, reports to support). SERVER ONLY.
//
// Set these in .env (computer) or Vercel → Settings → Environment Variables:
//   SMTP_USER   the Gmail address that sends Rally.'s emails
//   SMTP_PASS   a Gmail "app password" (Google Account → Security → 2-Step
//               Verification → App passwords). NOT your normal password.
//   (optional) SMTP_HOST / SMTP_PORT for another email service, MAIL_FROM.
// Never put these in the app or on GitHub.
//
// On your computer without SMTP set up, emails are written to email-outbox.txt
// (not on GitHub) so you can test codes and links.

const fs = require('fs');
const path = require('path');

const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || 'seanlicat910@gmail.com';

class EmailNotSetUp extends Error {}

const isSetUp = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
const outboxFile = () => process.env.RALLY_EMAIL_FILE || path.join(__dirname, '..', 'email-outbox.txt');

let transport = null;
function getTransport() {
  if (!transport) {
    const nodemailer = require('nodemailer');
    const port = Number(process.env.SMTP_PORT || 465);
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transport;
}

const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Simple branded HTML around plain text. Lines starting with "http" become buttons.
function toHtml(text, button) {
  const body = escapeHtml(text)
    .split('\n')
    .map((l) => (l.trim() ? `<p style="margin:0 0 12px">${l}</p>` : ''))
    .join('');
  const btn = button
    ? `<p style="margin:20px 0"><a href="${escapeHtml(button.url)}" style="background:#E14D2A;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:700">${escapeHtml(button.label)}</a></p>`
    : '';
  return `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#1F1915"><div style="background:linear-gradient(135deg,#E0362B,#F07A2A,#F8B62D);color:#fff;padding:18px 22px;border-radius:14px 14px 0 0;font-size:22px;font-weight:900">Rally.</div><div style="border:1px solid #F0E6DD;border-top:0;padding:20px 22px;border-radius:0 0 14px 14px">${body}${btn}<p style="color:#6B6058;font-size:12px;margin-top:20px">Questions? Email ${SUPPORT_EMAIL}</p></div></div>`;
}

// { to, subject, text, button: { label, url } }
async function sendEmail({ to, subject, text, button }) {
  const full = button ? `${text}\n\n${button.label}: ${button.url}` : text;
  if (isSetUp()) {
    await getTransport().sendMail({
      from: process.env.MAIL_FROM || `Rally. <${process.env.SMTP_USER}>`,
      to,
      replyTo: SUPPORT_EMAIL,
      subject,
      text: full,
      html: toHtml(text, button),
    });
    return { sent: true };
  }
  if (process.env.VERCEL) throw new EmailNotSetUp('Email isn’t set up yet.');
  // Testing on the computer: write it to a file instead of sending.
  fs.appendFileSync(outboxFile(), `\n===== ${new Date().toISOString()}\nTo: ${to}\nSubject: ${subject}\n\n${full}\n`);
  return { sent: false, outbox: true };
}

module.exports = { sendEmail, EmailNotSetUp, isSetUp, SUPPORT_EMAIL, escapeHtml };
