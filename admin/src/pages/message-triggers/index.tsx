import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import moment from 'moment';
import Breadcrumb from '../../components/Breadcrumb';
import DataTableWithSidebar from '../../components/DataTableWithSidebar';
import { useSidebarDetail } from '../../hooks/useSidebarDetail';
import { useGetMessageTriggersQuery } from '../../store/api/smsMessageApi';
import { IMessageTrigger, TriggerStatus } from '../../types/smsMessage';
import { ColumnConfig } from '../../types/columns';
import { setPageTitle } from '../../store/themeConfigSlice';
import TriggerLogsDetail from './components/TriggerLogsDetail';

const MessageTriggers = () => {
    const dispatch = useDispatch();

    useEffect(() => {
        dispatch(setPageTitle('Message Triggers'));
    }, [dispatch]);

    const { selectedId, showSidebar, openSidebar, closeSidebar } = useSidebarDetail();

    const breadcrumbItems = [
        { title: 'Dashboard', path: '/dashboard' },
        { title: 'Message Triggers' },
    ];

    const handleViewDetail = (trigger: IMessageTrigger) => {
        openSidebar(trigger._id);
    };

    const columns: ColumnConfig<IMessageTrigger>[] = [
        {
            accessor: 'message',
            title: 'Message',
            type: 'text',
            sortable: false,
            render: ({ message }) => (typeof message === 'object' ? message?.title : 'Message'),
        },
        {
            accessor: 'triggerType',
            title: 'Type',
            type: 'text',
            sortable: true,
            render: ({ triggerType }) => <span className="capitalize">{triggerType}</span>,
        },
        {
            accessor: 'status',
            title: 'Status',
            type: 'status',
            sortable: true,
            options: [
                { value: TriggerStatus.PENDING, label: 'Pending', color: 'secondary' },
                { value: TriggerStatus.PROCESSING, label: 'Processing', color: 'info' },
                { value: TriggerStatus.SCHEDULED, label: 'Scheduled', color: 'info' },
                { value: TriggerStatus.SENT, label: 'Sent', color: 'success' },
                { value: TriggerStatus.PARTIALLY_SENT, label: 'Partially Sent', color: 'warning' },
                { value: TriggerStatus.FAILED, label: 'Failed', color: 'danger' },
                { value: TriggerStatus.CANCELLED, label: 'Cancelled', color: 'secondary' },
            ],
        },
        {
            accessor: 'totalRecipients',
            title: 'Total',
            type: 'number',
            sortable: true,
            render: ({ totalRecipients }) => totalRecipients ?? 0,
        },
        {
            accessor: 'sentCount',
            title: 'Sent',
            type: 'number',
            sortable: true,
            render: ({ sentCount }) => <span className="text-green-600 font-medium">{sentCount ?? 0}</span>,
        },
        {
            accessor: 'failedCount',
            title: 'Failed',
            type: 'number',
            sortable: true,
            render: ({ failedCount }) => <span className="text-red-600 font-medium">{failedCount ?? 0}</span>,
        },
        {
            accessor: 'skippedCount',
            title: 'Skipped',
            type: 'number',
            sortable: true,
            render: ({ skippedCount }) => <span className="text-amber-600 font-medium">{skippedCount ?? 0}</span>,
        },
        {
            accessor: 'scheduledAt',
            title: 'When',
            type: 'date',
            sortable: true,
            render: ({ scheduledAt, createdAt }) =>
                scheduledAt ? moment(scheduledAt).format('MMM D, h:mm A') : moment(createdAt).format('MMM D, h:mm A'),
        },
        {
            accessor: 'actions',
            title: 'Actions',
            type: 'actions',
            sortable: false,
            textAlignment: 'center',
            actions: [{ type: 'view', label: 'View Logs', onClick: (record) => handleViewDetail(record) }],
        },
    ];

    return (
        <div>
            <Breadcrumb items={breadcrumbItems} />

            <DataTableWithSidebar<IMessageTrigger>
                title="Message Triggers"
                columns={columns}
                fetchData={useGetMessageTriggersQuery}
                searchFields={[]}
                sortCol="createdAt"
                className="mt-5"
                query={{}}
                showSidebar={showSidebar}
                sidebarTitle="Trigger Details"
                onCloseSidebar={closeSidebar}
                sidebarContent={selectedId && <TriggerLogsDetail triggerId={selectedId} />}
                onRowClick={handleViewDetail}
                idAccessor="_id"
            />
        </div>
    );
};

export default MessageTriggers;
