import { useId, useMemo, useState } from 'react';
import { Combobox, ComboboxButton, ComboboxInput, ComboboxOption, ComboboxOptions, Label } from '@headlessui/react';
import { Check, ChevronDown } from 'lucide-react';

interface SearchOption {
    value: string;
    label: string;
}

type FormSearchSelectProps = {
    label: string;
    placeholder: string;
    options: SearchOption[];
    disabled?: boolean;
} & (
    | { multiple?: false; value: string; onChange: (value: string) => void }
    | { multiple: true; value: string[]; onChange: (value: string[]) => void }
);

export default function FormSearchSelect(props: FormSearchSelectProps) {
    const { label, placeholder, options, disabled, multiple, value } = props;
    const [query, setQuery] = useState('');
    const selectionId = useId();
    const search = query.trim().toLowerCase();
    const filteredOptions = useMemo(() => options.filter((option) => option.label.toLowerCase().includes(search)), [options, search]);
    const selectedValues = new Set(multiple ? value : [value]);
    const selectedLabels = options.filter((option) => selectedValues.has(option.value)).map((option) => option.label).join(', ');

    const handleChange = (selection: string | string[] | null) => {
        if (props.multiple) {
            if (Array.isArray(selection)) props.onChange(selection);
        } else if (!Array.isArray(selection)) {
            props.onChange(selection ?? '');
        }
    };

    return (
        <Combobox<string, boolean, 'div'>
            as="div"
            className="space-y-2"
            value={value}
            onChange={handleChange}
            multiple={multiple}
            disabled={disabled}
            immediate
            onClose={() => setQuery('')}
        >
            <Label className="block text-sm font-medium text-gray-700 dark:text-gray-300">{label}</Label>
            <div className="relative">
                <ComboboxInput<string | string[]>
                    className="form-input w-full rounded-lg border-2 border-gray-300 py-2.5 pl-4 pr-10 text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60 dark:border-gray-700"
                    displayValue={() => (multiple ? '' : selectedLabels)}
                    onFocus={(event) => event.currentTarget.select()}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={placeholder}
                    autoComplete="off"
                    aria-describedby={multiple && selectedLabels ? selectionId : undefined}
                />
                <ComboboxButton aria-label={`Show ${label.toLowerCase()}`} className="absolute inset-y-0 right-0 flex items-center rounded-r-lg px-3 text-gray-400 disabled:opacity-60">
                    <ChevronDown size={16} aria-hidden="true" />
                </ComboboxButton>
            </div>
            <ComboboxOptions anchor={{ to: 'bottom start', gap: 4 }} modal={false} className="z-[1000] max-h-60 w-[var(--input-width)] overflow-auto rounded-md bg-white py-1 text-sm shadow-lg ring-1 ring-black/5 dark:bg-[#1b2e4b]">
                {filteredOptions.length === 0 ? (
                    <div role="status" className="px-4 py-2 text-gray-500 dark:text-gray-400">
                        {search ? 'No matches found.' : 'No options available.'}
                    </div>
                ) : filteredOptions.map((option) => (
                    <ComboboxOption key={option.value} value={option.value} className="group flex cursor-pointer items-center gap-2 px-3 py-2 text-gray-900 data-[focus]:bg-primary/10 data-[focus]:text-primary dark:text-gray-100">
                        <Check size={16} aria-hidden="true" className="invisible shrink-0 text-primary group-data-[selected]:visible" />
                        <span className="min-w-0 break-words group-data-[selected]:font-medium">{option.label}</span>
                    </ComboboxOption>
                ))}
            </ComboboxOptions>
            {multiple && selectedLabels && (
                <p id={selectionId} title={selectedLabels} className="truncate px-1 text-sm text-gray-600 dark:text-gray-300">
                    {selectedLabels}
                </p>
            )}
        </Combobox>
    );
}
