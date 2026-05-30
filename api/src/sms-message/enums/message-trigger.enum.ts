export enum TriggerType {
    SINGLE = 'single',
    BULK = 'bulk',
    ALL = 'all',
    SCHEDULED = 'scheduled',
}

export enum RecipientSelectionType {
    SINGLE = 'single',
    SELECTED = 'selected',
    ALL = 'all',
    FILTER = 'filter',
}

export enum TriggerStatus {
    PENDING = 'pending',
    PROCESSING = 'processing',
    SCHEDULED = 'scheduled',
    SENT = 'sent',
    PARTIALLY_SENT = 'partially_sent',
    FAILED = 'failed',
    CANCELLED = 'cancelled',
}
