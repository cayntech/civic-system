import React, { useEffect, useMemo, useState } from 'react';
import { Users } from 'lucide-react';
import FormSelect from '../../../components/form/FormSelect';
import FormMultiSelect from '../../../components/form/FormMultiSelect';
import { useGetAllLocationsQuery } from '../../../store/api/locationApi';
import { useGetAllRecipientGroupsQuery } from '../../../store/api/recipientGroupApi';
import { useGetAllRecipientsQuery } from '../../../store/api/recipientApi';
import { usePreviewRecipientsMutation } from '../../../store/api/smsMessageApi';
import { IRecipientSelection } from '../../../types/smsMessage';

export type SelectionMode = 'single' | 'selected' | 'all' | 'filter';

export interface PickerValue {
    mode: SelectionMode;
    recipientId: string;
    selection: IRecipientSelection;
}

interface RecipientSelectionPickerProps {
    messageId: string | undefined;
    onChange: (value: PickerValue) => void;
}

const modeOptions = [
    { value: 'single', label: 'Single Recipient' },
    { value: 'selected', label: 'Selected Recipients / Groups' },
    { value: 'all', label: 'All Active Opted-In Recipients' },
    { value: 'filter', label: 'Filter (Language / Gender)' },
];

const languageOptions = [
    { value: '', label: 'Any language' },
    { value: 'so', label: 'Somali (so)' },
    { value: 'en', label: 'English (en)' },
    { value: 'ar', label: 'Arabic (ar)' },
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
    const [filterLanguage, setFilterLanguage] = useState('');
    const [filterGender, setFilterGender] = useState('');

    const { data: recipientsData, isLoading: isLoadingRecipients } = useGetAllRecipientsQuery({ options: { limit: 1000000 } });
    const { data: groupsData } = useGetAllRecipientGroupsQuery({ options: { limit: 1000000 } });
    const { data: locationsData } = useGetAllLocationsQuery({ options: { limit: 1000000 } });

    const [previewRecipients, { data: preview, isLoading: isPreviewing }] = usePreviewRecipientsMutation();

    const recipientOptions = useMemo(
        () => recipientsData?.docs?.map((r: any) => ({ value: r._id, label: `${r.name ? `${r.name} - ` : ''}${r.phoneNumber}${r.gender ? ` (${r.gender})` : ''}` })) || [],
        [recipientsData],
    );
    const groupOptions = useMemo(() => groupsData?.docs?.map((g: any) => ({ value: g._id, label: g.name })) || [], [groupsData]);
    const locationOptions = useMemo(
        () => locationsData?.docs?.map((l: any) => ({ value: l._id, label: `${l.district}, ${l.region}` })) || [],
        [locationsData],
    );

    // Build the current selection object based on the active mode.
    const buildSelection = (): IRecipientSelection => {
        switch (mode) {
            case 'single':
                return { recipientIds: recipientId ? [recipientId] : [] };
            case 'selected':
                return { recipientIds, groups, locations };
            case 'all':
                return { targetAll: true };
            case 'filter':
                return { filter: { languageCode: filterLanguage || undefined, gender: filterGender || undefined } };
            default:
                return {};
        }
    };

    const selection = buildSelection();

    // Propagate selection upward.
    useEffect(() => {
        onChange({ mode, recipientId, selection });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mode, recipientId, recipientIds, groups, locations, filterLanguage, filterGender]);

    // Estimate recipients for non-single modes.
    useEffect(() => {
        if (!messageId || mode === 'single') return;
        const sel = buildSelection();
        const hasSelection =
            sel.targetAll ||
            (sel.recipientIds && sel.recipientIds.length) ||
            (sel.groups && sel.groups.length) ||
            (sel.locations && sel.locations.length) ||
            (sel.filter && Object.values(sel.filter).some((v) => v));
        if (!hasSelection) return;
        const timer = setTimeout(() => {
            previewRecipients({ id: messageId, data: sel });
        }, 350);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [messageId, mode, recipientIds, groups, locations, filterLanguage, filterGender]);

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
                <FormSelect
                    id="recipientId"
                    label="Recipient"
                    options={recipientOptions}
                    value={recipientId}
                    onChange={setRecipientId}
                    onBlur={() => {}}
                    disabled={isLoadingRecipients}
                />
            )}

            {mode === 'selected' && (
                <div className="space-y-3">
                    <FormMultiSelect
                        id="recipientIds"
                        label="Individual Recipients"
                        placeholder="Select recipients"
                        options={recipientOptions}
                        value={recipientIds}
                        onChange={setRecipientIds}
                    />
                    <FormMultiSelect
                        id="groups"
                        label="Recipient Groups"
                        placeholder="Select groups"
                        options={groupOptions}
                        value={groups}
                        onChange={setGroups}
                    />
                    <FormMultiSelect
                        id="locations"
                        label="Locations"
                        placeholder="Select locations"
                        options={locationOptions}
                        value={locations}
                        onChange={setLocations}
                    />
                </div>
            )}

            {mode === 'all' && (
                <p className="text-sm bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800 rounded-md p-3 text-blue-700 dark:text-blue-300">
                    The message will be sent to all active, opted-in recipients in the system.
                </p>
            )}

            {mode === 'filter' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FormSelect
                        id="filterLanguage"
                        label="Language Code"
                        options={languageOptions}
                        value={filterLanguage}
                        onChange={setFilterLanguage}
                        onBlur={() => {}}
                    />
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

            {mode !== 'single' && (
                <div className="flex items-center gap-2 text-sm bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-700 rounded-md p-3">
                    <Users size={16} className="text-primary" />
                    {isPreviewing ? (
                        <span className="text-gray-500">Estimating recipients...</span>
                    ) : preview ? (
                        <span>
                            Estimated deliverable: <span className="font-bold text-primary">{preview.deliverable}</span>
                            {preview.skipped > 0 && <span className="text-gray-400"> ({preview.skipped} skipped)</span>}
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
