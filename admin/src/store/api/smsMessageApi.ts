import { BaseApi } from "./baseApi";
import {
    ISmsMessage,
    IMessageTarget,
    IMessageTrigger,
    IRecipientSelection,
    ITriggerSummary,
    IMultiTriggerSummary,
    IMultiScheduleSummary,
    IRecipientPreview,
    ISmsDeliveryLog,
} from "@/types/smsMessage";
import { IApiResponse, IQueryParams } from "@/types/api";
import { formatQueryParams } from "../../utils";

class SmsMessageApi extends BaseApi<ISmsMessage> {
    constructor() {
        super('/sms-messages', {
            reducerPath: 'smsMessageApi',
            tagType: 'SmsMessages',
        });
    }

    createApi() {
        const baseApi = super.createApi();
        return baseApi.injectEndpoints({
            endpoints: (builder) => ({
                addTarget: builder.mutation<IMessageTarget, any>({
                    query: ({ id, data }) => ({
                        url: `${this.endpoint}/${id}/targets`,
                        method: 'POST',
                        body: data,
                    }),
                    invalidatesTags: (result, error, { id }) => [{ type: this.config.tagType, id }],
                }),
                getTargets: builder.query<IMessageTarget[], string>({
                    query: (id) => `${this.endpoint}/${id}/targets`,
                    providesTags: (result, error, id) => [{ type: this.config.tagType, id: `TARGETS_${id}` }],
                }),
                removeTarget: builder.mutation<void, string>({
                    query: (targetId) => ({
                        url: `${this.endpoint}/targets/${targetId}`,
                        method: 'DELETE',
                    }),
                    invalidatesTags: [{ type: this.config.tagType, id: 'LIST' }],
                }),
                getRecipientCount: builder.query<{ count: number }, string>({
                    query: (id) => `${this.endpoint}/${id}/recipients/count`,
                }),
                previewRecipients: builder.mutation<IRecipientPreview, { id: string; data: IRecipientSelection }>({
                    query: ({ id, data }) => ({
                        url: `${this.endpoint}/${id}/recipients/preview`,
                        method: 'POST',
                        body: data,
                    }),
                }),
                triggerSingleMessage: builder.mutation<ITriggerSummary, { id: string; recipientId: string }>({
                    query: ({ id, recipientId }) => ({
                        url: `${this.endpoint}/${id}/trigger-single`,
                        method: 'POST',
                        body: { recipientId },
                    }),
                    invalidatesTags: [{ type: this.config.tagType, id: 'LIST' }, { type: this.config.tagType, id: 'TRIGGERS' }],
                }),
                triggerBulkMessage: builder.mutation<ITriggerSummary, { id: string; data: IRecipientSelection }>({
                    query: ({ id, data }) => ({
                        url: `${this.endpoint}/${id}/trigger-bulk`,
                        method: 'POST',
                        body: data,
                    }),
                    invalidatesTags: [{ type: this.config.tagType, id: 'LIST' }, { type: this.config.tagType, id: 'TRIGGERS' }],
                }),
                triggerMultipleMessages: builder.mutation<
                    IMultiTriggerSummary,
                    { messageIds: string[]; recipientId?: string; data: IRecipientSelection }
                >({
                    query: ({ messageIds, recipientId, data }) => ({
                        url: `${this.endpoint}/bulk/trigger`,
                        method: 'POST',
                        body: { messageIds, recipientId, ...data },
                    }),
                    invalidatesTags: [{ type: this.config.tagType, id: 'LIST' }, { type: this.config.tagType, id: 'TRIGGERS' }],
                }),
                scheduleMessage: builder.mutation<IMessageTrigger, { id: string; data: IRecipientSelection & { scheduledAt: string } }>({
                    query: ({ id, data }) => ({
                        url: `${this.endpoint}/${id}/schedule`,
                        method: 'POST',
                        body: data,
                    }),
                    invalidatesTags: [{ type: this.config.tagType, id: 'LIST' }, { type: this.config.tagType, id: 'TRIGGERS' }],
                }),
                scheduleMultipleMessages: builder.mutation<
                    IMultiScheduleSummary,
                    { messageIds: string[]; scheduledAt: string; recipientId?: string; data: IRecipientSelection }
                >({
                    query: ({ messageIds, scheduledAt, recipientId, data }) => ({
                        url: `${this.endpoint}/bulk/schedule`,
                        method: 'POST',
                        body: { messageIds, scheduledAt, recipientId, ...data },
                    }),
                    invalidatesTags: [{ type: this.config.tagType, id: 'LIST' }, { type: this.config.tagType, id: 'TRIGGERS' }],
                }),
                getMessageTriggers: builder.query<IApiResponse<IMessageTrigger>, IQueryParams>({
                    query: (params) => ({
                        url: `${this.endpoint}/triggers`,
                        params: formatQueryParams(params),
                    }),
                    providesTags: [{ type: this.config.tagType, id: 'TRIGGERS' }],
                }),
                getTriggersByMessage: builder.query<IApiResponse<IMessageTrigger>, { id: string; params?: IQueryParams }>({
                    query: ({ id, params }) => ({
                        url: `${this.endpoint}/${id}/triggers`,
                        params: formatQueryParams(params),
                    }),
                    providesTags: [{ type: this.config.tagType, id: 'TRIGGERS' }],
                }),
                getTriggerById: builder.query<IMessageTrigger, string>({
                    query: (triggerId) => `${this.endpoint}/triggers/${triggerId}`,
                    providesTags: (result, error, triggerId) => [{ type: this.config.tagType, id: `TRIGGER_${triggerId}` }],
                }),
                getTriggerLogs: builder.query<IApiResponse<ISmsDeliveryLog>, { triggerId: string; params?: IQueryParams }>({
                    query: ({ triggerId, params }) => ({
                        url: `${this.endpoint}/triggers/${triggerId}/logs`,
                        params: formatQueryParams(params),
                    }),
                    providesTags: (result, error, { triggerId }) => [{ type: this.config.tagType, id: `LOGS_${triggerId}` }],
                }),
            }),
        });
    }
}

export const smsMessageApi = new SmsMessageApi().createApi();

export const {
    useGetAllQuery: useGetAllSmsMessagesQuery,
    useGetByIdQuery: useGetSmsMessageByIdQuery,
    useCreateMutation: useCreateSmsMessageMutation,
    useUpdateMutation: useUpdateSmsMessageMutation,
    useDeleteMutation: useDeleteSmsMessageMutation,
    useBulkDeleteMutation: useBulkDeleteSmsMessagesMutation,
    useAddTargetMutation: useAddTargetMutation,
    useGetTargetsQuery: useGetTargetsQuery,
    useRemoveTargetMutation: useRemoveTargetMutation,
    useGetRecipientCountQuery: useGetRecipientCountQuery,
    usePreviewRecipientsMutation,
    useTriggerSingleMessageMutation,
    useTriggerBulkMessageMutation,
    useTriggerMultipleMessagesMutation,
    useScheduleMessageMutation,
    useScheduleMultipleMessagesMutation,
    useGetMessageTriggersQuery,
    useGetTriggersByMessageQuery,
    useGetTriggerByIdQuery,
    useGetTriggerLogsQuery,
} = smsMessageApi;
