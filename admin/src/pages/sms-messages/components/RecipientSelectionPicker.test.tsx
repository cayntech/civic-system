import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';
import { Provider } from 'react-redux';
import RecipientSelectionPicker from './RecipientSelectionPicker';
import TriggerModal from './TriggerModal';
import { ISmsMessage, SmsMessageStatus, SmsMessageType } from '../../../types/smsMessage';
import { useGetAllRecipientGroupsQuery } from '../../../store/api/recipientGroupApi';
import { usePreviewRecipientsMutation } from '../../../store/api/smsMessageApi';

const mockPreviewRecipients = jest.fn();
const mockTriggerBulk = jest.fn();
const mockTriggerSingle = jest.fn();
const mockConfirmAction = jest.fn();
const mockRefetchGroups = jest.fn();
const mockAbort = jest.fn();
let mockGroupsQuery: any;
let mockPreviewState: any;
const mockRecipients = [
    { _id: 'recipient-1', name: 'Example A', phoneNumber: '+252610000001', location: 'Kahda' },
    { _id: 'recipient-2', name: 'Example B', phoneNumber: '+252610000002', location: 'Hodan' },
];

jest.mock('../../../store/api/recipientGroupApi', () => ({
    useGetAllRecipientGroupsQuery: jest.fn(() => mockGroupsQuery),
}));
jest.mock('../../../store/api/recipientApi', () => ({
    useGetAllRecipientsQuery: () => ({ data: { docs: mockRecipients }, isLoading: false }),
}));
jest.mock('../../../store/api/smsMessageApi', () => ({
    usePreviewRecipientsMutation: jest.fn(),
    useTriggerBulkMessageMutation: () => [mockTriggerBulk, { isLoading: false }],
    useTriggerSingleMessageMutation: () => [mockTriggerSingle, { isLoading: false }],
}));
jest.mock('../../../hooks/useConfirmDialog', () => ({
    useConfirmDialog: () => ({ confirmAction: mockConfirmAction }),
}));
jest.mock('../../../components/GenericModal', () => ({
    __esModule: true,
    default: ({ children, isOpen }: any) => (isOpen ? <div>{children}</div> : null),
}));

const latestList = { _id: 'latest-list-id', name: 'new list', isActive: true, recipients: Array.from({ length: 99 }, (_, index) => `contact-${index}`) };
const message: ISmsMessage = {
    _id: 'message-id', campaign: 'campaign-id', title: 'Test message', content: 'Preview only',
    messageType: SmsMessageType.EDUCATION, languageCode: 'so', status: SmsMessageStatus.READY,
    isActive: true, createdAt: '', updatedAt: '',
};

function selectMode(label: string, currentLabel = 'Single Recipient') {
    fireEvent.click(screen.getByRole('button', { name: currentLabel }));
    fireEvent.click(screen.getByRole('button', { name: label }));
}

beforeAll(() => {
    globalThis.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
    };
});

beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    mockGroupsQuery = {
        data: { docs: [{ ...latestList, _id: 'inactive-newer-list', name: 'Archived list', isActive: false }, latestList] },
        isFetching: false, isError: false, refetch: mockRefetchGroups,
    };
    (useGetAllRecipientGroupsQuery as jest.Mock).mockImplementation(() => mockGroupsQuery);
    mockPreviewState = { data: undefined, isLoading: false, isError: false };
    (usePreviewRecipientsMutation as jest.Mock).mockImplementation(() => [mockPreviewRecipients, mockPreviewState]);
    mockPreviewRecipients.mockImplementation(() => ({
        abort: mockAbort,
        unwrap: () => Promise.resolve({ total_candidates: 99, deliverable: 99, skipped: 0 }),
    }));
    mockConfirmAction.mockResolvedValue(false);
    mockTriggerBulk.mockReturnValue({ unwrap: () => Promise.resolve({
        success: true, message: 'Queued', summary: { total_recipients: 99, sent: 0, failed: 0, skipped: 0, queued: 99 }, errors: [],
    }) });
});

afterEach(() => {
    jest.useRealTimers();
});

test('searches recipients by phone and keeps earlier selections while searching the other fields', async () => {
    const onChange = jest.fn();
    render(<RecipientSelectionPicker messageId="message-id" onChange={onChange} />);
    selectMode('Selected Recipients / Groups');
    const recipients = screen.getByRole('combobox', { name: 'Individual Recipients' });
    fireEvent.change(recipients, { target: { value: ' 610000001 ' } });
    fireEvent.mouseDown(await screen.findByRole('option', { name: /Example A/ }));
    fireEvent.change(recipients, { target: { value: 'example b' } });
    expect(screen.queryByRole('option', { name: /Example A/ })).toBeNull();
    fireEvent.mouseDown(screen.getByRole('option', { name: /Example B/ }));

    const groups = screen.getByRole('combobox', { name: 'Recipient Groups' });
    fireEvent.change(groups, { target: { value: 'NEW LIST' } });
    fireEvent.mouseDown(await screen.findByRole('option', { name: 'new list' }));

    const locations = screen.getByRole('combobox', { name: 'Locations' });
    fireEvent.change(locations, { target: { value: 'hod' } });
    fireEvent.mouseDown(await screen.findByRole('option', { name: 'Hodan' }));
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({
        selection: { recipientIds: ['recipient-1', 'recipient-2'], groups: ['latest-list-id'], locations: ['Hodan'] },
    }));
});

test('selects only the newest active list and previews its recipients', () => {
    const onChange = jest.fn();
    render(<RecipientSelectionPicker messageId="message-id" onChange={onChange} />);
    selectMode('Latest Added List');
    expect(screen.getByText('new list')).toBeTruthy();
    expect(screen.getByText('99 contacts')).toBeTruthy();
    expect(onChange).toHaveBeenLastCalledWith({ mode: 'latest', recipientId: '', selection: { groups: ['latest-list-id'] }, listName: 'new list' });
    expect(useGetAllRecipientGroupsQuery).toHaveBeenLastCalledWith(
        { options: { limit: 1000000, sort: { createdAt: 'desc', _id: 'desc' } } },
        { refetchOnMountOrArgChange: true },
    );
    act(() => { jest.advanceTimersByTime(350); });
    expect(mockPreviewRecipients).toHaveBeenCalledWith({ id: 'message-id', data: { groups: ['latest-list-id'] } });
});

test('switching from all recipients to latest list removes the all-recipient selection', () => {
    const onChange = jest.fn();
    render(<RecipientSelectionPicker messageId="message-id" onChange={onChange} />);
    selectMode('All Active Opted-In Recipients');
    act(() => { jest.advanceTimersByTime(350); });
    selectMode('Latest Added List', 'All Active Opted-In Recipients');
    expect(mockAbort).toHaveBeenCalled();
    expect(onChange.mock.calls.at(-1)[0].selection).toEqual({ groups: ['latest-list-id'] });
    act(() => { jest.advanceTimersByTime(350); });
    expect(mockPreviewRecipients).toHaveBeenLastCalledWith({ id: 'message-id', data: { groups: ['latest-list-id'] } });
});

test.each(['loading', 'error', 'missing', 'empty'])('blocks sending when the latest list is %s', (state) => {
    if (state === 'loading') mockGroupsQuery.isFetching = true;
    if (state === 'error') mockGroupsQuery.isError = true;
    if (state === 'missing') mockGroupsQuery.data.docs = [];
    if (state === 'empty') mockGroupsQuery.data.docs = [{ ...latestList, recipients: [] }];
    render(<TriggerModal isOpen setIsOpen={jest.fn()} message={message} />);
    selectMode('Latest Added List');
    expect((screen.getByRole('button', { name: 'Send Bulk' }) as HTMLButtonElement).disabled).toBe(true);
    act(() => { jest.advanceTimersByTime(350); });
    expect(mockPreviewRecipients).not.toHaveBeenCalled();
    expect(mockTriggerBulk).not.toHaveBeenCalled();
});

test('allows retrying a failed list request', () => {
    mockGroupsQuery.isError = true;
    render(<RecipientSelectionPicker messageId="message-id" onChange={jest.fn()} />);
    selectMode('Latest Added List');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(mockRefetchGroups).toHaveBeenCalledTimes(1);
});

test('does not show a recipient estimate from a previous audience', () => {
    const onChange = jest.fn();
    const view = render(<RecipientSelectionPicker messageId="message-id" onChange={onChange} />);
    selectMode('All Active Opted-In Recipients');
    act(() => { jest.advanceTimersByTime(350); });
    mockPreviewState.data = { total_candidates: 488, deliverable: 488, skipped: 0 };
    view.rerender(<RecipientSelectionPicker messageId="message-id" onChange={onChange} />);
    expect(screen.getByText('488')).toBeTruthy();
    selectMode('Latest Added List', 'All Active Opted-In Recipients');
    expect(screen.queryByText('488')).toBeNull();
    expect(screen.getByText('Estimating recipients...')).toBeTruthy();
});

test('names the list in confirmation and sends only its group after confirmation', async () => {
    mockConfirmAction.mockResolvedValue(true);
    render(<TriggerModal isOpen setIsOpen={jest.fn()} message={message} />);
    selectMode('Latest Added List');
    fireEvent.click(screen.getByRole('button', { name: 'Send Bulk' }));
    await waitFor(() => expect(mockConfirmAction).toHaveBeenCalledWith(expect.objectContaining({ text: expect.stringContaining('99 recipients in "new list"') })));
    await waitFor(() => expect(mockTriggerBulk).toHaveBeenCalledWith({ id: 'message-id', data: { groups: ['latest-list-id'] } }));
    expect(mockTriggerSingle).not.toHaveBeenCalled();
});

test('completes a preview with the real mutation hook without restarting it', async () => {
    const resolvePreview = jest.fn(async () => ({ data: { total_candidates: 99, deliverable: 99, skipped: 0 } }));
    const previewApi = createApi({
        reducerPath: 'recipientPickerTestApi',
        baseQuery: fakeBaseQuery(),
        endpoints: (builder) => ({ preview: builder.mutation({ queryFn: resolvePreview }) }),
    });
    const store = configureStore({
        reducer: { [previewApi.reducerPath]: previewApi.reducer },
        middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(previewApi.middleware),
    });
    (usePreviewRecipientsMutation as jest.Mock).mockImplementation(previewApi.usePreviewMutation);
    render(<Provider store={store}><RecipientSelectionPicker messageId="message-id" onChange={jest.fn()} /></Provider>);
    selectMode('Latest Added List');
    await waitFor(() => expect(screen.getByText('99')).toBeTruthy());
    expect(resolvePreview).toHaveBeenCalledTimes(1);
    store.dispatch(previewApi.util.resetApiState());
});
