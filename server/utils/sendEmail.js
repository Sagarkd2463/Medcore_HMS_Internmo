import getEmailTransporter from "../config/email.js";

const sendEmail = async ({ to, subject, text }) => {
  const transporter = await getEmailTransporter();

  const result = await transporter.sendMail({
    from: process.env.EMAIL_FROM,

    to,

    subject,

    text,
  });

  return result;
};

export default sendEmail;
