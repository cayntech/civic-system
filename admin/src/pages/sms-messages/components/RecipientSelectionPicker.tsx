import React, { useEffect, useMemo, useState } from 'react';
import { List, Users } from 'lucide-react';
import FormSelect from '../../../components/form/FormSelect';
import FormSearchSelect from '../../../components/form/FormSearchSelect';
import { useGetAllRecipientGroupsQuery } from '../../../store/api/recipientGroupApi';
import { useGetAllRecipientsQuery } from '../../../store/api/recipientApi';
import { usePreviewRecipientsMutation } from '../../../store/api/smsMessageApi';
import { IRecipientSelection } from '../../../types/smsMessage';

export type SelectionMode = 'single' | 'latest' | 'selected' | 'all' | 'filter';

export interface PickerValue {
    mode: SelectionMode;
    recipientId: string;
    selection: IRecipientSelection;
    listName?: string;
}

interface RecipientSelectionPickerProps {
    messageId: string | undefined;
    onChange: (value: PickerValue) => void;
}

const modeOptions = [
    { value: 'single', label: 'Single Recipient' },
    { value: 'latest', label: 'Latest Added List' },
    { value: 'selected', label: 'Selected Recipients / Groups' },
    { value: 'all', label: 'All Active Opted-In Recipients' },
    { value: 'filter', label: 'Filter (Gender)' },
];

const genderOptions = [
    { value: '', label: 'Any gender' },
    { value: 'male', label: 'Male' },
    { value: 'female', label: 'Female' },
];

const RecipientSelectionPicker: React.FC<RecipientSelectionPickerProps> = ({ messageId, onChange }) => {
    const [mode, setMode] = useState<SelectionMode>('single');
    const [recipientId, setRecipientId] = useState('');
    const [recipientIds, setRecipientIds] = useState<string[]>([]);
    const [groups, setGroups] = useState<string[]>([]);
    const [locations, setLocations] = useState<string[]>([]);
    const [filterGender, setFilterGender] = useState('');

    const { data: recipientsData, isLoading: isLoadingRecipients } = useGetAllRecipientsQuery({ options: { limit: 1000000 } });
    const {
        data: groupsData,
        isFetching: isLoadingGroups,
        isError: groupsError,
        refetch: refetchGroups,
    } = useGetAllRecipientGroupsQuery(
        { options: { limit: 1000000, sort: { createdAt: 'desc', _id: 'desc' } } },
        { refetchOnMountOrArgChange: true },
    );

    const [previewRecipients, { data: preview, isLoading: isPreviewing, isError: previewError }] = usePreviewRecipientsMutation();
    const [previewedSelection, setPreviewedSelection] = useState('');

    const latestList = useMemo(() => {
        if (isLoadingGroups || groupsError) return undefined;
        return groupsData?.docs?.find((group) => group.isActive);
    }, [groupsData, isLoadingGroups, groupsError]);
    const hasLatestList = Boolean(latestList?.recipients.length);

    const recipientOptions = useMemo(
        () => recipientsData?.docs?.map((r: any) => ({ value: r._id, label: `${r.name ? `${r.name} - ` : ''}${r.phoneNumber}${r.gender ? ` (${r.gender})` : ''}` })) || [],
        [recipientsData],
    );
    const groupOptions = useMemo(() => groupsData?.docs?.map((g: any) => ({ value: g._id, label: g.name })) || [], [groupsData]);
    const locationOptions = useMemo(() => {
        const locations = new Set<string>(
            recipientsData?.docs
                ?.map((recipient: any) => recipient.location)
                .filter((location: string | undefined) => location?.trim()) || []
        );
        return Array.from(locations).map((location) => ({ value: location, label: location }));
    }, [recipientsData]);

    // Build the current selection object based on the active mode.
    const selection = useMemo((): IRecipientSelection => {
        switch (mode) {
            case 'single':
                return { recipientIds: recipientId ? [recipientId] : [] };
            case 'latest':
                return { groups: latestList && hasLatestList ? [latestList._id] : [] };
            case 'selected':
                return { recipientIds, groups, locations };
            case 'all':
                return { targetAll: true };
            case 'filter':
                return { filter: { gender: filterGender || undefined } };
            default:
                return {};
        }
    }, [mode, recipientId, recipientIds, groups, locations, filterGender, latestList, hasLatestList]);
    const hasSelection = Boolean(
        selection.targetAll ||
        selection.recipientIds?.length ||
        selection.groups?.length ||
        selection.locations?.length ||
        (selection.filter && Object.values(selection.filter).some((value) => value)),
    );
    const selectionKey = JSON.stringify({ messageId, selection });
    const currentPreview = previewedSelection === selectionKey ? preview : undefined;
    const currentPreviewError = previewedSelection === selectionKey && previewError;

    // Propagate selection upward.
    useEffect(() => {
        onChange({ mode, recipientId, selection, listName: mode === 'latest' ? latestList?.name : undefined });
    }, [mode, recipientId, selection, latestList?.name, onChange]);

    // Estimate recipients for non-single modes.
    useEffect(() => {
        setPreviewedSelection('');
        if (!messageId || mode === 'single') return;
        const sel = selection;
        if (!hasSelection) return;
        let request: ReturnType<typeof previewRecipients> | undefined;
        const timer = setTimeout(() => {
            setPreviewedSelection(selectionKey);
            request = previewRecipients({ id: messageId, data: sel });
        }, 350);
        return () => {
            clearTimeout(timer);
            request?.abort();
        };
    }, [messageId, mode, selection, selectionKey, hasSelection, previewRecipients]);

    return (
        <div className="space-y-4">
            <FormSelect
                id="recipientMode"
                label="Recipients"
                options={modeOptions}
                value={mode}
                onChange={(v) => setMode(v as SelectionMode)}
                onBlur={() => {}}
            />

            {mode === 'single' && (
                <FormSearchSelect
                    label="Recipient"
                    placeholder="Search by name or phone"
                    options={recipientOptions}
                    value={recipientId}
                    onChange={setRecipientId}
                    disabled={isLoadingRecipients}
                />
            )}

            {mode === 'latest' && (
                <div className="text-sm bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-700 rounded-md p-3" aria-live="polite">
                    {isLoadingGroups ? (
                        <p className="text-gray-500">Loading the latest list...</p>
                    ) : groupsError ? (
                        <div className="space-y-2">
                            <p className="text-red-600 dark:text-red-400">Unable to load recipient lists.</p>
                            <button type="button" className="text-primary font-medium hover:underline" onClick={() => refetchGroups()}>
                                Try again
                            </button>
                        </div>
                    ) : latestList ? (
                        <div className="space-y-2">
                            <div className="flex items-center gap-2">
                                <List size={16} className="text-primary shrink-0" />
                                <span className="font-semibold text-gray-700 dark:text-gray-200 break-words">{latestList.name}</span>
                                <span className="text-gray-500 shrink-0">
                                    {latestList.recipients.length} {latestList.recipients.length === 1 ? 'contact' : 'contacts'}
                                </span>
                            </div>
                            <p className="text-gray-500 dark:text-gray-400">
                                {hasLatestList
                                    ? 'Only active, opted-in contacts in this list will receive the message.'
                                    : 'This list has no contacts. Add contacts to the list before sending.'}
                            </p>
                        </div>
                    ) : (
                        <p className="text-gray-500 dark:text-gray-400">No active recipient lists found. Create a recipient group first.</p>
                    )}
                </div>
            )}

            {mode === 'selected' && (
                <div className="space-y-3">
                    <FormSearchSelect
                        multiple
                        label="Individual Recipients"
                        placeholder="Search by name or phone"
                        options={recipientOptions}
                        value={recipientIds}
                        onChange={setRecipientIds}
                        disabled={isLoadingRecipients}
                    />
                    <FormSearchSelect
                        multiple
                        label="Recipient Groups"
                        placeholder="Search groups"
                        options={groupOptions}
                        value={groups}
                        onChange={setGroups}
                        disabled={isLoadingGroups}
                    />
                    <FormSearchSelect
                        multiple
                        label="Locations"
                        placeholder="Search locations"
                        options={locationOptions}
                        value={locations}
                        onChange={setLocations}
                        disabled={isLoadingRecipients}
                    />
                </div>
            )}

            {mode === 'all' && (
                <p className="text-sm bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800 rounded-md p-3 text-blue-700 dark:text-blue-300">
                    The message will be sent to all active, opted-in recipients in the system.
                </p>
            )}

            {mode === 'filter' && (
                <div className="grid grid-cols-1 gap-3">
                    <FormSelect
                        id="filterGender"
                        label="Gender"
                        options={genderOptions}
                        value={filterGender}
                        onChange={setFilterGender}
                        onBlur={() => {}}
                    />
                </div>
            )}

            {mode !== 'single' && (mode !== 'latest' || hasLatestList) && (
                <div className="flex items-center gap-2 text-sm bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-700 rounded-md p-3">
                    <Users size={16} className="text-primary" />
                    {hasSelection && (isPreviewing || (messageId && !currentPreview && !currentPreviewError)) ? (
                        <span className="text-gray-500">Estimating recipients...</span>
                    ) : currentPreviewError ? (
                        <span className="text-red-600 dark:text-red-400">Unable to estimate recipients. The count will be checked again before sending.</span>
                    ) : currentPreview ? (
                        <span>
                            Estimated deliverable: <span className="font-bold text-primary">{currentPreview.deliverable}</span>
                            {currentPreview.skipped > 0 && <span className="text-gray-400"> ({currentPreview.skipped} skipped)</span>}
                        </span>
                    ) : (
                        <span className="text-gray-400">Select recipients to estimate reach</span>
                    )}
                </div>
            )}
        </div>
    );
};

export default RecipientSelectionPicker;
