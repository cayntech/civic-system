export enum SmsMessageType {
    EDUCATION = 'education',
    REMINDER = 'reminder',
    POLL = 'poll',
    QUIZ = 'quiz',
}

export interface ISmsMessage {
    _id: string;
    campaign: string | { _id: string; name: string }; // ID or populated object
    content: string;
    messageType: SmsMessageType;
    scheduledAt?: string;
    sentAt?: string;
    status: 'pending' | 'sent' | 'failed';
    isProcessed: boolean;
    recipientCount: number;
    failureReason?: string;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface IMessageTarget {
    _id: string;
    smsMessage: string;
    locations: string[]; // IDs
    groups: string[]; // IDs
    recipients: string[]; // IDs
    onlyOptedIn: boolean;
    onlyActive: boolean;
    targetAll: boolean;
    createdAt: string;
    updatedAt: string;
}
