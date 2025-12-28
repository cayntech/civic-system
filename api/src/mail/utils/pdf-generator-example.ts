import { PDFGeneratorUtil, InvoiceData } from './pdf-generator.util';

/**
 * Example usage of the enhanced PDF Generator
 */
export class PDFGeneratorExample {
  /**
   * Generate a sample invoice PDF
   */
  static async generateSampleInvoice(): Promise<Buffer> {
    const invoiceData: InvoiceData = {
      invoiceNo: 'INV-2024-001',
      issueDate: new Date(),
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      status: 'UNPAID',
      customer: {
        name: 'John Doe',
        email: 'john.doe@example.com',
        address: '123 Main Street, City, Country',
      },
      items: [
        {
          description: 'Web Development Services',
          quantity: 1,
          unitPrice: 1500,
          total: 1500,
        },
        {
          description: 'UI/UX Design',
          quantity: 1,
          unitPrice: 800,
          total: 800,
        },
        {
          description: 'Hosting Setup',
          quantity: 1,
          unitPrice: 200,
          total: 200,
        },
      ],
      subtotal: 2500,
      tax: 250,
      total: 2750,
      currency: 'USD',
      notes:
        'Thank you for choosing our services. Payment is due within 30 days.',
      transactions: [
        {
          date: '2024-01-15',
          gateway: 'Stripe',
          id: 'txn_123456789',
          amount: 1000,
        },
        {
          date: '2024-01-20',
          gateway: 'PayPal',
          id: 'txn_987654321',
          amount: 1750,
        },
      ],
      company: {
        name: 'SOMRevision Solutions',
        address: '456 Business Ave, Tech City, TC 12345',
        email: 'info@SOMRevision.com',
        phone: '+1 (555) 123-4567',
        logoPath: 'dark_logo.png', // This will load from public/images/dark_logo.png
      },
      paymentMethods: {
        evc: '+252 61 123 4567',
        edahab: '+252 61 987 6543',
        wallet: 'premier@SOMRevision.com',
      },
    };

    try {
      const pdfBuffer = await PDFGeneratorUtil.generateInvoicePDF(invoiceData);
      return pdfBuffer;
    } catch (error) {
      console.error('Error generating PDF:', error);
      throw error;
    }
  }

  /**
   * Generate invoice with different logo
   */
  static async generateInvoiceWithLightLogo(): Promise<Buffer> {
    const invoiceData: InvoiceData = {
      invoiceNo: 'INV-2024-002',
      issueDate: new Date(),
      dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), // 15 days from now
      status: 'PAID',
      customer: {
        name: 'Jane Smith',
        email: 'jane.smith@example.com',
        address: '789 Oak Street, Village, Country',
      },
      items: [
        {
          description: 'Mobile App Development',
          quantity: 1,
          unitPrice: 3000,
          total: 3000,
        },
      ],
      subtotal: 3000,
      tax: 300,
      total: 3300,
      currency: 'USD',
      notes: 'Project completed successfully. Thank you for your business!',
      company: {
        name: 'SOMRevision Solutions',
        address: '456 Business Ave, Tech City, TC 12345',
        email: 'info@SOMRevision.com',
        phone: '+1 (555) 123-4567',
        logoPath: 'light_logo.png', // This will load from public/images/light_logo.png
      },
    };

    try {
      const pdfBuffer = await PDFGeneratorUtil.generateInvoicePDF(invoiceData);
      return pdfBuffer;
    } catch (error) {
      console.error('Error generating PDF:', error);
      throw error;
    }
  }

  /**
   * Generate invoice without logo (fallback)
   */
  static async generateInvoiceWithoutLogo(): Promise<Buffer> {
    const invoiceData: InvoiceData = {
      invoiceNo: 'INV-2024-003',
      issueDate: new Date(),
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      status: 'UNPAID',
      customer: {
        name: 'Bob Johnson',
        email: 'bob.johnson@example.com',
      },
      items: [
        {
          description: 'Consultation Services',
          quantity: 2,
          unitPrice: 500,
          total: 1000,
        },
      ],
      subtotal: 1000,
      total: 1000,
      currency: 'USD',
      company: {
        name: 'SOMRevision Solutions',
        address: '456 Business Ave, Tech City, TC 12345',
        email: 'info@SOMRevision.com',
        phone: '+1 (555) 123-4567',
        // No logoPath specified - will use text-only header
      },
    };

    try {
      const pdfBuffer = await PDFGeneratorUtil.generateInvoicePDF(invoiceData);
      return pdfBuffer;
    } catch (error) {
      console.error('Error generating PDF:', error);
      throw error;
    }
  }
}
