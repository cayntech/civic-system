import { GenericModal } from '@/components';
import React from 'react';
import RecipientBulkUploadForm from './RecipientBulkUploadForm';

interface RecipientBulkUploadModalProps {
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
}

const RecipientBulkUploadModal: React.FC<RecipientBulkUploadModalProps> = ({ isOpen, setIsOpen }) => {
    const handleClose = () => setIsOpen(false);

    return (
        <GenericModal isOpen={isOpen} setIsOpen={setIsOpen} title="Bulk Upload Recipients" maxWidth="xl">
            {isOpen ? <RecipientBulkUploadForm onClose={handleClose} /> : null}
        </GenericModal>
    );
};

export default RecipientBulkUploadModal;
