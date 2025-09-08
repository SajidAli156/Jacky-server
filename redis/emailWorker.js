import { createClient } from 'redis';
import nodeMailer from 'nodemailer';

const rClient = createClient();
await rClient.connect();

const sendEmail = async ({ email, subject, message }) => {
  const transporter = nodeMailer.createTransport({
    host: process.env.SMTP_HOST,
    service: process.env.SMTP_SERVICE,
    port: Number(process.env.SMTP_PORT),
    auth: {
      user: process.env.SMTP_MAIL,
      pass: process.env.SMTP_PASSWORD,
    },
  });

  await transporter.sendMail({
    from: process.env.SMTP_MAIL,
    to: email,
    subject,
    html: message,
  });

  console.log(`✅ Email sent to ${email}`);
};

// 📩 Worker loop
while (true) {
  try {
    const result = await rClient.brPop('emailQueue', 0); // blocks until job
    const jobData = JSON.parse(result.element);
    await sendEmail(jobData);
  } catch (err) {
    console.error('❌ Failed to send email:', err.message);
  }
}
