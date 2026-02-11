import { IRecipient } from '@/types/recipient';
import { zodResolver } from '@hookform/resolvers/zod';
import React from 'react'
import { z } from 'zod';


interface RecipientFormProps {
    recipientToEdit?: IRecipient | null;
    onClose: () => void;
}

const recipientSchema = z.object({
    phoneNumber: z.string().min(1, 'Phone number is required'),
    languageCode: z.string().min(1, 'Language code is required'),
    location: z.string().min(1, 'Location is required'),
    optInStatus: z.boolean().default(true),
    isActive: z.boolean().default(true),
})

const RecipientForm: React.FC<RecipientFormProps> = ({ recipientToEdit, onClose }) => {
    const isEditMode = Boolean(recipientToEdit);

    const {control, handleSubmit, reset, formState: {errors, isSubmitting}} = useForm<z.infer<typeof recipientSchema>>({
        resolver: zodResolver(recipientSchema),
        defaultValues: {
            phoneNumber: '',
            languageCode: 'so',
            location: '',
            optInStatus: true,
            isActive: true,
        },
    });
  return (
    <div>RecipientForm</div>
  )
}

export default RecipientForm