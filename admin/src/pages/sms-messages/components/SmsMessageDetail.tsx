
import React from 'react';
import { ISmsMessage, SmsMessageType } from '../../../types/smsMessage';
import moment from 'moment';
import { useGetTargetsQuery } from '../../../store/api/smsMessageApi';

interface SmsMessageDetailProps {
    message: ISmsMessage;
    onEdit: (message: ISmsMessage) => void;
}

const SmsMessageDetail: React.FC<SmsMessageDetailProps> = ({ message, onEdit }) => {
    const { data: targets, isLoading } = useGetTargetsQuery(message._id);

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-start">
                <div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white-100 mb-1">
                        SMS Details
                    </h3>
                    <p className="text-sm text-gray-500">
                        ID: <span className="font-mono">{message._id}</span>
                    </p>
                </div>
                <button
                    onClick={() => onEdit(message)}
                    className="btn btn-outline-primary btn-sm"
                >
                    Edit
                </button>
            </div>

            <div className="space-y-4">
                <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        Campaign
                    </label>
                    <p className="font-medium">
                        {typeof message.campaign === 'object' ? message.campaign?.name : message.campaign || 'N/A'}
                    </p>
                </div>

                <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        Message Content
                    </label>
                    <div className="bg-gray-100 dark:bg-black/20 p-3 rounded-md mt-1 text-sm whitespace-pre-wrap font-mono">
                        {message.content}
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                            Type
                        </label>
                        <p className="capitalize">
                            <span className={`badge ${message.messageType === SmsMessageType.EDUCATION ? 'badge-outline-primary' :
                                    message.messageType === SmsMessageType.REMINDER ? 'badge-outline-warning' :
                                        'badge-outline-info'
                                }`}>
                                {message.messageType}
                            </span>
                        </p>
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                            Status
                        </label>
                        <p>
                            <span className={`badge ${message.status === 'sent' ? 'badge-success' :
                                    message.status === 'failed' ? 'badge-danger' :
                                        'badge-warning'
                                }`}>
                                {message.status}
                            </span>
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                            Scheduled At
                        </label>
                        <p>{message.scheduledAt ? moment(message.scheduledAt).format('MMM D, YYYY h:mm A') : 'N/A'}</p>
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                            Sent At
                        </label>
                        <p>{message.sentAt ? moment(message.sentAt).format('MMM D, YYYY h:mm A') : 'Pending'}</p>
                    </div>
                </div>

                <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        Recipient Count
                    </label>
                    <p className="text-lg font-semibold">{message.recipientCount}</p>
                </div>

                {message.failureReason && (
                    <div className="bg-red-50 dark:bg-red-900/20 p-3 rounded text-red-600 dark:text-red-400 text-sm">
                        <span className="font-bold">Failure Reason:</span> {message.failureReason}
                    </div>
                )}
            </div>

            <div className="border-t pt-4">
                <h4 className="font-semibold mb-3">Targeting Rules</h4>
                {isLoading ? (
                    <div className="animate-pulse space-y-2">
                        <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                        <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                    </div>
                ) : targets && targets.length > 0 ? (
                    <ul className="space-y-3">
                        {targets.map((target) => (
                            <li key={target._id} className="bg-gray-50 dark:bg-black/20 p-3 rounded text-sm space-y-1">
                                {target.targetAll ? (
                                    <p className="font-bold text-primary">Targets ALL Recipients</p>
                                ) : (
                                    <>
                                        {target.locations?.length > 0 && (
                                            <p><span className="font-semibold">Locations ({target.locations.length}):</span> {target.locations.join(', ')} (IDs)</p>
                                        )}
                                        {target.groups?.length > 0 && (
                                            <p><span className="font-semibold">Groups ({target.groups.length}):</span> {target.groups.join(', ')} (IDs)</p>
                                        )}
                                        {target.recipients?.length > 0 && (
                                            <p><span className="font-semibold">Individual ({target.recipients.length}):</span> {target.recipients.join(', ')} (IDs)</p>
                                        )}
                                    </>
                                )}
                                <div className="flex gap-2 mt-1">
                                    {target.onlyOptedIn && <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded">Opt-in Only</span>}
                                    {target.onlyActive && <span className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded">Active Only</span>}
                                </div>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-sm text-gray-500 italic">No specific targeting rules (might be draft).</p>
                )}
            </div>
        </div>
    );
};

export default SmsMessageDetail;
