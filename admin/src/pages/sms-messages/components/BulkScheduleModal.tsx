import React, { useEffect, useState } from 'react';
import moment from 'moment';
import { toast } from 'sonner';
import { Clock } from 'lucide-react';
import GenericModal from '../../../components/GenericModal';
import FormDatePicker from '../../../components/form/FormDatePicker';
import FormTimePicker from '../../../components/form/FormTimePicker';
import { useConfirmDialog } from '../../../hooks/useConfirmDialog';
import {
    useScheduleMultipleMessagesMutation,
    usePreviewRecipientsMutation,
} from '../../../store/api/smsMessageApi';
import { ISmsMessage, IMultiScheduleSummary } from '../../../types/smsMessage';
import RecipientSelectionPicker, { PickerValue } from './RecipientSelectionPicker';

interface BulkScheduleModalProps {
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
    messages: ISmsMessage[];
    onComplete?: () => void;
}

const BulkScheduleModal: React.FC<BulkScheduleModalProps> = ({ isOpen, setIsOpen, messages, onComplete }) => {
    const [scheduleDate, setScheduleDate] = useState('');
    const [scheduleTime, setScheduleTime] = useState('');
    const [picker, setPicker] = useState<PickerValue>({ mode: 'single', recipientId: '', selection: {} });
    const [result, setResult] = useState<IMultiScheduleSummary | null>(null);

    const { confirmAction } = useConfirmDialog();
    const [scheduleMultiple, { isLoading }] = useScheduleMultipleMessagesMutation();
    const [previewRecipients] = usePreviewRecipientsMutation();

    const previewMessageId = messages[0]?._id;

    useEffect(() => {
        if (!isOpen) {
            setScheduleDate('');
            setScheduleTime('');
            setPicker({ mode: 'single', recipientId: '', selection: {} });
            setResult(null);
        }
    }, [isOpen]);

    const handleClose = () => {
        setIsOpen(false);
        if (result) onComplete?.();
    };

    const formatScheduledAt = (date: string, time: string) => {
        if (!date || !time) return '';
        return `${date}T${time}:00.00+03:00`;
    };

    const hasSelection = (): boolean => {
        if (picker.mode === 'single') {
            return Boolean(picker.recipientId);
        }
        const sel = picker.selection;
        return Boolean(
            sel.targetAll ||
            sel.recipientIds?.length ||
            sel.groups?.length ||
            sel.locations?.length ||
            (sel.filter && Object.values(sel.filter).some((v) => v)),
        );
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (messages.length === 0) return;

        if (!scheduleDate || !scheduleTime) {
            toast.error('Please select both date and time');
            return;
        }
        if (!hasSelection()) {
            toast.error('Please select recipients');
            return;
        }

        const scheduledAt = formatScheduledAt(scheduleDate, scheduleTime);
        let estimate = 1;

        if (picker.mode !== 'single' && previewMessageId) {
            try {
                const preview = await previewRecipients({ id: previewMessageId, data: picker.selection }).unwrap();
                estimate = preview.deliverable;
            } catch {
                estimate = 0;
            }
            if (estimate === 0) {
                toast.error('No deliverable recipients for this selection');
                return;
            }
        }

        const totalSms = messages.length * estimate;
        const whenLabel = moment(scheduledAt).format('MMM D, YYYY h:mm A');
        const confirmed = await confirmAction({
            title: 'Schedule Multiple Messages',
            text:
                picker.mode === 'single'
                    ? `Schedule ${messages.length} message(s) for ${whenLabel} to 1 recipient?`
                    : `Schedule ${messages.length} message(s) for ${whenLabel} to ${estimate} recipient(s) (${totalSms} SMS total)?`,
            confirmButtonText: 'Schedule',
        });
        if (!confirmed) return;

        try {
            const res = await scheduleMultiple({
                messageIds: messages.map((m) => m._id),
                scheduledAt,
                recipientId: picker.mode === 'single' ? picker.recipientId : undefined,
                data: picker.mode === 'single' ? {} : picker.selection,
            }).unwrap();
            setResult(res);
            toast.success(res.message);
        } catch (error: any) {
            toast.error(error?.data?.message || 'Failed to schedule messages');
        }
    };

    return (
        <GenericModal title={`Schedule ${messages.length} Message(s)`} isOpen={isOpen} setIsOpen={setIsOpen} maxWidth="xl">
            {messages.length > 0 && (
                <form onSubmit={handleSubmit} className="space-y-5">
                    {!result ? (
                        <>
                            <div>
                                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                    Selected Messages ({messages.length})
                                </label>
                                <div className="mt-1 max-h-40 overflow-y-auto space-y-2 border border-gray-200 dark:border-gray-700 rounded-md p-2">
                                    {messages.map((message) => (
                                        <div
                                            key={message._id}
                                            className="bg-gray-50 dark:bg-black/20 p-2 rounded text-sm border border-gray-100 dark:border-gray-800"
                                        >
                                            <p className="font-medium truncate">{message.title || 'Untitled'}</p>
                                            <p className="text-xs text-gray-500 truncate">{message.content}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <FormDatePicker
                                    id="bulkScheduleDate"
                                    label="Schedule Date"
                                    value={scheduleDate}
                                    onChange={(date) => {
                                        const d = Array.isArray(date) ? date[0] : date;
                                        if (d) {
                                            const year = d.getFullYear();
                                            const month = String(d.getMonth() + 1).padStart(2, '0');
                                            const day = String(d.getDate()).padStart(2, '0');
                                            setScheduleDate(`${year}-${month}-${day}`);
                                        } else {
                                            setScheduleDate('');
                                        }
                                    }}
                                    options={{ enableTime: false, dateFormat: 'Y-m-d', minDate: 'today' }}
                                />
                                <FormTimePicker
                                    id="bulkScheduleTime"
                                    label="Schedule Time"
                                    value={scheduleTime}
                                    onChange={setScheduleTime}
                                />
                            </div>

                            <RecipientSelectionPicker messageId={previewMessageId} onChange={setPicker} />

                            <div className="flex justify-end gap-2 pt-4 border-t">
                                <button type="button" className="btn btn-outline-danger" onClick={handleClose}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-primary gap-2" disabled={isLoading || (picker.mode === 'latest' && !picker.selection.groups?.length)}>
                                    <Clock size={16} />
                                    {isLoading ? 'Scheduling...' : `Schedule ${messages.length} Message(s)`}
                                </button>
                            </div>
                        </>
                    ) : (
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                <SummaryStat label="Scheduled" value={result.summary.messages_scheduled} color="text-green-600" />
                                <SummaryStat label="Failed" value={result.summary.messages_failed} color="text-red-600" />
                                <SummaryStat
                                    label="Est. Recipients"
                                    value={result.summary.total_recipients_estimate}
                                    color="text-gray-700 dark:text-gray-200"
                                />
                            </div>

                            <p className="text-sm bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800 rounded-md p-3 text-blue-700 dark:text-blue-300">
                                All scheduled messages will send on{' '}
                                <span className="font-medium">
                                    {moment(result.summary.scheduled_at).format('MMM D, YYYY h:mm A')}
                                </span>
                                . Track them on the Message Triggers page.
                            </p>

                            <div className="border border-gray-200 dark:border-gray-700 rounded-md max-h-48 overflow-y-auto">
                                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider p-3 border-b border-gray-100 dark:border-gray-800">
                                    Per-message results
                                </p>
                                <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                                    {result.results.map((item) => (
                                        <li key={item.messageId} className="px-3 py-2 text-sm flex justify-between gap-2">
                                            <span className="truncate font-medium">{item.title}</span>
                                            {item.success ? (
                                                <span className="text-green-600 shrink-0">Scheduled</span>
                                            ) : (
                                                <span className="text-red-600 shrink-0 truncate" title={item.error}>
                                                    {item.error || 'Failed'}
                                                </span>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="flex justify-end pt-4 border-t">
                                <button type="button" className="btn btn-primary" onClick={handleClose}>
                                    Done
                                </button>
                            </div>
                        </div>
                    )}
                </form>
            )}
        </GenericModal>
    );
};

const SummaryStat: React.FC<{ label: string; value: number; color: string }> = ({ label, value, color }) => (
    <div className="bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-700 rounded-md p-3 text-center">
        <p className={`text-2xl font-bold ${color}`}>{value}</p>
        <p className="text-xs text-gray-500 uppercase tracking-wider">{label}</p>
    </div>
);

export default BulkScheduleModal;
