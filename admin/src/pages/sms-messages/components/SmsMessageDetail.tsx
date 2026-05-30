import React from 'react';
import moment from 'moment';
import { Send, Clock, Pencil } from 'lucide-react';
import { ISmsMessage, SmsMessageType, SmsMessageStatus, IMessageTrigger } from '../../../types/smsMessage';
import { useGetTriggersByMessageQuery } from '../../../store/api/smsMessageApi';

interface SmsMessageDetailProps {
    message: ISmsMessage;
    onEdit: (message: ISmsMessage) => void;
    onTrigger: (message: ISmsMessage) => void;
    onSchedule: (message: ISmsMessage) => void;
}

const statusBadge: Record<string, string> = {
    [SmsMessageStatus.DRAFT]: 'badge-outline-secondary',
    [SmsMessageStatus.READY]: 'badge-outline-success',
    [SmsMessageStatus.ARCHIVED]: 'badge-outline-warning',
};

const triggerStatusBadge: Record<string, string> = {
    pending: 'badge-outline-secondary',
    processing: 'badge-outline-info',
    scheduled: 'badge-outline-info',
    sent: 'badge-success',
    partially_sent: 'badge-warning',
    failed: 'badge-danger',
    cancelled: 'badge-outline-secondary',
};

const SmsMessageDetail: React.FC<SmsMessageDetailProps> = ({ message, onEdit, onTrigger, onSchedule }) => {
    const { data: triggersData, isLoading } = useGetTriggersByMessageQuery({ id: message._id, params: { options: { limit: 10 } } });
    const triggers = triggersData?.docs || [];

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-start border-b pb-4">
                <div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white-100 mb-1">{message.title || 'Untitled'}</h3>
                    <p className="text-sm text-gray-500">
                        {typeof message.campaign === 'object' ? message.campaign?.name : 'General Message'}
                    </p>
                </div>
                <button onClick={() => onEdit(message)} className="btn btn-outline-primary btn-sm gap-1">
                    <Pencil size={14} /> Edit
                </button>
            </div>

            <div className="flex gap-2">
                <button onClick={() => onTrigger(message)} className="btn btn-success btn-sm gap-1 flex-1">
                    <Send size={14} /> Trigger
                </button>
                <button onClick={() => onSchedule(message)} className="btn btn-warning btn-sm gap-1 flex-1">
                    <Clock size={14} /> Schedule
                </button>
            </div>

            <div className="space-y-4">
                <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Message Content</label>
                    <div className="bg-gray-100 dark:bg-black/20 p-3 rounded-md mt-1 text-sm whitespace-pre-wrap border border-gray-200 dark:border-gray-700">
                        {message.content}
                    </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                    <div>
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Type</label>
                        <p className="capitalize mt-1">
                            <span className={`badge ${message.messageType === SmsMessageType.EDUCATION ? 'badge-outline-primary' : message.messageType === SmsMessageType.REMINDER ? 'badge-outline-warning' : 'badge-outline-info'}`}>
                                {message.messageType}
                            </span>
                        </p>
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Language</label>
                        <p className="mt-1 uppercase text-sm">{message.languageCode}</p>
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</label>
                        <p className="mt-1">
                            <span className={`badge ${statusBadge[message.status] || 'badge-outline-secondary'} capitalize`}>{message.status}</span>
                        </p>
                    </div>
                </div>
            </div>

            <div className="border-t pt-4">
                <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Recent Triggers</h4>
                {isLoading ? (
                    <div className="animate-pulse space-y-2">
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
                    </div>
                ) : triggers.length > 0 ? (
                    <div className="space-y-2 max-h-80 overflow-y-auto pr-2">
                        {triggers.map((t: IMessageTrigger) => (
                            <div key={t._id} className="bg-gray-50 dark:bg-black/20 p-3 rounded-md border border-gray-100 dark:border-gray-800 text-sm">
                                <div className="flex justify-between items-center mb-1">
                                    <span className="capitalize font-medium">{t.triggerType}</span>
                                    <span className={`badge ${triggerStatusBadge[t.status] || 'badge-outline-secondary'} capitalize`}>
                                        {t.status.replace('_', ' ')}
                                    </span>
                                </div>
                                <div className="flex gap-3 text-xs text-gray-500">
                                    <span>Total: {t.totalRecipients}</span>
                                    <span className="text-green-600">Sent: {t.sentCount}</span>
                                    <span className="text-red-600">Failed: {t.failedCount}</span>
                                    <span className="text-amber-600">Skipped: {t.skippedCount}</span>
                                </div>
                                <p className="text-[11px] text-gray-400 mt-1">
                                    {t.scheduledAt ? `Scheduled: ${moment(t.scheduledAt).format('MMM D, h:mm A')}` : moment(t.createdAt).format('MMM D, h:mm A')}
                                </p>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-sm text-gray-500 italic">This message has not been triggered yet.</p>
                )}
            </div>
        </div>
    );
};

export default SmsMessageDetail;
