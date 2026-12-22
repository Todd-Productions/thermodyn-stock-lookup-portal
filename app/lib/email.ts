import path from "node:path";
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT ?? 587),
  secure: process.env.MAIL_SECURE === "true",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const BRAND_BLUE = "#005ca8";
const LOGO_PATH = path.join(process.cwd(), "public", "Thermodyn_logo_White_main.png");

function buildHtml(subject: string, text: string) {
  return `<!DOCTYPE html>
<html>
  <body style="margin:0; padding:0; background-color:#f5f6f8; font-family:Arial, Helvetica, sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f5f6f8; padding:32px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="background-color:#ffffff; border-radius:8px; overflow:hidden;">
            <tr>
              <td style="background-color:${BRAND_BLUE}; padding:28px 24px; text-align:center;">
                <img src="cid:thermodyn-logo" alt="Thermodyn Corporation" width="220" style="display:block; margin:0 auto; border:0;" />
              </td>
            </tr>
            <tr>
              <td style="padding:28px 24px;">
                <p style="margin:0 0 8px; font-size:11px; letter-spacing:0.08em; text-transform:uppercase; color:${BRAND_BLUE}; font-weight:bold;">
                  Security Alert
                </p>
                <h1 style="margin:0 0 16px; font-size:18px; line-height:1.4; color:#10131a;">${subject}</h1>
                <p style="margin:0; font-size:14px; line-height:1.6; color:#333333;">${text}</p>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 24px; border-top:1px solid #e3e5ea;">
                <p style="margin:0; font-size:12px; line-height:1.5; color:#5b6170;">
                  This is an automated alert from the Thermodyn Stock Portal.<br />
                  © 2026 Thermodyn Corporation. All rights reserved.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export async function sendAlertEmail(subject: string, text: string) {
  const to = process.env.EMAIL_TO;
  if (!to) {
    return;
  }

  try {
    await transporter.sendMail({
      from: '"Thermodyn Stock Portal" <alerts@thermodyn-stock-portal.test>',
      to,
      subject,
      text,
      html: buildHtml(subject, text),
      attachments: [
        {
          filename: "thermodyn-logo.png",
          path: LOGO_PATH,
          cid: "thermodyn-logo",
        },
      ],
    });
  } catch (err) {
    // Email delivery is a side effect of a user-facing code check — never let it break that flow.
    console.error("Failed to send alert email:", err);
  }
}
