import React from 'react';
import moment from 'moment';
import { useGetTriggerByIdQuery, useGetTriggerLogsQuery } from '../../../store/api/smsMessageApi';
import { ISmsDeliveryLog } from '../../../types/smsMessage';

interface TriggerLogsDetailProps {
    triggerId: string;
}

const triggerStatusBadge: Record<string, string> = {
    pending: 'badge-outline-secondary',
    processing: 'badge-outline-info',
    scheduled: 'badge-outline-info',
    sent: 'badge-success',
    partially_sent: 'badge-warning',
    failed: 'badge-danger',
    cancelled: 'badge-outline-secondary',
};

const logStatusBadge: Record<string, string> = {
    pending: 'badge-outline-secondary',
    processing: 'badge-outline-info',
    sent: 'badge-outline-success',
    delivered: 'badge-success',
    failed: 'badge-danger',
    skipped: 'badge-outline-warning',
};

const TriggerLogsDetail: React.FC<TriggerLogsDetailProps> = ({ triggerId }) => {
    const { data: trigger } = useGetTriggerByIdQuery(triggerId);
    const { data: logsData, isLoading } = useGetTriggerLogsQuery({ triggerId, params: { options: { limit: 100 } } });
    const logs = logsData?.docs || [];

    if (!trigger) {
        return <div className="animate-pulse h-24 bg-gray-100 dark:bg-gray-800 rounded" />;
    }

    const messageTitle = typeof trigger.message === 'object' ? trigger.message?.title : 'Message';
    const messageContent = typeof trigger.message === 'object' ? trigger.message?.content : '';

    return (
        <div className="space-y-5">
            <div className="border-b pb-4">
                <div className="flex justify-between items-start">
                    <div>
                        <h3 className="text-lg font-bold">{messageTitle}</h3>
                        <p className="text-xs text-gray-500 capitalize">{trigger.triggerType} trigger</p>
                    </div>
                    <span className={`badge ${triggerStatusBadge[trigger.status] || 'badge-outline-secondary'} capitalize`}>
                        {trigger.status.replace('_', ' ')}
                    </span>
                </div>
                {messageContent && (
                    <div className="bg-gray-100 dark:bg-black/20 p-2 rounded mt-2 text-sm whitespace-pre-wrap">{messageContent}</div>
                )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <Stat label="Total" value={trigger.totalRecipients} color="text-gray-700 dark:text-gray-200" />
                <Stat label="Sent" value={trigger.sentCount} color="text-green-600" />
                <Stat label="Failed" value={trigger.failedCount} color="text-red-600" />
                <Stat label="Skipped" value={trigger.skippedCount} color="text-amber-600" />
            </div>

            {trigger.scheduledAt && (
                <p className="text-sm text-gray-500">
                    Scheduled for <span className="font-medium">{moment(trigger.scheduledAt).format('MMM D, YYYY h:mm A')}</span>
                </p>
            )}

            <div>
                <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Recipient Logs</h4>
                {isLoading ? (
                    <div className="animate-pulse space-y-2">
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
                    </div>
                ) : logs.length > 0 ? (
                    <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
                        {logs.map((log: ISmsDeliveryLog) => {
                            const phone = log.phoneNumber || (typeof log.recipient === 'object' ? log.recipient?.phoneNumber : '');
                            return (
                                <div key={log._id} className="flex justify-between items-center bg-gray-50 dark:bg-black/20 p-2 rounded border border-gray-100 dark:border-gray-800 text-sm">
                                    <div>
                                        <span className="font-mono">{phone || '—'}</span>
                                        {(log.errorMessage || log.failureReason) && (
                                            <p className="text-[11px] text-red-500">{log.errorMessage || log.failureReason}</p>
                                        )}
                                    </div>
                                    <span className={`badge ${logStatusBadge[log.deliveryStatus] || 'badge-outline-secondary'} capitalize`}>
                                        {log.deliveryStatus}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <p className="text-sm text-gray-500 italic">No recipient logs yet.</p>
                )}
            </div>
        </div>
    );
};

const Stat: React.FC<{ label: string; value: number; color: string }> = ({ label, value, color }) => (
    <div className="bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-700 rounded-md p-2 text-center">
        <p className={`text-xl font-bold ${color}`}>{value}</p>
        <p className="text-[10px] text-gray-500 uppercase tracking-wider">{label}</p>
    </div>
);

export default TriggerLogsDetail;
