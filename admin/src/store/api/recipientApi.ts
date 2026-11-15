import { BaseApi } from "./baseApi"
import { IBulkUploadResponse, IRecipient } from "@/types/recipient"
import { excelDownloadHandler } from '@/utility/downloadExcel';

export { downloadRecipientSampleExcel } from "@/utility/recipientBulkUpload"


class RecipientApi extends BaseApi<IRecipient> {
    constructor() {
        super('/recipients', {
            reducerPath: 'recipientApi',
            tagType: 'recipients',
        });
    }

    createApi() {
        const baseApi = super.createApi();
        return baseApi.injectEndpoints({
            endpoints: (builder) => ({
                exportRecipientsExcel: builder.mutation<null, void>({
                    query: () => ({
                        url: `${this.endpoint}/export`,
                        responseHandler: excelDownloadHandler('Recipients.xlsx'),
                    }),
                }),
                bulkUploadRecipients: builder.mutation<IBulkUploadResponse, File>({
                    query: (file) => {
                        const formData = new FormData();
                        formData.append('file', file);

                        return {
                            url: `${this.endpoint}/bulk-upload`,
                            method: 'POST',
                            body: formData,
                        };
                    },
                    invalidatesTags: [{ type: 'recipients', id: 'LIST' }],
                }),
            }),
        });
    }
}

export const recipientApi = new RecipientApi().createApi();


export const {
    useExportRecipientsExcelMutation,
    useGetAllQuery: useGetAllRecipientsQuery,
    useGetByIdQuery: useGetRecipientByIdQuery,
    useCreateMutation: useCreateRecipientMutation,
    useUpdateMutation: useUpdateRecipientMutation,
    useDeleteMutation: useDeleteRecipientMutation,
    useBulkDeleteMutation: useBulkDeleteRecipientsMutation,
    useBulkUploadRecipientsMutation,
} = recipientApi;
