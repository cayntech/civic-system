import { ILocation } from "./location";
import { IRecipientGroup } from "./recipientGroup";
import { IRecipient } from "./recipient";

export enum SmsMessageType {
    EDUCATION = 'education',
    REMINDER = 'reminder',
    POLL = 'poll',
    QUIZ = 'quiz',
}

export enum SmsMessageStatus {
    DRAFT = 'draft',
    READY = 'ready',
    ARCHIVED = 'archived',
}

export interface ISmsMessage {
    _id: string;
    campaign: string | { _id: string; name: string }; // ID or populated object
    title: string;
    content: string;
    messageType: SmsMessageType;
    languageCode: string;
    status: SmsMessageStatus;
    isActive: boolean;
    createdBy?: string;
    createdAt: string;
    updatedAt: string;
}

export interface IMessageTarget {
    _id: string;
    smsMessage: string;
    locations: string[] | ILocation[]; // IDs or populated
    groups: string[] | IRecipientGroup[]; // IDs or populated
    recipients: string[] | IRecipient[]; // IDs or populated
    onlyOptedIn: boolean;
    onlyActive: boolean;
    targetAll: boolean;
    createdAt: string;
    updatedAt: string;
}

export enum TriggerType {
    SINGLE = 'single',
    BULK = 'bulk',
    ALL = 'all',
    SCHEDULED = 'scheduled',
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

export enum RecipientSelectionType {
    SINGLE = 'single',
    SELECTED = 'selected',
    ALL = 'all',
    FILTER = 'filter',
}

export interface IRecipientFilter {
    activeStatus?: string;
    optInStatus?: string;
    languageCode?: string;
    gender?: string;
}

export interface IRecipientSelection {
    recipientIds?: string[];
    groups?: string[];
    locations?: string[];
    targetAll?: boolean;
    filter?: IRecipientFilter;
}

export interface IMessageTrigger {
    _id: string;
    message: string | { _id: string; title: string; content: string; messageType: SmsMessageType };
    triggerType: TriggerType;
    recipientType: RecipientSelectionType;
    scheduledAt?: string;
    status: TriggerStatus;
    totalRecipients: number;
    sentCount: number;
    failedCount: number;
    skippedCount: number;
    failureReason?: string;
    processedAt?: string;
    createdAt: string;
    updatedAt: string;
}

export interface ISmsDeliveryLog {
    _id: string;
    smsMessage: string;
    trigger?: string;
    recipient: string | { _id: string; name?: string; phoneNumber: string; gender?: string; languageCode?: string };
    phoneNumber?: string;
    deliveryStatus: 'pending' | 'processing' | 'sent' | 'delivered' | 'failed' | 'skipped';
    errorMessage?: string;
    failureReason?: string;
    sentAt?: string;
    deliveredAt?: string;
    createdAt: string;
    updatedAt: string;
}

export interface ITriggerSummary {
    success: boolean;
    message: string;
    triggerId: string;
    summary: {
        total_recipients: number;
        sent: number;
        failed: number;
        skipped: number;
        queued?: number;
    };
    errors: { recipient_id: string; phone_number?: string; error: string }[];
}

export interface IRecipientPreview {
    total_candidates: number;
    deliverable: number;
    skipped: number;
}

export interface IMessageTriggerResult {
    messageId: string;
    title: string;
    success: boolean;
    triggerId?: string;
    error?: string;
    summary?: ITriggerSummary['summary'];
}

export interface IMultiTriggerSummary {
    success: boolean;
    message: string;
    summary: {
        messages_requested: number;
        messages_triggered: number;
        messages_failed: number;
        total_recipients: number;
        sent: number;
        failed: number;
        skipped: number;
        queued: number;
    };
    results: IMessageTriggerResult[];
}

export interface IMessageScheduleResult {
    messageId: string;
    title: string;
    success: boolean;
    triggerId?: string;
    error?: string;
    scheduledAt?: string;
    totalRecipients?: number;
}

export interface IMultiScheduleSummary {
    success: boolean;
    message: string;
    summary: {
        messages_requested: number;
        messages_scheduled: number;
        messages_failed: number;
        scheduled_at: string;
        total_recipients_estimate: number;
    };
    results: IMessageScheduleResult[];
}
