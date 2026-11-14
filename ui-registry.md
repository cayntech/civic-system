# UI patterns

### Message recipient picker

Files: `admin/src/pages/sms-messages/components/RecipientSelectionPicker.tsx`, `admin/src/components/form/FormSelect.tsx`, `admin/src/components/form/FormSearchSelect.tsx`
Last updated: 2026-11-14

| Property | Existing classes retained |
| --- | --- |
| Summary background | `bg-gray-50 dark:bg-black/20` |
| Summary border | `border border-gray-200 dark:border-gray-700` |
| Summary radius | `rounded-md` |
| Primary text | `text-sm font-semibold text-gray-700 dark:text-gray-200` |
| Secondary text | `text-gray-500 dark:text-gray-400` |
| Spacing | `space-y-4` between fields, `space-y-2` within summaries, `p-3` for summaries |
| Accent | `text-primary` for icons and recipient estimates |
| Retry action | `text-primary font-medium hover:underline` |
| Error text | `text-red-600 dark:text-red-400` |
| Select control | Existing `FormSelect` with `border-2 rounded-lg`, `px-4 py-2.5`, and primary focus/selected states |
| Searchable audience fields | `FormSearchSelect` keeps the same border and focus styling. Selected labels stay visible below multiple selection fields while the input filters options. |
| Summary shadow | None |

Pattern notes: Latest-list summaries match the existing recipient estimate panel. Keep list identity and stored contact count separate from the active, opted-in recipient estimate. Loading, error, missing-list, and empty-list states must not enable list sending. Keep recipient controls shared across trigger and scheduling dialogs.
