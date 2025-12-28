
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PaginateModel } from 'mongoose';
import { BaseService } from '../common/services/base.service';
import { SendTestEmailDto } from './dto/send-test-email.dto';
import { MailConfig, MailConfigDocument } from './schemas/mail-config.schema';
import { NodemailerUtil } from './utils/nodemailer.util';
import {
  PDFGeneratorUtil,
  InvoiceData,
  InvoiceItem,
} from './utils/pdf-generator.util';
import { MailAction } from './enums/mail-actions.enum';
// Fallback enum to avoid missing invoices module
enum INVOICE_STATUS {
  UNPAID = 'UNPAID',
  PARTIALLY_PAID = 'PARTIALLY_PAID',
  PAID = 'PAID',
}

@Injectable()
export class MailService extends BaseService<MailConfigDocument> {
  constructor(
    @InjectModel(MailConfig.name)
    private mailConfigModel: Model<MailConfigDocument> &
      PaginateModel<MailConfigDocument>,
  ) {
    super(mailConfigModel, MailConfig.name);
  }

  async sendTestEmail(
    sendTestEmailDto: SendTestEmailDto,
  ): Promise<{ success: boolean; message: string }> {
    try {
      const { mailConfigId, toEmail } = sendTestEmailDto;

      // Find the mail configuration
      const mailConfig = await this.mailConfigModel.findById(mailConfigId);
      if (!mailConfig) {
        throw new NotFoundException('Mail configuration not found');
      }

      if (!mailConfig.isActive) {
        throw new Error('Mail configuration is not active');
      }

      await NodemailerUtil.sendTemplatedEmail(mailConfig, {
        to: toEmail,
        subject: 'Test Email - SOMRevision Platform',
        template: 'test-email',
        data: {
          name: 'Test User',
        },
      });

      return {
        success: true,
        message: 'Test email sent successfully',
      };
    } catch (error) {
      throw new Error(`Failed to send test email: ${error.message}`);
    }
  }

  /**
   * Send password change success email
   */
  async sendPasswordChangedSuccessEmail(
    user: any,
    changeTime: Date,
    userInfo?: any,
  ): Promise<{ success: boolean; message: string }> {
    try {
      const mailConfig = await this.getActiveMailConfig([
        MailAction.PASSWORD_CHANGED_SUCCESS,
      ]);
      if (!mailConfig) {
        return {
          success: false,
          message: 'No active mail config found for password change success',
        };
      }

      // Format device information
      const deviceInfo = userInfo
        ? `${userInfo.browser} on ${userInfo.os}`
        : 'Unknown device';
      const location = userInfo?.location || userInfo?.ip || 'Unknown location';

      await NodemailerUtil.sendTemplatedEmail(mailConfig, {
        to: user.email,
        subject: '✅ Password Changed Successfully - SOMRevision',
        template: 'password-changed-success',
        data: {
          user,
          changeTime: changeTime.toLocaleString(),
          deviceInfo,
          location,
          userInfo,
          accountSettingsUrl: `${process.env.FRONTEND_URL}/account/security`,
        },
      });

      return {
        success: true,
        message: 'Password change success email sent successfully',
      };
    } catch (error) {
      throw new Error(
        `Failed to send password change success email: ${error.message}`,
      );
    }
  }

  /**
   * Send account verification email
   */
  async sendAccountVerificationEmail(
    user: any,
    verificationUrl: string,
    registrationDate?: Date,
  ): Promise<{ success: boolean; message: string }> {
    try {
      const mailConfig = await this.getActiveMailConfig([
        MailAction.ACCOUNT_VERIFICATION,
      ]);
      if (!mailConfig) {
        return {
          success: false,
          message: 'No active mail config found for account verification',
        };
      }

      await NodemailerUtil.sendTemplatedEmail(mailConfig, {
        to: user.email,
        subject: '🔐 Verify Your Email Address - SOMRevision',
        template: 'account-verification',
        data: {
          user,
          verificationUrl,
          registrationDate: registrationDate
            ? registrationDate.toLocaleDateString()
            : new Date().toLocaleDateString(),
        },
      });

      return {
        success: true,
        message: 'Account verification email sent successfully',
      };
    } catch (error) {
      throw new Error(
        `Failed to send account verification email: ${error.message}`,
      );
    }
  }

  /**
   * Send payment failed email with invoice PDF attachment
   */
  async sendPaymentFailedEmail(
    user: any,
    payment: any,
    order: any,
    invoice: any,
    course: any,
    paymentMethod: any,
    failureReason?: string,
  ): Promise<{ success: boolean; message: string }> {
    try {
      const mailConfig = await this.getActiveMailConfig([
        MailAction.PAYMENT_FAILED,
      ]);
      if (!mailConfig) {
        return {
          success: false,
          message: 'No active mail config found for payment failed',
        };
      }

      // Prepare invoice data for PDF generation
      const { formattedInvoiceData, pdfInvoiceData, finalCourse } =
        this.prepareInvoiceData(user, invoice, course);

      // Generate PDF buffer
      const pdfBuffer =
        await PDFGeneratorUtil.generateInvoicePDF(pdfInvoiceData);

      // Send email with PDF attachment
      await NodemailerUtil.sendTemplatedEmailWithPDF(
        mailConfig,
        {
          to: user.email,
          subject: '❌ Payment Failed - SOMRevision',
          template: 'payment-failed',
          data: {
            user,
            payment,
            order,
            invoice: formattedInvoiceData,
            course: finalCourse,
            paymentMethod,
            failureReason,
            retryPaymentUrl: `${process.env.FRONTEND_URL}/payments/${invoice._id}/retry`,
            invoiceUrl: `${process.env.FRONTEND_URL}/invoices/${invoice._id}`,
            dashboardUrl: `${process.env.FRONTEND_URL}/dashboard`,
          },
        },
        {
          filename: `invoice-${invoice.invoiceNo}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      );

      return {
        success: true,
        message: 'Payment failed email sent successfully with PDF attachment',
      };
    } catch (error) {
      throw new Error(`Failed to send payment failed email: ${error.message}`);
    }
  }

  /**
   * Send payment success email with invoice PDF attachment
   */
  async sendPaymentSuccessEmail(
    user: any,
    payment: any,
    order: any,
    invoice: any,
    course: any,
    paymentMethod?: any,
    isTemplate?: boolean,
  ): Promise<{ success: boolean; message: string }> {
    try {
      const mailConfig = await this.getActiveMailConfig([
        MailAction.PAYMENT_SUCCESS,
      ]);
      if (!mailConfig) {
        return {
          success: false,
          message: 'No active mail config found for payment success',
        };
      }

      // Prepare invoice data for PDF generation
      const { formattedInvoiceData, pdfInvoiceData, finalCourse } =
        this.prepareInvoiceData(user, invoice, course, isTemplate);

      if (payment) {
        payment = {
          date: payment?.createdAt
            ? new Date(payment.createdAt).toLocaleDateString()
            : new Date().toLocaleDateString(),
          gateway: paymentMethod?.name || 'Unknown',
          id: payment?.paymentNumber || 'Unknown',
          amount: payment?.amount || 0,
        };

        pdfInvoiceData.transactions = [payment];
      }

      // Generate PDF buffer
      const pdfBuffer =
        await PDFGeneratorUtil.generateInvoicePDF(pdfInvoiceData);

      // Send email with PDF attachment
      await NodemailerUtil.sendTemplatedEmailWithPDF(
        mailConfig,
        {
          to: user.email,
          subject: '✅ Payment Successful - SOMRevision',
          template: 'payment-success',
          data: {
            user,
            payment,
            order,
            invoice: formattedInvoiceData,
            course: finalCourse,
            paymentMethod,
            paymentDate: payment?.createdAt
              ? new Date(payment.createdAt).toLocaleDateString()
              : new Date().toLocaleDateString(),
            courseUrl: `${process.env.FRONTEND_URL}/dashboard/mycourses/${course?._id}`,
            invoiceUrl: `${process.env.FRONTEND_URL}/invoices/${invoice._id}`,
            dashboardUrl: `${process.env.FRONTEND_URL}/dashboard`,
            isTemplate: isTemplate ? isTemplate : false,
          },
        },
        {
          filename: `invoice-${invoice.invoiceNo}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      );

      return {
        success: true,
        message: 'Payment success email sent successfully with PDF attachment',
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to send payment success email: ${error.message}`,
      };
    }
  }

  // send welcome email

  /**
   * Send welcome email to new users
   */
  async sendWelcomeEmail(
    user: any,
    verificationUrl?: string,
  ): Promise<{ success: boolean; message: string }> {
    try {
      const mailConfig = await this.getActiveMailConfig([
        MailAction.WELCOME_MESSAGE,
      ]);
      if (!mailConfig) {
        return {
          success: false,
          message: 'No active mail config found for welcome message',
        };
      }

      await NodemailerUtil.sendTemplatedEmail(mailConfig, {
        to: user.email,
        subject: 'Welcome to SOMRevision!',
        template: 'welcome',
        data: {
          user,
          verificationUrl,
        },
      });

      return {
        success: true,
        message: 'Welcome email sent successfully',
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to send welcome email: ${error.message}`,
      };
    }
  }

  /**
   * Send password reset email
   */
  async sendResetPasswordEmail(
    user: any,
    resetUrl: string,
  ): Promise<{ success: boolean; message: string }> {
    try {
      const mailConfig = await this.getActiveMailConfig([
        MailAction.RESET_PASSWORD,
      ]);
      if (!mailConfig) {
        return {
          success: false,
          message: 'No active mail config found for password reset',
        };
      }

      await NodemailerUtil.sendTemplatedEmail(mailConfig, {
        to: user.email,
        subject: '🔐 Reset Your Password - SOMRevision',
        template: 'reset-password',
        data: {
          user,
          resetUrl,
        },
      });

      return {
        success: true,
        message: 'Password reset email sent successfully',
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to send password reset email: ${error.message}`,
      };
    }
  }

  /**
   * Send enrollment confirmation email
   */
  async sendEnrollmentConfirmationEmail(
    user: any,
    enrollment: any,
    course: any,
    instructor?: any,
    plan?: any,
  ): Promise<{ success: boolean; message: string }> {
    try {
      const mailConfig = await this.getActiveMailConfig([
        MailAction.COURSE_ENROLLMENT,
      ]);
      if (!mailConfig) {
        return {
          success: false,
          message: 'No active mail config found for course enrollment',
        };
      }

      await NodemailerUtil.sendTemplatedEmail(mailConfig, {
        to: user.email,
        subject: '🎉 Welcome to Your New Course - SOMRevision',
        template: 'course-enrollment',
        data: {
          user,
          enrollment,
          course,
          instructor,
          plan,
          courseUrl: `${process.env.FRONTEND_URL}/dashboard/mycourses/${course._id}`,
          dashboardUrl: `${process.env.FRONTEND_URL}/dashboard`,
        },
      });

      return {
        success: true,
        message: 'Enrollment confirmation email sent successfully',
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to send enrollment confirmation email: ${error.message}`,
      };
    }
  }

  /**
   * Send purchase confirmation email
   */
  async sendPurchaseConfirmationEmail(
    user: any,
    purchase: any,
    template: any,
  ): Promise<{ success: boolean; message: string }> {
    try {
      const mailConfig = await this.getActiveMailConfig([
        MailAction.TEMPLATE_PURCHASE,
      ]);
      if (!mailConfig) {
        return {
          success: false,
          message: 'No active mail config found for template purchase',
        };
      }

      await NodemailerUtil.sendTemplatedEmail(mailConfig, {
        to: user.email,
        subject: '🎉 Template Purchase Confirmed - SOMRevision',
        template: 'template-purchase',
        data: {
          user,
          purchase,
          template,
          templateUrl: `${process.env.FRONTEND_URL}/dashboard/mytemplates/${template._id}`,
          dashboardUrl: `${process.env.FRONTEND_URL}/dashboard`,
        },
      });

      return {
        success: true,
        message: 'Purchase confirmation email sent successfully',
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to send purchase confirmation email: ${error.message}`,
      };
    }
  }

  /**
   * Prepare invoice data for email and PDF generation
   */
  private prepareInvoiceData(
    user: any,
    invoice: any,
    course?: any,
    isTemplate?: boolean,
  ): {
    formattedInvoiceData: any;
    pdfInvoiceData: InvoiceData;
    finalCourse: any;
  } {
    // Format invoice data for template
    const formattedInvoiceData = {
      ...(invoice.toObject ? invoice.toObject() : invoice),
      formattedAmount: new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: invoice.currency?.name || 'USD',
      }).format(invoice.totalAmount),
      formattedDueDate: new Date(invoice.dueDate).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      formattedCreatedDate: new Date(invoice.createdAt).toLocaleDateString(
        'en-US',
        {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        },
      ),
    };

    // Extract items from orders for PDF generation
    const orderItems: any[] = [];
    let courseData: any = null;

    if (invoice.orders && invoice.orders.length > 0) {
      const order = invoice.orders[0];
      if (order.items && order.items.length > 0) {
        orderItems.push(
          ...order.items.map((item: any) => ({
            description: item.name || item.itemId?.title || 'Course Enrollment',
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            total: item.totalPrice,
          })),
        );

        // Get course data from the first item's populated itemId
        const firstItem = order.items[0];
        if (firstItem.itemId && typeof firstItem.itemId === 'object') {
          courseData = firstItem.itemId;
        }
      }
    }

    // Use courseData if available, otherwise fall back to the course parameter
    const finalCourse = courseData || course;

    // Generate PDF invoice data
    let items: InvoiceItem[];
    // If isTemplate is true and course is an array, use it for itemization
    if (isTemplate && Array.isArray(course) && course.length > 0) {
      items = course.map((template: any) => ({
        description: template.title,
        quantity: 1,
        unitPrice: template.salePrice || template.originalPrice || 0,
        total: template.salePrice || template.originalPrice || 0,
      }));
    } else if (
      invoice.purchase &&
      Array.isArray(invoice.purchase.templates) &&
      invoice.purchase.templates.length > 0
    ) {
      items = invoice.purchase.templates.map((template: any) => ({
        description: template.title,
        quantity: 1,
        unitPrice: template.salePrice || template.originalPrice || 0,
        total: template.salePrice || template.originalPrice || 0,
      }));
    } else if (orderItems.length > 0) {
      items = orderItems;
    } else {
      items = [
        {
          description: finalCourse ? finalCourse.title : 'Course Enrollment',
          quantity: 1,
          unitPrice: invoice.totalAmount,
          total: invoice.totalAmount,
        },
      ];
    }

    // Generate PDF invoice data
    const pdfInvoiceData: InvoiceData = {
      invoiceNo: invoice.invoiceNo,
      issueDate: new Date(invoice.createdAt),
      dueDate: new Date(invoice.dueDate),
      customer: {
        name: user.firstName + ' ' + user.lastName,
        email: user.email,
        address: user.address || undefined,
      },
      items,
      subtotal: invoice.totalAmount - (invoice.tax || 0),
      tax: invoice.tax || 0,
      total: invoice.totalAmount,
      currency: invoice.currency?.name || 'USD',
      notes: invoice.notes || 'Thank you for your purchase!',
      company: {
        name: 'SOMRevision',
        address:
          process.env.COMPANY_ADDRESS ||
          '123 Tech Street, Digital City, DC 12345',
        email: process.env.COMPANY_EMAIL || 'support@SOMRevision.com',
        phone: process.env.COMPANY_PHONE || '+1 (555) 123-4567',
        logoPath: 'dark_logo.png', // Only the filename, as your loader expects
      },
      status: invoice.status === INVOICE_STATUS.PAID ? 'PAID' : 'UNPAID',
    };

    return {
      formattedInvoiceData,
      pdfInvoiceData,
      finalCourse,
    };
  }

  /**
   * Send invoice email with PDF attachment
   */
  async sendInvoiceEmail(
    user: any,
    invoice: any,
    course?: any,
    isTemplate?: boolean,
  ): Promise<{ success: boolean; message: string }> {
    try {
      const mailConfig = await this.getActiveMailConfig([
        MailAction.INVOICE_SENT,
      ]);
      if (!mailConfig) {
        return {
          success: false,
          message: 'No active mail config found for invoice sending',
        };
      }

      // Prepare invoice data
      const { formattedInvoiceData, pdfInvoiceData, finalCourse } =
        this.prepareInvoiceData(user, invoice, course, isTemplate);

      // Generate PDF buffer
      const pdfBuffer =
        await PDFGeneratorUtil.generateInvoicePDF(pdfInvoiceData);

      // Send email with PDF attachment
      await NodemailerUtil.sendTemplatedEmailWithPDF(
        mailConfig,
        {
          to: user.email,
          subject: `📄 Invoice #${invoice.invoiceNo} - SOMRevision`,
          template: 'invoice-sent',
          data: {
            user,
            invoice: formattedInvoiceData,
            course: finalCourse,
            paymentUrl: `${process.env.FRONTEND_URL}/payments/${invoice._id}`,
            invoiceUrl: `${process.env.FRONTEND_URL}/invoices/${invoice._id}`,
            dashboardUrl: `${process.env.FRONTEND_URL}/dashboard`,
            isTemplate: isTemplate ? isTemplate : false,
          },
        },
        {
          filename: `invoice-${invoice.invoiceNo}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      );

      return {
        success: true,
        message: 'Invoice email sent successfully with PDF attachment',
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to send invoice email: ${error.message}`,
      };
    }
  }

  /**
   * Get active mail configuration for specific actions
   */
  private async getActiveMailConfig(
    allowedActions: MailAction[],
  ): Promise<MailConfigDocument | null> {
    return await this.mailConfigModel.findOne({
      isActive: true,
      allowedActions: { $in: allowedActions },
    });
  }

  /**
   * Send a general email with custom template and data
   */
  async sendEmail(
    to: string,
    subject: string,
    template: string,
    data: any,
    allowedActions: MailAction[],
    attachments?: any[],
  ): Promise<{ success: boolean; message: string }> {
    try {
      const mailConfig = await this.getActiveMailConfig(allowedActions);
      if (!mailConfig) {
        return {
          success: false,
          message: 'No active mail config found for the specified actions',
        };
      }

      await NodemailerUtil.sendTemplatedEmail(mailConfig, {
        to,
        subject,
        template,
        data,
        attachments,
      });

      return {
        success: true,
        message: 'Email sent successfully',
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to send email: ${error.message}`,
      };
    }
  }

  /**
   * Send a general email with PDF attachment
   */
  async sendEmailWithPDF(
    to: string,
    subject: string,
    template: string,
    data: any,
    allowedActions: MailAction[],
    pdfAttachment: {
      filename: string;
      content: Buffer;
      contentType: string;
    },
    additionalAttachments?: any[],
  ): Promise<{ success: boolean; message: string }> {
    try {
      const mailConfig = await this.getActiveMailConfig(allowedActions);
      if (!mailConfig) {
        return {
          success: false,
          message: 'No active mail config found for the specified actions',
        };
      }

      await NodemailerUtil.sendTemplatedEmailWithPDF(
        mailConfig,
        {
          to,
          subject,
          template,
          data,
          attachments: additionalAttachments,
        },
        pdfAttachment,
      );

      return {
        success: true,
        message: 'Email with PDF attachment sent successfully',
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to send email with PDF: ${error.message}`,
      };
    }
  }
}
