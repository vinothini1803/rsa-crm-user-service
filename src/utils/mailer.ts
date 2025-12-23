import dotenv from "dotenv";
import * as nodemailer from "nodemailer";
import fs from "fs";
import path from "path";
import handlebars from "handlebars";
dotenv.config();

export namespace mailer {
  type userDataType = {
    id: number;
    name: string;
    userName: string;
    email: string;
  };

  export async function sendLoginCredentialEmail(
    userData: userDataType,
    subject: string
  ) {
    try {
      const smtpEndpoint = process.env.SMTP_END_POINT as string;
      const port = process.env.SMTP_PORT as string;
      const toAddress = userData.email;
      const senderAddress = process.env.SENDER_ADDRESS as string;
      const smtpUsername = process.env.SMTP_USERNAME as string;
      const smtpPassword = process.env.SMTP_PASSWORD as string;
      const portalBaseUrl = process.env.FRONT_END_URL as string;

      // Read the HTML template from the file
      const templateFilePath = path.resolve(
        "email-template",
        "./login-credential-mail-template.html"
      );

      if (fs.existsSync(templateFilePath)) {
        const templateHtml = fs.readFileSync(templateFilePath, "utf8");

        // Compile the template
        const template = handlebars.compile(templateHtml);

        // Replace placeholders with actual values
        const emailHtml = template({
          subject,
          portalBaseUrl,
          username: userData.userName,
          password: userData.userName,
        });

        // Create the SMTP transport.
        const transporter = nodemailer.createTransport({
          host: smtpEndpoint,
          port: parseInt(port),
          secure: false,
          auth: {
            user: smtpUsername,
            pass: smtpPassword,
          },
        });

        // Specify the fields in the email.
        let mailOptions: nodemailer.SendMailOptions = {
          from: senderAddress,
          to: toAddress,
          subject: subject,
          html: emailHtml,
        };

        await transporter.sendMail(mailOptions);
        return { success: true };
      } else {
        console.error(`File '${templateFilePath}' not found.`);
        return { success: false, error: "Template file not found" };
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  export async function sendResetForgotPasswordEmail(
    resetPasswordLink: string,
    subject: string,
    toAddress: string,
    portalLogoUrl: string
  ) {
    try {
      const smtpEndpoint = process.env.SMTP_END_POINT as string;
      const port = process.env.SMTP_PORT as string;
      const senderAddress = process.env.SENDER_ADDRESS as string;
      const smtpUsername = process.env.SMTP_USERNAME as string;
      const smtpPassword = process.env.SMTP_PASSWORD as string;

      // Read the HTML template from the file
      const templateFilePath = path.resolve(
        "email-template",
        "./reset-password-link-mail-template.html"
      );

      if (fs.existsSync(templateFilePath)) {
        const templateHtml = fs.readFileSync(templateFilePath, "utf8");

        // Compile the template
        const template = handlebars.compile(templateHtml);

        // Replace placeholders with actual values
        const emailHtml = template({
          subject,
          resetPasswordLink,
          portalLogoUrl,
        });

        // Create the SMTP transport.
        const transporter = nodemailer.createTransport({
          host: smtpEndpoint,
          port: parseInt(port),
          secure: false,
          auth: {
            user: smtpUsername,
            pass: smtpPassword,
          },
        });

        // Specify the fields in the email.
        let mailOptions: nodemailer.SendMailOptions = {
          from: senderAddress,
          to: toAddress,
          subject: subject,
          html: emailHtml,
        };

        await transporter.sendMail(mailOptions);
        return { success: true };
      } else {
        console.error(`File '${templateFilePath}' not found.`);
        return { success: false, error: "Template file not found" };
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

export default mailer;
