import * as nodemailer from 'nodemailer';
import * as ejs from 'ejs';
import * as path from 'path';
import { MailConfig } from '../schemas/mail-config.schema';

export interface EmailOptions {
  from: string;
  to: string;
  subject: string;
  html: string;
  text?: string;
  attachments?: any[];
}

export interface TemplateOptions {
  to: string;
  subject: string;
  template: string;
  data: any;
  attachments?: any[];
}

export interface PDFAttachment {
  filename: string;
  content: Buffer;
  contentType: string;
}

export class NodemailerUtil {
  /**
   * Create a nodemailer transporter from mail configuration
   */
  static createTransporter(mailConfig: MailConfig): nodemailer.Transporter {
    // Port 587 should use STARTTLS (secure: false), not direct SSL
    // Port 465 should use direct SSL (secure: true)
    const useSecure = mailConfig.port === 465;
    const requireTLS = mailConfig.port === 587;

    return nodemailer.createTransport({
      host: mailConfig.host,
      port: mailConfig.port,
      secure: useSecure,
      requireTLS: requireTLS,
      auth: {
        user: mailConfig.user,
        pass: mailConfig.password,
      },
      tls: {
        // Handle certificate hostname mismatch and development environment
        rejectUnauthorized: false,
        servername: mailConfig.host,
      },
    });
  }

  /**
   * Send email using the provided transporter and options
   */
  static async sendEmail(
    transporter: nodemailer.Transporter,
    options: EmailOptions,
  ): Promise<nodemailer.SentMessageInfo> {
    try {
      const result = await transporter.sendMail(options);
      return result;
    } catch (error) {
      throw new Error(`Failed to send email: ${error.message}`);
    }
  }

  /**
   * Create email options with proper formatting
   */
  static createEmailOptions(
    mailConfig: MailConfig,
    toEmail: string,
    subject: string,
    html: string,
    text?: string,
    attachments?: any[],
  ): EmailOptions {
    return {
      from: `"${mailConfig.fromName}" <${mailConfig.fromEmail}>`,
      to: toEmail,
      subject,
      html,
      text,
      attachments,
    };
  }

  /**
   * Verify transporter connection
   */
  static async verifyConnection(
    transporter: nodemailer.Transporter,
  ): Promise<boolean> {
    try {
      await transporter.verify();
      return true;
    } catch (error) {
      throw new Error(`Connection verification failed: ${error.message}`);
    }
  }

  /**
   * Send a templated email
   */
  static async sendTemplatedEmail(
    mailConfig: MailConfig,
    options: TemplateOptions,
  ): Promise<nodemailer.SentMessageInfo> {
    const transporter = this.createTransporter(mailConfig);

    const isDevelopment = process.env.NODE_ENV === 'development';
    const templateDir = path.join(
      process.cwd(),
      isDevelopment ? 'src' : 'dist',
      'modules',
      'mail',
      'templates',
    );

    options.data.subject = options.subject;

    const content = await ejs.renderFile(
      path.join(templateDir, `${options.template}.ejs`),
      options.data,
    );
    const html = await ejs.renderFile(
      path.join(templateDir, 'layouts', 'main.ejs'),
      {
        body: content,
        subject: options.subject,
      },
    );

    const mailOptions = this.createEmailOptions(
      mailConfig,
      options.to,
      options.subject,
      html,
      '',
      [
        {
          filename: 'light_logo.png',
          path: path.join(process.cwd(), 'public', 'images', 'light_logo.png'),
          cid: 'light_logo',
        },
      ],
    );

    return this.sendEmail(transporter, mailOptions);
  }

  /**
   * Send a templated email with PDF attachment
   */
  static async sendTemplatedEmailWithPDF(
    mailConfig: MailConfig,
    options: TemplateOptions,
    pdfAttachment?: PDFAttachment,
  ): Promise<nodemailer.SentMessageInfo> {
    const transporter = this.createTransporter(mailConfig);

    const isDevelopment = process.env.NODE_ENV === 'development';
    const templateDir = path.join(
      process.cwd(),
      isDevelopment ? 'src' : 'dist',
      'modules',
      'mail',
      'templates',
    );

    options.data.subject = options.subject;

    const content = await ejs.renderFile(
      path.join(templateDir, `${options.template}.ejs`),
      options.data,
    );
    const html = await ejs.renderFile(
      path.join(templateDir, 'layouts', 'main.ejs'),
      {
        body: content,
        subject: options.subject,
      },
    );

    // Prepare attachments
    const attachments: any[] = [
      {
        filename: 'light_logo.png',
        path: path.join(process.cwd(), 'public', 'images', 'light_logo.png'),
        cid: 'light_logo',
      },
    ];

    // Add PDF attachment if provided
    if (pdfAttachment) {
      attachments.push({
        filename: pdfAttachment.filename,
        content: pdfAttachment.content,
        contentType: pdfAttachment.contentType,
      });
    }

    // Add any additional attachments
    if (options.attachments) {
      attachments.push(...options.attachments);
    }

    const mailOptions = this.createEmailOptions(
      mailConfig,
      options.to,
      options.subject,
      html,
      '',
      attachments,
    );

    return this.sendEmail(transporter, mailOptions);
  }
}
