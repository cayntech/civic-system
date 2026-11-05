import { configureStore } from '@reduxjs/toolkit';
import { baseQueryWithToken } from './baseQuery';
import { smsMessageApi } from './smsMessageApi';

jest.mock('./baseQuery', () => ({ baseQueryWithToken: jest.fn() }));

function makeStore() {
    return configureStore({
        reducer: { [smsMessageApi.reducerPath]: smsMessageApi.reducer },
        middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(smsMessageApi.middleware),
    });
}

const params = {
    options: { page: 2, limit: 25, sort: { createdAt: 'desc' as const } },
    query: { status: 'sent' },
    search: { keyword: 'bulk', fields: ['triggerType'] },
};
const trigger = { _id: 'trigger-id', message: { title: 'Saved message' }, triggerType: 'bulk', status: 'sent', totalRecipients: 99, sentCount: 99 };

beforeEach(() => {
    (baseQueryWithToken as jest.Mock).mockImplementation(async ({ params: requestParams }) => {
        // fetchBaseQuery serializes parameter values with URLSearchParams. A raw
        // object becomes a database filter such as options="[object Object]".
        const queryString = new URLSearchParams(requestParams);
        const hasMetadataFilters = ['options', 'query', 'search'].some((key) => queryString.has(key));
        const docs = hasMetadataFilters ? [] : [trigger];
        return { data: { docs, totalDocs: docs.length, page: 2, limit: 25 } };
    });
});

test.each([
    ['trigger history', () => smsMessageApi.endpoints.getMessageTriggers.initiate(params), '/sms-messages/triggers'],
    ['message history', () => smsMessageApi.endpoints.getTriggersByMessage.initiate({ id: 'message-id', params }), '/sms-messages/message-id/triggers'],
    ['delivery logs', () => smsMessageApi.endpoints.getTriggerLogs.initiate({ triggerId: 'trigger-id', params }), '/sms-messages/triggers/trigger-id/logs'],
] as const)('%s sends pagination, sort and filters in the API format', async (_name, request, url) => {
    const store = makeStore();
    const subscription = store.dispatch(request() as any);
    try {
        const result = await subscription.unwrap();
        expect(result.docs).toHaveLength(1);
        const args = (baseQueryWithToken as jest.Mock).mock.calls[0][0];
        expect(args.url).toBe(url);
        const queryString = new URLSearchParams(args.params);
        expect(queryString.get('options[page]')).toBe('2');
        expect(queryString.get('options[limit]')).toBe('25');
        expect(queryString.get('options[sort][createdAt]')).toBe('desc');
        expect(queryString.get('query[status]')).toBe('sent');
        expect(queryString.get('search[keyword]')).toBe('bulk');
        expect(queryString.get('search[fields][0]')).toBe('triggerType');
        expect(queryString.has('options')).toBe(false);
        expect(queryString.has('query')).toBe(false);
    } finally {
        subscription.unsubscribe();
        store.dispatch(smsMessageApi.util.resetApiState());
    }
});

test('delivery logs can be requested without pagination options', async () => {
    const store = makeStore();
    const subscription = store.dispatch(smsMessageApi.endpoints.getTriggerLogs.initiate({ triggerId: 'trigger-id' }));
    try {
        await subscription.unwrap();
        expect((baseQueryWithToken as jest.Mock).mock.calls[0][0].params).toEqual({});
    } finally {
        subscription.unsubscribe();
        store.dispatch(smsMessageApi.util.resetApiState());
    }
});

test('a successful trigger refreshes an already open history list', async () => {
    let triggered = false;
    let historyRequests = 0;
    (baseQueryWithToken as jest.Mock).mockImplementation(async ({ url }) => {
        if (url.endsWith('/trigger-bulk')) {
            triggered = true;
            return { data: { success: true, triggerId: trigger._id } };
        }
        historyRequests++;
        return { data: { docs: triggered ? [trigger] : [], totalDocs: triggered ? 1 : 0 } };
    });
    const store = makeStore();
    const queryArgs = { options: { page: 1, limit: 10 } };
    const subscription = store.dispatch(smsMessageApi.endpoints.getMessageTriggers.initiate(queryArgs));
    try {
        expect((await subscription.unwrap()).docs).toEqual([]);
        await store.dispatch(smsMessageApi.endpoints.triggerBulkMessage.initiate({ id: 'message-id', data: { groups: ['group-id'] } })).unwrap();
        await Promise.all(store.dispatch(smsMessageApi.util.getRunningQueriesThunk()));
        expect(historyRequests).toBe(2);
        expect(smsMessageApi.endpoints.getMessageTriggers.select(queryArgs)(store.getState()).data?.docs).toEqual([trigger]);
    } finally {
        subscription.unsubscribe();
        store.dispatch(smsMessageApi.util.resetApiState());
    }
});
