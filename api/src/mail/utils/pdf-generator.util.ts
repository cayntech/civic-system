import PDFDocument from 'pdfkit';
import { Readable } from 'stream';
import * as fs from 'fs';
import * as path from 'path';

export interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface InvoiceData {
  invoiceNo: string;
  issueDate: Date;
  dueDate: Date;
  status?: 'PAID' | 'UNPAID';
  customer: {
    name: string;
    email: string;
    address?: string;
  };
  items: InvoiceItem[];
  subtotal: number;
  tax?: number;
  total: number;
  currency: string;
  notes?: string;
  transactions?: {
    date: string;
    gateway: string;
    id: string;
    amount: number;
  }[];
  company: {
    name: string;
    address: string;
    email: string;
    phone?: string;
    logo?: Buffer;
    logoPath?: string; // Path to logo in public/images
  };
  paymentMethods?: {
    evc?: string;
    edahab?: string;
    wallet?: string;
  };
}

export class PDFGeneratorUtil {
  // Color constants
  private static PRIMARY = '#19172D';
  private static SECONDARY = '#7950DA';
  private static PAID = '#4CAF50';

  /**
   * Generate invoice PDF as buffer
   */
  static async generateInvoicePDF(invoiceData: InvoiceData): Promise<Buffer> {
    return new Promise(async (resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'A4',
          margin: 50,
        });

        const chunks: Buffer[] = [];
        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));

        // Load logo if path is provided
        if (invoiceData.company.logoPath && !invoiceData.company.logo) {
          const logoBuffer = await this.loadLogoFromPath(
            invoiceData.company.logoPath,
          );
          if (logoBuffer) {
            invoiceData.company.logo = logoBuffer;
          }
        }

        // Add status badge
        this.addStatusBadge(doc, invoiceData.status || 'UNPAID');

        // Add company header
        this.addCompanyHeader(doc, invoiceData.company);

        // Add invoice details
        this.addInvoiceDetails(doc, invoiceData);

        // Add customer information
        this.addCustomerInfo(doc, invoiceData.customer);

        // Add items table
        this.addItemsTable(doc, invoiceData.items, invoiceData.currency);

        // Add totals
        this.addTotals(doc, invoiceData);

        // Add transaction table if available
        if (invoiceData.transactions?.length) {
          this.addTransactionTable(
            doc,
            invoiceData.transactions,
            invoiceData.currency,
          );
        }

        // Add payment methods if available
        if (invoiceData.paymentMethods) {
          this.addPaymentMethods(doc, invoiceData.paymentMethods);
        }

        // Add notes if any
        if (invoiceData.notes) {
          this.addNotes(doc, invoiceData.notes);
        }

        // Add footer
        this.addFooter(doc);

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Load logo from public/images directory
   */
  private static async loadLogoFromPath(
    logoPath: string,
  ): Promise<Buffer | null> {
    try {
      const fullPath = path.join(process.cwd(), 'public', 'images', logoPath);
      return fs.readFileSync(fullPath);
    } catch (error) {
      console.warn(`Could not load logo from ${logoPath}:`, error);
      return null;
    }
  }

  private static addStatusBadge(
    doc: PDFDocument,
    status: 'PAID' | 'UNPAID',
  ) {
    // Place badge in the top right, not clipped
    const badgeWidth = 120;
    const badgeHeight = 32;
    const badgeX = 420;
    const badgeY = 40;
    const color = status === 'PAID' ? '#4CAF50' : '#D9534F';
    const text = status === 'PAID' ? 'PAID' : 'UNPAID';
    doc.save();
    doc.roundedRect(badgeX, badgeY, badgeWidth, badgeHeight, 8).fill(color);
    doc
      .font('Helvetica-Bold')
      .fontSize(14)
      .fillColor('white')
      .text(text, badgeX, badgeY + 8, {
        width: badgeWidth,
        align: 'center',
      });
    doc.restore();
  }

  private static addCompanyHeader(
    doc: PDFDocument,
    company: InvoiceData['company'],
  ) {
    const startY = 50;
    const logoWidth = 140;
    const logoHeight = 100;
    const textStartX = 50;
    const textStartY = startY;

    // Company logo if available
    if (company.logo) {
      try {
        // Add larger logo, do NOT show company name if logo exists
        doc.image(company.logo, 50, startY, {
          width: logoWidth,
          height: logoHeight,
          fit: [logoWidth, logoHeight],
        });
        // Only show logo, skip name
      } catch (error) {
        console.warn('Error loading company logo:', error);
        // If logo fails, fallback to name
        doc
          .fontSize(24)
          .font('Helvetica-Bold')
          .fillColor(this.PRIMARY)
          .text(company.name, textStartX, textStartY);
      }
    } else {
      // No logo, show company name as before
      doc
        .fontSize(24)
        .font('Helvetica-Bold')
        .fillColor(this.PRIMARY)
        .text(company.name, textStartX, textStartY);
    }

    // Minimize vertical space after company header
    // doc.moveDown(100); // Remove or reduce this
    doc.moveDown(2); // Only a small gap

    // Company details (no icons)
    doc
      .fontSize(11)
      .font('Helvetica')
      .fillColor('#333333')
      .text(company.address, textStartX, textStartY + 35)
      .text(company.email, textStartX, textStartY + 50);

    if (company.phone) {
      doc.text(company.phone, textStartX, textStartY + 65);
    }
    doc.moveDown(2);
  }

  private static addInvoiceDetails(
    doc: PDFDocument,
    invoiceData: InvoiceData,
  ) {
    const boxX = 400;
    const boxY = 130;
    const boxWidth = 160;
    const boxHeight = 80;

    // Invoice title
    doc
      .fontSize(14)
      .font('Helvetica-Bold')
      .fillColor('#000000')
      .text('INVOICE', boxX + 10, boxY + 10);

    // Invoice details with better formatting
    doc
      .fontSize(10)
      .font('Helvetica')
      .fillColor('#000000')
      .text(`Invoice #: ${invoiceData.invoiceNo}`, boxX + 10, boxY + 30)
      .text(
        `Issue Date: ${invoiceData.issueDate.toLocaleDateString()}`,
        boxX + 10,
        boxY + 45,
      )
      .text(
        `Due Date: ${invoiceData.dueDate.toLocaleDateString()}`,
        boxX + 10,
        boxY + 60,
      );

    doc.moveDown(2);
  }

  private static addCustomerInfo(
    doc: PDFDocument,
    customer: InvoiceData['customer'],
  ) {
    const startY = doc.y + 20;
    const boxX = 50;
    const boxY = startY;
    const boxWidth = 300;
    const boxHeight = 80;

    // Create customer info box
    doc.save();
    doc.rect(boxX, boxY, boxWidth, boxHeight).fill('#fff'); // lighter version of secondary
    //  .stroke(PDFGeneratorUtil.SECONDARY);
    doc.restore();

    // Customer section title
    doc
      .fontSize(14)
      .font('Helvetica-Bold')
      .fillColor(PDFGeneratorUtil.SECONDARY)
      .text('Bill To:', boxX + 10, boxY + 10);

    // Customer details (no icons)
    doc
      .fontSize(12)
      .font('Helvetica-Bold')
      .fillColor(PDFGeneratorUtil.PRIMARY)
      .text(customer.name, boxX + 10, boxY + 30);

    doc
      .fontSize(10)
      .font('Helvetica')
      .fillColor('#495057')
      .text(customer.email, boxX + 10, boxY + 45);

    if (customer.address) {
      doc.text(customer.address, boxX + 10, boxY + 60);
    }

    doc.y = boxY + boxHeight + 20;
  }

  private static addItemsTable(
    doc: PDFDocument,
    items: InvoiceItem[],
    currency: string,
  ) {
    const startY = doc.y + 20;
    const tableTop = startY;
    const itemCodeX = 50;
    const descriptionX = 150;
    const quantityX = 350;
    const unitPriceX = 420;
    const totalX = 500;
    const tableWidth = 510;

    // Table header with primary color
    doc.save();
    doc
      .rect(itemCodeX, tableTop, tableWidth, 25)
      .fill(PDFGeneratorUtil.PRIMARY)
      .stroke(PDFGeneratorUtil.PRIMARY);
    doc.restore();

    // Header text
    doc
      .fontSize(12)
      .font('Helvetica-Bold')
      .fillColor('white')
      .text('Description', itemCodeX + 10, tableTop + 5)
      .text('Qty', quantityX, tableTop + 5)
      .text('Unit Price', unitPriceX, tableTop + 5)
      .text('Total', totalX, tableTop + 5);

    // Table content with alternating row colors
    let y = tableTop + 30;
    doc.fontSize(10).font('Helvetica');

    items.forEach((item, index) => {
      // Check if we need a new page
      if (y > 700) {
        doc.addPage();
        y = 50;
      }

      // Alternate row colors
      if (index % 2 === 0) {
        doc.save();
        doc
          .rect(itemCodeX, y - 5, tableWidth, 20)
          .fill('#F6F5FB') // very light secondary
          .opacity(0.7);
        doc.restore();
      }

      doc
        .fillColor(PDFGeneratorUtil.PRIMARY)
        .text(item.description, itemCodeX + 10, y, { width: 280 })
        .text(item.quantity.toString(), quantityX, y)
        .text(this.formatCurrency(item.unitPrice, currency), unitPriceX, y)
        .text(this.formatCurrency(item.total, currency), totalX, y);

      y += 25;
    });

    // Table bottom line
    doc.save();
    doc
      .moveTo(itemCodeX, y)
      .lineTo(itemCodeX + tableWidth, y)
      .stroke(PDFGeneratorUtil.PRIMARY)
      .lineWidth(2);
    doc.restore();

    doc.y = y + 20;
  }

  private static addTotals(doc: PDFDocument, invoiceData: InvoiceData) {
    const itemCodeX = 50;
    const descriptionX = 150;
    const quantityX = 350;
    const unitPriceX = 420;
    const totalX = 500;
    const tableWidth = 510;
    let y = doc.y;

    // Calculate number of total rows
    let numRows = 2; // subtotal + total
    if (invoiceData.tax) numRows++;
    const rowHeight = 25;

    // Subtotal row (no background)
    doc.fontSize(12).font('Helvetica-Bold').fillColor('#000000');
    doc.text('', itemCodeX + 10, y + 5);
    doc.text('', quantityX, y + 5);
    doc.text('Subtotal:', unitPriceX + 5, y + 5, { width: 75, align: 'right' });
    doc.text(
      this.formatCurrency(invoiceData.subtotal, invoiceData.currency),
      totalX + 5,
      y + 5,
      { width: 55, align: 'right' },
    );
    y += rowHeight;

    // Tax row if applicable (no background)
    if (invoiceData.tax) {
      doc.text('', itemCodeX + 10, y + 5);
      doc.text('', quantityX, y + 5);
      doc.text('Tax:', unitPriceX + 5, y + 5, { width: 75, align: 'right' });
      doc.text(
        this.formatCurrency(invoiceData.tax, invoiceData.currency),
        totalX + 5,
        y + 5,
        { width: 55, align: 'right' },
      );
      y += rowHeight;
    }

    // Total row with light green background
    doc.save();
    doc.rect(itemCodeX, y, tableWidth, rowHeight).fill('#E8F5E8');
    doc.restore();
    doc.font('Helvetica-Bold').fontSize(14).fillColor('#4CAF50');
    doc.text('', itemCodeX + 10, y + 5);
    doc.text('', quantityX, y + 5);
    doc.text('Total:', unitPriceX + 5, y + 5, { width: 75, align: 'right' });
    doc.text(
      this.formatCurrency(invoiceData.total, invoiceData.currency),
      totalX + 5,
      y + 5,
      { width: 55, align: 'right' },
    );
    y += rowHeight;

    // Final table bottom border
    doc.save();
    doc
      .moveTo(itemCodeX, y)
      .lineTo(itemCodeX + tableWidth, y)
      .stroke('#000000')
      .lineWidth(2);
    doc.restore();

    doc.y = y + 20;
  }

  private static addTransactionTable(
    doc: PDFDocument,
    transactions: InvoiceData['transactions'],
    currency: string,
  ) {
    if (!transactions) return;

    const startY = doc.y + 20;

    // Section title
    doc
      .fontSize(14)
      .font('Helvetica-Bold')
      .fillColor('#2C3E50')
      .text('Payment Transactions', 50, startY);

    const headers = ['Date', 'Payment Method', 'Transaction ID', 'Amount'];
    const columns = [50, 150, 300, 450];
    const tableWidth = 500;
    let y = startY + 25;

    // Table header
    doc.save();
    doc
      .rect(50, y - 5, tableWidth, 25)
      .fill('#34495E')
      .stroke('#2C3E50');
    doc.restore();

    doc.fontSize(10).font('Helvetica-Bold').fillColor('white');
    headers.forEach((header, i) => doc.text(header, columns[i] + 5, y));

    y += 30;
    doc.font('Helvetica').fontSize(9).fillColor('#2C3E50');

    transactions.forEach((transaction, index) => {
      // Alternate row colors
      if (index % 2 === 0) {
        doc.save();
        doc
          .rect(50, y - 5, tableWidth, 20)
          .fill('#F8F9FA')
          .opacity(0.5);
        doc.restore();
      }

      doc
        .text(transaction.date, columns[0] + 5, y)
        .text(transaction.gateway, columns[1] + 5, y)
        .text(transaction.id, columns[2] + 5, y)
        .text(
          this.formatCurrency(transaction.amount, currency),
          columns[3] + 5,
          y,
        );

      y += 20;
    });

    // Table bottom line
    doc.save();
    doc
      .moveTo(50, y)
      .lineTo(50 + tableWidth, y)
      .stroke('#34495E');
    doc.restore();

    doc.y = y + 20;
  }

  private static addPaymentMethods(
    doc: PDFDocument,
    methods: InvoiceData['paymentMethods'],
  ) {
    if (!methods) return;

    const startY = doc.y + 20;
    const boxX = 50;
    const boxY = startY;
    const boxWidth = 500;
    const boxHeight = 80;

    // Section title
    doc
      .fontSize(14)
      .font('Helvetica-Bold')
      .fillColor('#2C3E50')
      .text('Payment Methods', boxX, boxY - 10);

    // Create payment methods box
    doc.save();
    doc.rect(boxX, boxY, boxWidth, boxHeight).fill('#FFF3E0').stroke('#FF9800');
    doc.restore();

    let y = boxY + 15;
    doc.font('Helvetica').fontSize(11).fillColor('#E65100');

    if (methods.evc) {
      doc.text(`💳 EVC: ${methods.evc}`, boxX + 10, y);
      y += 20;
    }
    if (methods.edahab) {
      doc.text(`🏦 eDahab: ${methods.edahab}`, boxX + 10, y);
      y += 20;
    }
    if (methods.wallet) {
      doc.text(`💰 Premier Wallet: ${methods.wallet}`, boxX + 10, y);
      y += 20;
    }

    doc.y = boxY + boxHeight + 20;
  }

  private static addNotes(doc: PDFDocument, notes: string) {
    const startY = doc.y + 20;
    const boxX = 50;
    const boxY = startY;
    // Section title
    doc
      .fontSize(14)
      .font('Helvetica-Bold')
      .fillColor(PDFGeneratorUtil.SECONDARY)
      .text('Notes', boxX, boxY - 10);
    // No background, just text
    doc
      .fontSize(10)
      .font('Helvetica')
      .fillColor(PDFGeneratorUtil.PRIMARY)
      .text(notes, boxX, boxY + 10, { width: 500 });
    doc.y = boxY + 40;
  }

  private static addFooter(doc: PDFDocument) {
    const footerY = 750;
    doc
      .fontSize(10)
      .font('Helvetica')
      .fillColor(PDFGeneratorUtil.PRIMARY)
      .text('Thank you for your business!', 50, footerY, { align: 'center' });
  }

  private static formatCurrency(amount: number, currency: string): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
    }).format(amount);
  }

  /**
   * Convert buffer to readable stream for email attachment
   */
  static bufferToStream(buffer: Buffer): Readable {
    const stream = new Readable();
    stream.push(buffer);
    stream.push(null);
    return stream;
  }
}
