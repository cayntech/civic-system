import { useCreateRecipientMutation, useUpdateRecipientMutation } from '../../../store/api/recipientApi';
import { IRecipient } from '../../../types/recipient';
import ActionButton from '../../../components/ActionButton';
import FormInput from '../../../components/form/FormInput';
import FormSelect from '../../../components/form/FormSelect';
import { zodResolver } from '@hookform/resolvers/zod';
import React, { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

interface RecipientFormProps {
    recipientToEdit?: IRecipient | null;
    onClose: () => void;
}

const recipientSchema = z.object({
    name: z.string().optional(),
    phoneNumber: z.string().min(1, 'Phone number is required'),
    location: z.string().optional(),
    age: z.string().optional().refine((value) => !value || (/^\d+$/.test(value) && Number(value) <= 120), 'Age must be a whole number from 0 to 120'),
    gender: z.string().optional(),
    optInStatus: z.coerce.boolean(),
    isActive: z.coerce.boolean(),
});

type RecipientFormData = z.infer<typeof recipientSchema>;

const RecipientForm: React.FC<RecipientFormProps> = ({ recipientToEdit, onClose }) => {
    const isEditMode = Boolean(recipientToEdit);

    const {
        control,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<RecipientFormData>({
        resolver: zodResolver(recipientSchema),
        defaultValues: {
            name: '',
            phoneNumber: '',
            location: '',
            age: '',
            gender: '',
            optInStatus: true,
            isActive: true,
        },
    });

    const [createRecipient] = useCreateRecipientMutation();
    const [updateRecipient] = useUpdateRecipientMutation();

    useEffect(() => {
        if (recipientToEdit) {
            reset({
                name: recipientToEdit.name || '',
                phoneNumber: recipientToEdit.phoneNumber,
                location: recipientToEdit.location || '',
                age: recipientToEdit.age !== undefined ? String(recipientToEdit.age) : '',
                gender: recipientToEdit.gender || '',
                optInStatus: recipientToEdit.optInStatus,
                isActive: recipientToEdit.isActive,
            });
        }
    }, [recipientToEdit, reset]);

    const onSubmit = async (data: RecipientFormData) => {
        try {
            const { age, location, ...rest } = data;
            const payload = {
                ...rest,
                location: location || undefined,
                age: age ? Number(age) : undefined,
            };

            if (isEditMode && recipientToEdit) {
                await updateRecipient({ id: recipientToEdit._id, data: payload }).unwrap();
                toast.success('Recipient updated successfully');
            } else {
                await createRecipient(payload).unwrap();
                toast.success('Recipient created successfully');
            }
            onClose();
            reset();
        } catch (error: any) {
            toast.error(error?.data?.message || 'An error occurred');
        }
    };

    return (
        <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Controller
                    name="name"
                    control={control}
                    render={({ field }) => (
                        <FormInput
                            id="name"
                            type="text"
                            label="Name"
                            error={errors.name?.message}
                            placeholder="Enter recipient name"
                            disabled={isSubmitting}
                            {...field}
                            value={field.value || ''}
                        />
                    )}
                />

                <Controller
                    name="phoneNumber"
                    control={control}
                    render={({ field }) => (
                        <FormInput
                            id="phoneNumber"
                            type="text"
                            label="Phone Number"
                            error={errors.phoneNumber?.message}
                            placeholder="Enter phone number"
                            disabled={isSubmitting}
                            {...field}
                        />
                    )}
                />

                <Controller
                    name="location"
                    control={control}
                    render={({ field }) => (
                        <FormInput
                            id="location"
                            type="text"
                            label="Location"
                            error={errors.location?.message}
                            placeholder="Enter location"
                            disabled={isSubmitting}
                            {...field}
                            value={field.value || ''}
                        />
                    )}
                />

                <Controller
                    name="age"
                    control={control}
                    render={({ field }) => (
                        <FormInput
                            id="age"
                            type="number"
                            label="Age"
                            error={errors.age?.message}
                            placeholder="Enter age"
                            min={0}
                            max={120}
                            disabled={isSubmitting}
                            {...field}
                            value={field.value || ''}
                        />
                    )}
                />

                <Controller
                    name="gender"
                    control={control}
                    render={({ field }) => (
                        <FormSelect
                            id="gender"
                            label="Gender"
                            error={errors.gender?.message}
                            disabled={isSubmitting}
                            options={[
                                { value: '', label: 'Select Gender' },
                                { value: 'male', label: 'Male' },
                                { value: 'female', label: 'Female' },
                            ]}
                            {...field}
                            value={field.value || ''}
                            onBlur={field.onBlur}
                        />
                    )}
                />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Controller
                    name="optInStatus"
                    control={control}
                    render={({ field }) => (
                        <FormSelect
                            id="optInStatus"
                            label="Opt-In Status"
                            error={errors.optInStatus?.message}
                            disabled={isSubmitting}
                            options={[
                                { value: 'true', label: 'Opted In' },
                                { value: 'false', label: 'Opted Out' },
                            ]}
                            {...field}
                            value={String(field.value)}
                            onChange={(value: string) => field.onChange(value === 'true')}
                        />
                    )}
                />

                <Controller
                    name="isActive"
                    control={control}
                    render={({ field }) => (
                        <FormSelect
                            id="isActive"
                            label="Active Status"
                            error={errors.isActive?.message}
                            disabled={isSubmitting}
                            options={[
                                { value: 'true', label: 'Active' },
                                { value: 'false', label: 'Inactive' },
                            ]}
                            {...field}
                            value={String(field.value)}
                            onChange={(value: string) => field.onChange(value === 'true')}
                        />
                    )}
                />
            </div>

            <div className="flex justify-end mt-8">
                <ActionButton type="button" variant="outline-danger" onClick={onClose} isLoading={false} displayText="Cancel" disabled={isSubmitting} />
                <ActionButton
                    type="submit"
                    variant="primary"
                    isLoading={isSubmitting}
                    loadingText={isEditMode ? 'Updating...' : 'Saving...'}
                    displayText={isEditMode ? 'Update' : 'Save'}
                    className="ltr:ml-4 rtl:mr-4"
                />
            </div>
        </form>
    );
};

export default RecipientForm;
