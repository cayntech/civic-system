import ActionButton from '@/components/ActionButton';
import FileUpload from '@/components/form/FileUpload';
import {
    downloadRecipientSampleExcel,
    isValidExcelFile,
} from '@/utility/recipientBulkUpload';
import { useBulkUploadRecipientsMutation } from '@/store/api/recipientApi';
import { IBulkUploadResponse } from '@/types/recipient';
import { Download } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

interface RecipientBulkUploadFormProps {
    onClose: () => void;
}

const RecipientBulkUploadForm: React.FC<RecipientBulkUploadFormProps> = ({ onClose }) => {
    const [file, setFile] = useState<File | null>(null);
    const [fileError, setFileError] = useState<string | null>(null);
    const [uploadResult, setUploadResult] = useState<IBulkUploadResponse | null>(null);

    const [bulkUpload, { isLoading }] = useBulkUploadRecipientsMutation();

    useEffect(() => {
        return () => {
            setFile(null);
            setFileError(null);
            setUploadResult(null);
        };
    }, []);

    const handleFileChange = (selectedFile: File | null) => {
        setFile(selectedFile);
        setFileError(null);
        setUploadResult(null);
    };

    const handleDownloadSample = () => {
        downloadRecipientSampleExcel();
    };

    const validateFile = (): boolean => {
        if (!file) {
            setFileError('Please select an Excel file to upload.');
            return false;
        }

        if (!isValidExcelFile(file)) {
            setFileError('Invalid file type. Only .xlsx and .xls files are allowed.');
            return false;
        }

        if (file.size > MAX_FILE_SIZE_BYTES) {
            setFileError('File is too large. Maximum allowed size is 5 MB.');
            return false;
        }

        setFileError(null);
        return true;
    };

    const handleUpload = async () => {
        if (!validateFile() || !file) {
            return;
        }

        try {
            const result = await bulkUpload(file).unwrap();
            setUploadResult(result);
            toast.success(result.message || 'Bulk upload completed');
        } catch (error: any) {
            toast.error(error?.data?.message || error?.message || 'Upload failed');
        }
    };

    return (
        <div className="space-y-5">
            <FileUpload
                id="recipient-bulk-upload"
                label="Excel File"
                accept=".xlsx,.xls"
                value={file}
                onChange={handleFileChange}
                error={fileError}
                required
                disabled={isLoading}
                helpText="Accepted formats: .xlsx, .xls only. Required columns: phone_number, language_code, gender. name, opt_in_status and active_status are optional (default: Opted In, Active)."
                placeholder="Drop your Excel file here or click to browse"
            />

            <div className="flex flex-wrap gap-2">
                <button
                    type="button"
                    className="btn btn-outline-primary gap-2"
                    onClick={handleDownloadSample}
                    disabled={isLoading}
                >
                    <Download size={16} />
                    Download Sample Excel
                </button>
            </div>

            {uploadResult && (
                <div className="rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 p-4 space-y-3">
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Upload Completed</h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                        <div>
                            <span className="text-gray-500 dark:text-gray-400">Total Rows:</span>{' '}
                            <span className="font-medium dark:text-gray-200">{uploadResult.summary.total_rows}</span>
                        </div>
                        <div>
                            <span className="text-gray-500 dark:text-gray-400">Inserted:</span>{' '}
                            <span className="font-medium text-green-600 dark:text-green-400">{uploadResult.summary.inserted}</span>
                        </div>
                        <div>
                            <span className="text-gray-500 dark:text-gray-400">Skipped:</span>{' '}
                            <span className="font-medium dark:text-gray-200">{uploadResult.summary.skipped}</span>
                        </div>
                        <div>
                            <span className="text-gray-500 dark:text-gray-400">Duplicates:</span>{' '}
                            <span className="font-medium dark:text-gray-200">{uploadResult.summary.duplicates}</span>
                        </div>
                        <div>
                            <span className="text-gray-500 dark:text-gray-400">Invalid Rows:</span>{' '}
                            <span className="font-medium text-red-600 dark:text-red-400">{uploadResult.summary.invalid_rows}</span>
                        </div>
                    </div>

                    {uploadResult.errors.length > 0 && (
                        <div className="overflow-x-auto mt-3">
                            <table className="min-w-full text-sm border border-gray-200 dark:border-gray-700 rounded-md">
                                <thead className="bg-gray-100 dark:bg-gray-900">
                                    <tr>
                                        <th className="px-3 py-2 text-left font-medium text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-gray-700">
                                            Row
                                        </th>
                                        <th className="px-3 py-2 text-left font-medium text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-gray-700">
                                            Phone Number
                                        </th>
                                        <th className="px-3 py-2 text-left font-medium text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-gray-700">
                                            Error
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {uploadResult.errors.map((err, index) => (
                                        <tr key={`${err.row}-${index}`} className="border-b border-gray-200 dark:border-gray-700 last:border-0">
                                            <td className="px-3 py-2 dark:text-gray-300">{err.row}</td>
                                            <td className="px-3 py-2 dark:text-gray-300">{err.phone_number || '-'}</td>
                                            <td className="px-3 py-2 text-red-600 dark:text-red-400">{err.error}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            <div className="flex justify-end mt-8">
                <ActionButton
                    type="button"
                    variant="outline-danger"
                    onClick={onClose}
                    isLoading={false}
                    displayText="Cancel"
                    disabled={isLoading}
                />
                <ActionButton
                    type="button"
                    variant="primary"
                    onClick={handleUpload}
                    isLoading={isLoading}
                    loadingText="Uploading..."
                    displayText="Upload"
                    className="ltr:ml-4 rtl:mr-4"
                    disabled={isLoading}
                />
            </div>
        </div>
    );
};

export default RecipientBulkUploadForm;
