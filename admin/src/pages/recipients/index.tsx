import { Breadcrumb, DataTableWithSidebar } from "@/components"
import useSidebarDetail from "@/hooks/useSidebarDetail"
import { useGetAllRecipientsQuery } from "@/store/api/recipientApi"
import { ColumnConfig } from "@/types"
import { IRecipient } from "@/types/recipient"
import moment from "moment"
import RecipientDetail from "./components/RecipientDetail"
import { Plus } from "lucide-react"
import { useState } from "react"
import RecipientModal from "./components/RecipientModal"

const breadcrumbItems = [
    {
        title: 'Dashboard',
        path: '/dashboard',
    },
    {
        title: 'Recipients',
    },
]

const Recipients = () => {
    const [recipientToEdit, setRecipientToEdit] = useState<IRecipient | null>(null);
    const [isOpen, setIsOpen] = useState(false);

    const { selectedId: selectedRecipientId, showSidebar, openSidebar, closeSidebar } = useSidebarDetail();



    const columns: ColumnConfig<IRecipient>[] = [
        {
            accessor: 'phoneNumber',
            title: 'Phone Number',
            type: 'text',
            sortable: true,
        },
        {
            accessor: 'languageCode',
            title: 'Language Code',
            type: 'text',
            sortable: true,
        },
        {
            accessor: 'optInStatus',
            title: 'Opt In Status',
            type: 'boolean',
            sortable: true,
            trueText: 'Opted In',
            falseText: 'Opted Out',
        },
        {
            accessor: 'isActive',
            title: 'Status',
            type: 'status',
            sortable: true,
            options: [
                { value: 'active', label: 'Active', color: 'success' },
                { value: 'inactive', label: 'Inactive', color: 'danger' },
            ],
            valueAccessor: ({isActive}) => ({
                value: isActive ? 'active' : 'inactive',
                label: isActive ? 'Active' : 'Inactive',
                color: isActive ? 'success' : 'danger',
            })
        },
        {
            accessor: 'createdAt',
            title: 'Created At',
            type: 'date',
            sortable: true,
            render: ({createdAt}) => <div>{createdAt ? moment(createdAt).format('MM/DD/YYYY') : '-'}</div>,
        },
        {
            accessor: 'actions',
            title: 'Actions',
            type: 'actions',
            sortable: false,
            textAlignment: 'center',
            actions: [
                {
                    type: 'view',
                    onClick: (record) => {
                        console.log(record);
                    }
                },
                {
                    type: 'edit',
                    onClick: (record) => {
                        console.log(record);
                    }
                    },
                {
                    type: 'delete',
                    onClick: (record) => {
                        console.log(record);
                    }
                },
            ],
        }
    ]

    const openCreateModal = () => {
        setRecipientToEdit(null);
        setIsOpen(true);
    };


  return (
    <div>
        <Breadcrumb items={breadcrumbItems} />

        <DataTableWithSidebar<IRecipient> 
            showSidebar={showSidebar}
            sidebarTitle="Recipient Details"
            onCloseSidebar={() => {}}
            sidebarContent={<RecipientDetail recipientId={selectedRecipientId} />}
            title="Recipients"
            rowSelectionEnabled={true}
            columns={columns}
            fetchData={useGetAllRecipientsQuery}
            searchFields={['phoneNumber', 'languageCode', 'optInStatus', 'isActive']}
            sortCol="createdAt"
            query={{}}
                populate={[]}
            onSelectionChange={() => {}}
            buttons={
                <button type="button" className="btn btn-primary gap-2" onClick={openCreateModal}>
                    <Plus size={16} />
                    Add New
                </button>
            }
            />

            <RecipientModal isOpen={isOpen} setIsOpen={setIsOpen} recipientToEdit={recipientToEdit} />
    </div>
  )
}

export default Recipients