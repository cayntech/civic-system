# Constants and Enums

This directory contains global constants and enums used throughout the application.

## Global Enums

### Roles and Permissions
- `Action` - Permission actions (Manage, Create, Read, Update, Delete, Execute)
- `IS_PUBLIC_KEY` - Public route metadata key
- `ROLES_KEY` - Roles metadata key
- `ABILITIES_KEY` - Abilities metadata key

## Module-Specific Enums

The application follows a modular approach where each module defines its own enums:

### Invoice Module (`src/modules/invoices/enums/`)
- `INVOICE_STATUS` - Invoice status values (UNPAID, PARTIALLY_PAID, PAID, OVERDUE)
- `INVOICE_CURRENCY` - Supported currencies (USD, EUR, GBP, CAD, AUD)
- `INVOICE_CURRENCY_SYMBOLS` - Currency symbols mapping
- `INVOICE_STATUS_LABELS` - Human-readable status labels

### Payment Module (`src/modules/payments/enums/`)
- `PAYMENT_STATUS` - Payment status values (PENDING, COMPLETED, FAILED, REFUNDED)
- `PAYMENT_METHOD_TYPE` - Payment method types (CASH, ONLINE)
- `PAYMENT_METHOD_STATUS` - Payment method status (ACTIVE, INACTIVE)
- `PAYMENT_STATUS_LABELS` - Human-readable status labels
- `PAYMENT_METHOD_TYPE_LABELS` - Human-readable type labels
- `PAYMENT_METHOD_STATUS_LABELS` - Human-readable status labels

### Order Module (`src/modules/orders/enums/`)
- `ORDER_STATUS` - Order status values (PENDING, PROCESSING, CONFIRMED, CANCELLED)
- `ORDER_PAYMENT_STATUS` - Order payment status (PENDING, PAID, FAILED, REFUNDED)
- `ORDER_SOURCE` - Order source types (WEB, MOBILE, ADMIN_CREATED)
- `ORDER_STATUS_LABELS` - Human-readable status labels
- `ORDER_PAYMENT_STATUS_LABELS` - Human-readable payment status labels
- `ORDER_SOURCE_LABELS` - Human-readable source labels

## Usage Examples

### Within a Module
```typescript
// In invoice service
import { INVOICE_STATUS } from './enums';

if (invoice.status === INVOICE_STATUS.PAID) {
  // Handle paid invoice
}

// In order service
import { ORDER_STATUS } from './enums';

async updateOrderStatus(orderId: string, status: ORDER_STATUS.CONFIRMED) {
  // Update logic
}
```

### Cross-Module Usage
```typescript
// In payment-methods module using payment enums
import { PAYMENT_METHOD_TYPE } from '../../payments/enums';

const methodType = PAYMENT_METHOD_TYPE.ONLINE;
```

## Benefits

1. **Modularity**: Each module owns its enums, promoting better organization
2. **Type Safety**: TypeScript will catch typos and invalid values at compile time
3. **Consistency**: Status values are consistent within each module
4. **Maintainability**: Easy to update status values within the module
5. **IntelliSense**: IDE autocomplete and suggestions
6. **Clear Dependencies**: Explicit imports show module dependencies 