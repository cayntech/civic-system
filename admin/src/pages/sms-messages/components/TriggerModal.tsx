import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Send } from 'lucide-react';
import GenericModal from '../../../components/GenericModal';
import { useConfirmDialog } from '../../../hooks/useConfirmDialog';
import {
    useTriggerSingleMessageMutation,
    useTriggerBulkMessageMutation,
    usePreviewRecipientsMutation,
} from '../../../store/api/smsMessageApi';
import { ISmsMessage, ITriggerSummary } from '../../../types/smsMessage';
import RecipientSelectionPicker, { PickerValue } from './RecipientSelectionPicker';

interface TriggerModalProps {
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
    message: ISmsMessage | null;
}

const TriggerModal: React.FC<TriggerModalProps> = ({ isOpen, setIsOpen, message }) => {
    const [picker, setPicker] = useState<PickerValue>({ mode: 'single', recipientId: '', selection: {} });
    const [result, setResult] = useState<ITriggerSummary | null>(null);

    const { confirmAction } = useConfirmDialog();
    const [triggerSingle, { isLoading: isSendingSingle }] = useTriggerSingleMessageMutation();
    const [triggerBulk, { isLoading: isSendingBulk }] = useTriggerBulkMessageMutation();
    const [previewRecipients] = usePreviewRecipientsMutation();

    const isSending = isSendingSingle || isSendingBulk;

    useEffect(() => {
        if (!isOpen) {
            setResult(null);
            setPicker({ mode: 'single', recipientId: '', selection: {} });
        }
    }, [isOpen]);

    const handleClose = () => setIsOpen(false);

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
        if (!message) return;

        if (picker.mode === 'single') {
            if (!picker.recipientId) {
                toast.error('Please select a recipient');
                return;
            }
            try {
                const res = await triggerSingle({ id: message._id, recipientId: picker.recipientId }).unwrap();
                setResult(res);
                if (res.success) toast.success('Message sent');
                else toast.error(res.errors?.[0]?.error || 'Message not sent');
            } catch (error: any) {
                toast.error(error?.data?.message || 'Failed to send message');
            }
            return;
        }

        if (!hasBulkSelection()) {
            toast.error('Please select recipients');
            return;
        }

        // Bulk / all / filter: confirm reach first.
        let estimate = 0;
        try {
            const preview = await previewRecipients({ id: message._id, data: picker.selection }).unwrap();
            estimate = preview.deliverable;
        } catch {
            estimate = 0;
        }

        if (estimate === 0) {
            toast.error('No deliverable recipients for this selection');
            return;
        }

        const confirmed = await confirmAction({
            title: 'Send Bulk Message',
            text: `You are about to send this message to ${estimate} recipients${picker.listName ? ` in "${picker.listName}"` : ''}. Do you want to continue?`,
            confirmButtonText: 'Send Now',
        });
        if (!confirmed) return;

        try {
            const res = await triggerBulk({ id: message._id, data: picker.selection }).unwrap();
            setResult(res);
            toast.success(res.message || 'Bulk trigger queued');
        } catch (error: any) {
            toast.error(error?.data?.message || 'Failed to trigger message');
        }
    };

    return (
        <GenericModal title="Trigger Message" isOpen={isOpen} setIsOpen={setIsOpen} maxWidth="xl">
            {message && (
                <div className="space-y-5">
                    {/* Message preview */}
                    <div>
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Message Preview</label>
                        <div className="bg-gray-100 dark:bg-black/20 p-3 rounded-md mt-1 border border-gray-200 dark:border-gray-700">
                            <p className="font-medium text-sm mb-1">{message.title}</p>
                            <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                        </div>
                    </div>

                    {!result ? (
                        <>
                            <RecipientSelectionPicker messageId={message._id} onChange={setPicker} />

                            <div className="flex justify-end gap-2 pt-4 border-t">
                                <button type="button" className="btn btn-outline-danger" onClick={handleClose}>
                                    Cancel
                                </button>
                                <button type="button" className="btn btn-primary gap-2" onClick={handleSend} disabled={isSending || (picker.mode === 'latest' && !picker.selection.groups?.length)}>
                                    <Send size={16} />
                                    {isSending
                                        ? 'Sending...'
                                        : picker.mode === 'single'
                                            ? 'Send Now'
                                            : 'Send Bulk'}
                                </button>
                            </div>
                        </>
                    ) : (
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                <SummaryStat label="Total" value={result.summary.total_recipients} color="text-gray-700 dark:text-gray-200" />
                                <SummaryStat label="Sent" value={result.summary.sent} color="text-green-600" />
                                <SummaryStat label="Failed" value={result.summary.failed} color="text-red-600" />
                                <SummaryStat label="Skipped" value={result.summary.skipped} color="text-amber-600" />
                            </div>

                            {typeof result.summary.queued === 'number' && result.summary.queued > 0 && (
                                <p className="text-sm bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800 rounded-md p-3 text-blue-700 dark:text-blue-300">
                                    {result.summary.queued} message(s) queued for delivery. Track progress on the Message Triggers page.
                                </p>
                            )}

                            {result.errors && result.errors.length > 0 && (
                                <div className="border border-red-100 dark:border-red-800 rounded-md p-3 max-h-48 overflow-y-auto">
                                    <p className="text-xs font-semibold text-red-600 uppercase mb-2">Skipped / Errors</p>
                                    <ul className="space-y-1 text-sm">
                                        {result.errors.map((e, i) => (
                                            <li key={i} className="text-gray-600 dark:text-gray-300">
                                                <span className="font-mono">{e.phone_number || e.recipient_id}</span>: {e.error}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}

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

export default TriggerModal;
