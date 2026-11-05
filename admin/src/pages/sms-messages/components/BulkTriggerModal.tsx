import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Send } from 'lucide-react';
import GenericModal from '../../../components/GenericModal';
import { useConfirmDialog } from '../../../hooks/useConfirmDialog';
import {
    useTriggerMultipleMessagesMutation,
    usePreviewRecipientsMutation,
} from '../../../store/api/smsMessageApi';
import { ISmsMessage, IMultiTriggerSummary } from '../../../types/smsMessage';
import RecipientSelectionPicker, { PickerValue } from './RecipientSelectionPicker';

interface BulkTriggerModalProps {
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
    messages: ISmsMessage[];
    onComplete?: () => void;
}

const BulkTriggerModal: React.FC<BulkTriggerModalProps> = ({ isOpen, setIsOpen, messages, onComplete }) => {
    const [picker, setPicker] = useState<PickerValue>({ mode: 'single', recipientId: '', selection: {} });
    const [result, setResult] = useState<IMultiTriggerSummary | null>(null);

    const { confirmAction } = useConfirmDialog();
    const [triggerMultiple, { isLoading }] = useTriggerMultipleMessagesMutation();
    const [previewRecipients] = usePreviewRecipientsMutation();

    const previewMessageId = messages[0]?._id;

    useEffect(() => {
        if (!isOpen) {
            setResult(null);
            setPicker({ mode: 'single', recipientId: '', selection: {} });
        }
    }, [isOpen]);

    const handleClose = () => {
        setIsOpen(false);
        if (result) onComplete?.();
    };

    const hasBulkSelection = (): boolean => {
        const sel = picker.selection;
        return Boolean(
            sel.targetAll ||
            sel.recipientIds?.length ||
            sel.groups?.length ||
            sel.locations?.length ||
            (sel.filter && Object.values(sel.filter).some((v) => v)),
        );
    };

    const handleSend = async () => {
        if (messages.length === 0) return;

        if (picker.mode === 'single') {
            if (!picker.recipientId) {
                toast.error('Please select a recipient');
                return;
            }

            const confirmed = await confirmAction({
                title: 'Send Multiple Messages',
                text: `You are about to send ${messages.length} message(s) to 1 recipient. Do you want to continue?`,
                confirmButtonText: 'Send Now',
            });
            if (!confirmed) return;

            try {
                const res = await triggerMultiple({
                    messageIds: messages.map((m) => m._id),
                    recipientId: picker.recipientId,
                    data: {},
                }).unwrap();
                setResult(res);
                toast.success(res.message);
            } catch (error: any) {
                toast.error(error?.data?.message || 'Failed to trigger messages');
            }
            return;
        }

        if (!hasBulkSelection()) {
            toast.error('Please select recipients');
            return;
        }

        let estimate = 0;
        if (previewMessageId) {
            try {
                const preview = await previewRecipients({ id: previewMessageId, data: picker.selection }).unwrap();
                estimate = preview.deliverable;
            } catch {
                estimate = 0;
            }
        }

        if (estimate === 0) {
            toast.error('No deliverable recipients for this selection');
            return;
        }

        const totalSms = messages.length * estimate;
        const confirmed = await confirmAction({
            title: 'Send Multiple Messages',
            text: `You are about to send ${messages.length} message(s) to ${estimate} recipient(s)${picker.listName ? ` in "${picker.listName}"` : ''} (${totalSms} SMS total). Do you want to continue?`,
            confirmButtonText: 'Send Now',
        });
        if (!confirmed) return;

        try {
            const res = await triggerMultiple({
                messageIds: messages.map((m) => m._id),
                data: picker.selection,
            }).unwrap();
            setResult(res);
            toast.success(res.message);
        } catch (error: any) {
            toast.error(error?.data?.message || 'Failed to trigger messages');
        }
    };

    return (
        <GenericModal title={`Trigger ${messages.length} Message(s)`} isOpen={isOpen} setIsOpen={setIsOpen} maxWidth="xl">
            {messages.length > 0 && (
                <div className="space-y-5">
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

                            <RecipientSelectionPicker messageId={previewMessageId} onChange={setPicker} />

                            <div className="flex justify-end gap-2 pt-4 border-t">
                                <button type="button" className="btn btn-outline-danger" onClick={handleClose}>
                                    Cancel
                                </button>
                                <button type="button" className="btn btn-primary gap-2" onClick={handleSend} disabled={isLoading || (picker.mode === 'latest' && !picker.selection.groups?.length)}>
                                    <Send size={16} />
                                    {isLoading ? 'Sending...' : `Send ${messages.length} Message(s)`}
                                </button>
                            </div>
                        </>
                    ) : (
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                <SummaryStat label="Messages" value={result.summary.messages_triggered} color="text-gray-700 dark:text-gray-200" />
                                <SummaryStat label="Queued" value={result.summary.queued} color="text-blue-600" />
                                <SummaryStat label="Sent" value={result.summary.sent} color="text-green-600" />
                                <SummaryStat label="Failed" value={result.summary.failed + result.summary.messages_failed} color="text-red-600" />
                            </div>

                            {result.summary.queued > 0 && (
                                <p className="text-sm bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800 rounded-md p-3 text-blue-700 dark:text-blue-300">
                                    {result.summary.queued} SMS queued for delivery. Track progress on the Message Triggers page.
                                </p>
                            )}

                            <div className="border border-gray-200 dark:border-gray-700 rounded-md max-h-48 overflow-y-auto">
                                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider p-3 border-b border-gray-100 dark:border-gray-800">
                                    Per-message results
                                </p>
                                <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                                    {result.results.map((item) => (
                                        <li key={item.messageId} className="px-3 py-2 text-sm flex justify-between gap-2">
                                            <span className="truncate font-medium">{item.title}</span>
                                            {item.success ? (
                                                <span className="text-green-600 shrink-0">Queued</span>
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
                </div>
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

export default BulkTriggerModal;
