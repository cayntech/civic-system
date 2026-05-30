import { useState, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { IconTrash } from '@tabler/icons-react';
import { Plus, Send, Clock } from 'lucide-react';
import { toast } from 'sonner';
import Breadcrumb from '../../components/Breadcrumb';
import DataTableWithSidebar from '../../components/DataTableWithSidebar';
import { useConfirmDialog } from '../../hooks/useConfirmDialog';
import { useSidebarDetail } from '../../hooks/useSidebarDetail';
import {
    useGetAllSmsMessagesQuery,
    useDeleteSmsMessageMutation,
    useBulkDeleteSmsMessagesMutation,
    useGetSmsMessageByIdQuery,
} from '../../store/api/smsMessageApi';
import { ISmsMessage, SmsMessageStatus } from '../../types/smsMessage';
import { ColumnConfig } from '../../types/columns';
import { setPageTitle } from '../../store/themeConfigSlice';
import SmsMessageForm from './components/SmsMessageForm';
import SmsMessageDetail from './components/SmsMessageDetail';
import TriggerModal from './components/TriggerModal';
import BulkTriggerModal from './components/BulkTriggerModal';
import BulkScheduleModal from './components/BulkScheduleModal';
import ScheduleModal from './components/ScheduleModal';

const SmsMessages = () => {
    const dispatch = useDispatch();
    const [isOpen, setIsOpen] = useState(false);
    const [isTriggerOpen, setIsTriggerOpen] = useState(false);
    const [isBulkTriggerOpen, setIsBulkTriggerOpen] = useState(false);
    const [isBulkScheduleOpen, setIsBulkScheduleOpen] = useState(false);
    const [isScheduleOpen, setIsScheduleOpen] = useState(false);
    const [messageToEdit, setMessageToEdit] = useState<ISmsMessage | null>(null);
    const [activeMessage, setActiveMessage] = useState<ISmsMessage | null>(null);
    const [selectedRecords, setSelectedRecords] = useState<ISmsMessage[]>([]);

    useEffect(() => {
        dispatch(setPageTitle('SMS Messages'));
    }, [dispatch]);

    const { confirmDelete } = useConfirmDialog();
    const [deleteMessage] = useDeleteSmsMessageMutation();
    const [bulkDeleteMessages] = useBulkDeleteSmsMessagesMutation();

    const { selectedId, showSidebar, openSidebar, closeSidebar } = useSidebarDetail();

    const { data: selectedMessage } = useGetSmsMessageByIdQuery(selectedId || '', { skip: !selectedId });

    const breadcrumbItems = [
        { title: 'Dashboard', path: '/dashboard' },
        { title: 'SMS Messages' },
    ];

    const handleDelete = async (id: string) => {
        const confirmed = await confirmDelete({ title: 'Are you sure you want to delete this message?' });
        if (confirmed) {
            try {
                await deleteMessage(id).unwrap();
                toast.success('Message deleted successfully');
                if (selectedId === id) {
                    closeSidebar();
                }
            } catch (error: any) {
                toast.error(error.message || 'Failed to delete message');
            }
        }
    };

    const handleBulkDelete = async () => {
        if (selectedRecords.length === 0) {
            toast.error('Please select items to delete');
            return;
        }

        const confirmed = await confirmDelete({
            title: 'Delete Multiple Messages',
            text: `Are you sure you want to delete ${selectedRecords.length} selected messages?`,
        });

        if (confirmed) {
            try {
                const ids = selectedRecords.map((record) => record._id);
                const result = await bulkDeleteMessages(ids).unwrap();
                toast.success(`${result.deletedCount} messages deleted successfully`);
                if (selectedId && ids.includes(selectedId)) {
                    closeSidebar();
                }
                setSelectedRecords([]);
            } catch (error: any) {
                toast.error(error.message || 'Failed to delete messages');
            }
        }
    };

    const handleCreate = () => {
        setMessageToEdit(null);
        setIsOpen(true);
    };

    const handleEdit = (message: ISmsMessage) => {
        setMessageToEdit(message);
        setIsOpen(true);
        closeSidebar();
    };

    const handleViewDetail = (message: ISmsMessage) => {
        openSidebar(message._id);
    };

    const handleTrigger = (message: ISmsMessage) => {
        setActiveMessage(message);
        setIsTriggerOpen(true);
    };

    const handleSchedule = (message: ISmsMessage) => {
        setActiveMessage(message);
        setIsScheduleOpen(true);
    };

    const handleBulkTrigger = () => {
        if (selectedRecords.length === 0) {
            toast.error('Please select messages to trigger');
            return;
        }
        setIsBulkTriggerOpen(true);
    };

    const handleBulkTriggerComplete = () => {
        setSelectedRecords([]);
    };

    const handleBulkSchedule = () => {
        if (selectedRecords.length === 0) {
            toast.error('Please select messages to schedule');
            return;
        }
        setIsBulkScheduleOpen(true);
    };

    const handleBulkScheduleComplete = () => {
        setSelectedRecords([]);
    };

    const columns: ColumnConfig<ISmsMessage>[] = [
        {
            accessor: 'title',
            title: 'Title',
            type: 'text',
            sortable: true,
            render: ({ title, content }) => (
                <div className="max-w-xs">
                    <span className="font-medium block truncate" title={title}>{title || 'Untitled'}</span>
                    <span className="text-xs text-gray-400 block truncate" title={content}>{content}</span>
                </div>
            ),
        },
        {
            accessor: 'campaign',
            title: 'Campaign',
            type: 'text',
            sortable: true,
            render: ({ campaign }) => (typeof campaign === 'object' ? campaign?.name : campaign),
        },
        {
            accessor: 'messageType',
            title: 'Type',
            type: 'text',
            sortable: true,
            render: ({ messageType }) => <span className="capitalize">{messageType}</span>,
        },
        {
            accessor: 'languageCode',
            title: 'Lang',
            type: 'text',
            sortable: true,
            render: ({ languageCode }) => <span className="uppercase">{languageCode}</span>,
        },
        {
            accessor: 'status',
            title: 'Status',
            type: 'status',
            sortable: true,
            options: [
                { value: SmsMessageStatus.DRAFT, label: 'Draft', color: 'secondary' },
                { value: SmsMessageStatus.READY, label: 'Ready', color: 'success' },
                { value: SmsMessageStatus.ARCHIVED, label: 'Archived', color: 'warning' },
            ],
        },
        {
            accessor: 'actions',
            title: 'Actions',
            type: 'actions',
            sortable: false,
            textAlignment: 'center',
            actions: [
                { type: 'view', label: 'View', onClick: (record) => handleViewDetail(record) },
                { type: 'edit', label: 'Edit', onClick: (record) => handleEdit(record) },
                { type: 'trigger', label: 'Trigger / Send', onClick: (record) => handleTrigger(record) },
                { type: 'schedule', label: 'Schedule', onClick: (record) => handleSchedule(record) },
                { type: 'delete', label: 'Delete', onClick: (record) => handleDelete(record._id) },
            ],
        },
    ];

    return (
        <div>
            <Breadcrumb items={breadcrumbItems} />

            <DataTableWithSidebar<ISmsMessage>
                title="SMS Messages"
                columns={columns}
                fetchData={useGetAllSmsMessagesQuery}
                searchFields={['title', 'content']}
                sortCol="createdAt"
                className="mt-5"
                query={{}}
                populate={[{ path: 'campaign' }]}
                rowSelectionEnabled={true}
                onSelectionChange={setSelectedRecords}
                bulkActions={[
                    {
                        label: 'Trigger Selected',
                        icon: <Send size={18} />,
                        color: 'green',
                        onClick: handleBulkTrigger,
                    },
                    {
                        label: 'Schedule Selected',
                        icon: <Clock size={18} />,
                        color: 'yellow',
                        onClick: handleBulkSchedule,
                    },
                    {
                        label: 'Delete Selected',
                        icon: <IconTrash size={18} />,
                        color: 'red',
                        onClick: handleBulkDelete,
                    },
                ]}
                buttons={
                    <button type="button" className="btn btn-primary gap-2" onClick={handleCreate}>
                        <Plus size={16} />
                        Add New
                    </button>
                }
                showSidebar={showSidebar}
                sidebarTitle="SMS Details"
                onCloseSidebar={closeSidebar}
                sidebarContent={
                    selectedMessage && (
                        <SmsMessageDetail
                            message={selectedMessage}
                            onEdit={handleEdit}
                            onTrigger={handleTrigger}
                            onSchedule={handleSchedule}
                        />
                    )
                }
                onRowClick={handleViewDetail}
                idAccessor="_id"
            />

            <SmsMessageForm
                isOpen={isOpen}
                setIsOpen={setIsOpen}
                messageToEdit={messageToEdit}
            />

            <TriggerModal
                isOpen={isTriggerOpen}
                setIsOpen={setIsTriggerOpen}
                message={activeMessage}
            />

            <BulkTriggerModal
                isOpen={isBulkTriggerOpen}
                setIsOpen={setIsBulkTriggerOpen}
                messages={selectedRecords}
                onComplete={handleBulkTriggerComplete}
            />

            <BulkScheduleModal
                isOpen={isBulkScheduleOpen}
                setIsOpen={setIsBulkScheduleOpen}
                messages={selectedRecords}
                onComplete={handleBulkScheduleComplete}
            />

            <ScheduleModal
                isOpen={isScheduleOpen}
                setIsOpen={setIsScheduleOpen}
                message={activeMessage}
            />
        </div>
    );
};

export default SmsMessages;
