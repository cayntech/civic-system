import React, { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { toast } from 'sonner';
import GenericModal from '../../../components/GenericModal';
import FormInput from '../../../components/form/FormInput';
import FormTextarea from '../../../components/form/FormTextarea';
import FormSelect from '../../../components/form/FormSelect';
import { ISmsMessage, SmsMessageType, SmsMessageStatus } from '../../../types/smsMessage';
import { useCreateSmsMessageMutation, useUpdateSmsMessageMutation } from '../../../store/api/smsMessageApi';
import { useGetAllCampaignsQuery } from '../../../store/api/campaignApi';

interface SmsMessageFormProps {
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
    messageToEdit?: ISmsMessage | null;
}

interface SmsMessageFormData {
    campaign: string;
    title: string;
    content: string;
    messageType: SmsMessageType;
    languageCode: string;
    status: SmsMessageStatus;
}

const languageOptions = [
    { value: 'so', label: 'Somali (so)' },
    { value: 'en', label: 'English (en)' },
    { value: 'ar', label: 'Arabic (ar)' },
];

const statusOptions = [
    { value: SmsMessageStatus.DRAFT, label: 'Draft' },
    { value: SmsMessageStatus.READY, label: 'Ready' },
    { value: SmsMessageStatus.ARCHIVED, label: 'Archived' },
];

const SmsMessageForm: React.FC<SmsMessageFormProps> = ({ isOpen, setIsOpen, messageToEdit }) => {
    const { control, handleSubmit, reset, formState: { errors } } = useForm<SmsMessageFormData>({
        defaultValues: {
            campaign: '',
            title: '',
            content: '',
            messageType: SmsMessageType.EDUCATION,
            languageCode: 'so',
            status: SmsMessageStatus.DRAFT,
        },
    });

    const [createMessage, { isLoading: isCreating }] = useCreateSmsMessageMutation();
    const [updateMessage, { isLoading: isUpdating }] = useUpdateSmsMessageMutation();
    const { data: campaignsData, isLoading: isLoadingCampaigns } = useGetAllCampaignsQuery({});

    const campaignOptions = campaignsData?.docs?.map((c: any) => ({
        value: c._id,
        label: c.name,
    })) || [];

    const messageTypeOptions = Object.values(SmsMessageType).map((type) => ({
        value: type,
        label: type.charAt(0).toUpperCase() + type.slice(1),
    }));

    useEffect(() => {
        if (messageToEdit) {
            reset({
                campaign: typeof messageToEdit.campaign === 'object' ? messageToEdit.campaign._id : messageToEdit.campaign,
                title: messageToEdit.title || '',
                content: messageToEdit.content,
                messageType: messageToEdit.messageType,
                languageCode: messageToEdit.languageCode || 'so',
                status: messageToEdit.status || SmsMessageStatus.DRAFT,
            });
        } else {
            reset({
                campaign: '',
                title: '',
                content: '',
                messageType: SmsMessageType.EDUCATION,
                languageCode: 'so',
                status: SmsMessageStatus.DRAFT,
            });
        }
    }, [messageToEdit, reset, isOpen]);

    const handleClose = () => {
        setIsOpen(false);
        reset();
    };

    const onSubmit = async (data: SmsMessageFormData) => {
        try {
            if (messageToEdit) {
                await updateMessage({ id: messageToEdit._id, data }).unwrap();
                toast.success('Message updated successfully');
            } else {
                await createMessage(data).unwrap();
                toast.success('Message saved successfully');
            }
            handleClose();
        } catch (error: any) {
            toast.error(error?.data?.message || error.message || 'Failed to save message');
        }
    };

    return (
        <GenericModal
            title={messageToEdit ? 'Edit Message' : 'Create Message'}
            isOpen={isOpen}
            setIsOpen={setIsOpen}
            maxWidth="xl"
        >
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    Saving a message stores it for later. To send it, use the <span className="font-semibold">Trigger</span> or <span className="font-semibold">Schedule</span> action.
                </p>

                <Controller
                    name="title"
                    control={control}
                    rules={{ required: 'Title is required' }}
                    render={({ field }) => (
                        <FormInput
                            id="title"
                            type="text"
                            label="Title"
                            placeholder="e.g. Voter Registration Reminder"
                            error={errors.title?.message}
                            {...field}
                        />
                    )}
                />

                <Controller
                    name="campaign"
                    control={control}
                    rules={{ required: 'Campaign is required' }}
                    render={({ field }) => (
                        <FormSelect
                            id="campaign"
                            label="Campaign"
                            options={campaignOptions}
                            error={errors.campaign?.message}
                            disabled={isLoadingCampaigns}
                            {...field}
                        />
                    )}
                />

                <Controller
                    name="content"
                    control={control}
                    rules={{ required: 'Message body is required' }}
                    render={({ field }) => (
                        <FormTextarea
                            id="content"
                            label="Message Body"
                            placeholder="Enter SMS content..."
                            rows={4}
                            error={errors.content?.message}
                            {...field}
                            value={field.value || ''}
                        />
                    )}
                />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Controller
                        name="messageType"
                        control={control}
                        rules={{ required: 'Type is required' }}
                        render={({ field }) => (
                            <FormSelect
                                id="messageType"
                                label="Message Type"
                                options={messageTypeOptions}
                                error={errors.messageType?.message}
                                {...field}
                            />
                        )}
                    />

                    <Controller
                        name="languageCode"
                        control={control}
                        render={({ field }) => (
                            <FormSelect
                                id="languageCode"
                                label="Language"
                                options={languageOptions}
                                {...field}
                            />
                        )}
                    />

                    <Controller
                        name="status"
                        control={control}
                        render={({ field }) => (
                            <FormSelect
                                id="status"
                                label="Status"
                                options={statusOptions}
                                {...field}
                            />
                        )}
                    />
                </div>

                <div className="flex justify-end gap-2 mt-6 pt-4 border-t">
                    <button type="button" className="btn btn-outline-danger" onClick={handleClose}>
                        Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={isCreating || isUpdating}>
                        {isCreating || isUpdating ? 'Saving...' : 'Save Message'}
                    </button>
                </div>
            </form>
        </GenericModal>
    );
};

export default SmsMessageForm;
