import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Clock } from 'lucide-react';
import GenericModal from '../../../components/GenericModal';
import FormDatePicker from '../../../components/form/FormDatePicker';
import FormTimePicker from '../../../components/form/FormTimePicker';
import { useScheduleMessageMutation } from '../../../store/api/smsMessageApi';
import { ISmsMessage } from '../../../types/smsMessage';
import RecipientSelectionPicker, { PickerValue } from './RecipientSelectionPicker';

interface ScheduleModalProps {
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
    message: ISmsMessage | null;
}

const ScheduleModal: React.FC<ScheduleModalProps> = ({ isOpen, setIsOpen, message }) => {
    const [scheduleDate, setScheduleDate] = useState('');
    const [scheduleTime, setScheduleTime] = useState('');
    const [picker, setPicker] = useState<PickerValue>({ mode: 'single', recipientId: '', selection: {} });

    const [scheduleMessage, { isLoading }] = useScheduleMessageMutation();

    useEffect(() => {
        if (!isOpen) {
            setScheduleDate('');
            setScheduleTime('');
            setPicker({ mode: 'single', recipientId: '', selection: {} });
        }
    }, [isOpen]);

    const handleClose = () => setIsOpen(false);

    const formatScheduledAt = (date: string, time: string) => {
        if (!date || !time) return '';
        return `${date}T${time}:00.00+03:00`;
    };

    const hasSelection = (): boolean => {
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
        if (!message) return;
        if (!scheduleDate || !scheduleTime) {
            toast.error('Please select both date and time');
            return;
        }
        if (!hasSelection()) {
            toast.error('Please select recipients');
            return;
        }

        try {
            await scheduleMessage({
                id: message._id,
                data: { ...picker.selection, scheduledAt: formatScheduledAt(scheduleDate, scheduleTime) },
            }).unwrap();
            toast.success('Message scheduled successfully');
            handleClose();
        } catch (error: any) {
            toast.error(error?.data?.message || 'Failed to schedule message');
        }
    };

    return (
        <GenericModal title="Schedule Message" isOpen={isOpen} setIsOpen={setIsOpen} maxWidth="xl">
            {message && (
                <form onSubmit={handleSubmit} className="space-y-5">
                    {/* Message preview */}
                    <div>
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Message Preview</label>
                        <div className="bg-gray-100 dark:bg-black/20 p-3 rounded-md mt-1 border border-gray-200 dark:border-gray-700">
                            <p className="font-medium text-sm mb-1">{message.title}</p>
                            <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormDatePicker
                            id="scheduleDate"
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
                            id="scheduleTime"
                            label="Schedule Time"
                            value={scheduleTime}
                            onChange={setScheduleTime}
                        />
                    </div>

                    <RecipientSelectionPicker messageId={message._id} onChange={setPicker} />

                    <div className="flex justify-end gap-2 pt-4 border-t">
                        <button type="button" className="btn btn-outline-danger" onClick={handleClose}>
                            Cancel
                        </button>
                        <button type="submit" className="btn btn-primary gap-2" disabled={isLoading || (picker.mode === 'latest' && !picker.selection.groups?.length)}>
                            <Clock size={16} />
                            {isLoading ? 'Scheduling...' : 'Schedule Message'}
                        </button>
                    </div>
                </form>
            )}
        </GenericModal>
    );
};

export default ScheduleModal;
