import "server-only";
import nodemailer from "nodemailer";

// Emails are optional. Without SMTP_HOST in .env, nothing is sent
// and the app works the same.
export const emailEnabled = () => Boolean(process.env.SMTP_HOST);

export async function sendEmail(to: string, subject: string, text: string) {
  if (!emailEnabled()) return;

  const port = Number(process.env.SMTP_PORT ?? 587);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
      : undefined,
  });

  try {
    await transport.sendMail({
      from: process.env.SMTP_FROM,
      to,
      subject,
      text,
    });
  } catch (error) {
    // A mail problem must never break the action that caused it.
    console.error(
      "Email failed:",
      error instanceof Error ? error.message : error,
    );
  }
}
