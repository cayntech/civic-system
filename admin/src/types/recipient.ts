export interface IRecipient {
    _id: string;
    name?: string;
    phoneNumber: string;
    location?: string;
    age?: number;
    optInStatus: boolean;
    isActive: boolean;
    groupIds?: string[];
    gender?: string;
    createdAt: string;
    updatedAt: string;
}

export interface IBulkUploadError {
    row: number;
    phone_number: string;
    error: string;
}

export interface IBulkUploadSummary {
    total_rows: number;
    inserted: number;
    skipped: number;
    duplicates: number;
    invalid_rows: number;
}

export interface IBulkUploadResponse {
    success: boolean;
    message: string;
    summary: IBulkUploadSummary;
    errors: IBulkUploadError[];
}
