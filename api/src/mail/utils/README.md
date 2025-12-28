# Enhanced PDF Generator Utility

This utility provides a beautiful and feature-rich PDF invoice generator with enhanced styling and functionality.

## Features

### 🎨 Beautiful Design
- **Modern Color Scheme**: Professional color palette with gradients and shadows
- **Status Badges**: Visual PAID/UNPAID status indicators with rotated badges
- **Styled Boxes**: Each section has its own styled container with borders and backgrounds
- **Alternating Row Colors**: Tables have alternating row colors for better readability
- **Icons**: Emoji icons for contact information (email, phone, address)

### 🖼️ Logo Support
- **Automatic Logo Loading**: Loads logos from `public/images/` directory
- **Fallback Support**: Gracefully handles missing logos
- **Multiple Logo Options**: Support for both dark and light logos
- **Proper Scaling**: Logos are automatically scaled to fit the header

### 📊 Enhanced Data Display
- **Transaction Tables**: Display payment transaction history
- **Payment Methods**: Show available payment options (EVC, eDahab, Wallet)
- **Status Tracking**: Visual indicators for invoice status
- **Better Formatting**: Improved currency formatting and layout

### 🔧 Technical Improvements
- **Error Handling**: Robust error handling for logo loading and PDF generation
- **Type Safety**: Full TypeScript support with comprehensive interfaces
- **Stream Support**: Convert PDF buffers to readable streams for email attachments
- **Page Management**: Automatic page breaks for long content

## Usage

### Basic Usage

```typescript
import { PDFGeneratorUtil, InvoiceData } from './pdf-generator.util';

const invoiceData: InvoiceData = {
  invoiceNo: 'INV-2024-001',
  issueDate: new Date(),
  dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  status: 'UNPAID',
  customer: {
    name: 'John Doe',
    email: 'john.doe@example.com',
    address: '123 Main Street, City, Country'
  },
  items: [
    {
      description: 'Web Development Services',
      quantity: 1,
      unitPrice: 1500,
      total: 1500
    }
  ],
  subtotal: 1500,
  tax: 150,
  total: 1650,
  currency: 'USD',
  company: {
    name: 'Your Company',
    address: '456 Business Ave, Tech City, TC 12345',
    email: 'info@yourcompany.com',
    phone: '+1 (555) 123-4567',
    logoPath: 'dark_logo.png' // Loads from public/images/dark_logo.png
  }
};

const pdfBuffer = await PDFGeneratorUtil.generateInvoicePDF(invoiceData);
```

### With Transactions

```typescript
const invoiceData: InvoiceData = {
  // ... basic invoice data
  transactions: [
    {
      date: '2024-01-15',
      gateway: 'Stripe',
      id: 'txn_123456789',
      amount: 1000
    },
    {
      date: '2024-01-20',
      gateway: 'PayPal',
      id: 'txn_987654321',
      amount: 650
    }
  ]
};
```

### With Payment Methods

```typescript
const invoiceData: InvoiceData = {
  // ... basic invoice data
  paymentMethods: {
    evc: '+252 61 123 4567',
    edahab: '+252 61 987 6543',
    wallet: 'premier@company.com'
  }
};
```

### Email Attachment

```typescript
import { PDFGeneratorUtil } from './pdf-generator.util';

const pdfBuffer = await PDFGeneratorUtil.generateInvoicePDF(invoiceData);
const pdfStream = PDFGeneratorUtil.bufferToStream(pdfBuffer);

// Use pdfStream as email attachment
```

## Logo Configuration

### Supported Logo Formats
- PNG (recommended)
- JPG/JPEG
- GIF

### Logo Placement
Place your logo files in the `public/images/` directory:
```
public/
  images/
    dark_logo.png
    light_logo.png
    company_logo.png
```

### Logo Usage
```typescript
// Load logo by filename
company: {
  logoPath: 'dark_logo.png' // Will load public/images/dark_logo.png
}

// Or provide logo as Buffer
company: {
  logo: logoBuffer // Direct buffer
}
```

## Interface Definitions

### InvoiceData
```typescript
interface InvoiceData {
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
    logoPath?: string;
  };
  paymentMethods?: {
    evc?: string;
    edahab?: string;
    wallet?: string;
  };
}
```

### InvoiceItem
```typescript
interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}
```

## Color Scheme

The PDF uses a professional color palette:

- **Primary**: #2C3E50 (Dark Blue)
- **Secondary**: #34495E (Medium Blue)
- **Success**: #4CAF50 (Green)
- **Warning**: #FF9800 (Orange)
- **Info**: #2196F3 (Blue)
- **Purple**: #9C27B0 (Purple)
- **Gray**: #7F8C8D (Gray)

## Error Handling

The utility includes comprehensive error handling:

- **Logo Loading**: Gracefully handles missing or corrupted logo files
- **PDF Generation**: Catches and reports PDF generation errors
- **Data Validation**: Validates required fields before generation

## Examples

See `pdf-generator-example.ts` for complete usage examples including:
- Basic invoice generation
- Invoice with transactions
- Invoice with payment methods
- Invoice with different logos
- Fallback behavior without logos 