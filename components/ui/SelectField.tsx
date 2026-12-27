"use client";

import * as Select from "@radix-ui/react-select";
import { ChevronIcon } from "@/components/shared/Icons";

export function SelectField({ id, label, value, onChange, options, disabled }: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  disabled?: boolean;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-2 block text-xs font-medium text-navy-500 dark:text-navy-300">{label}</label>
      <Select.Root value={value || "__all__"} onValueChange={next => onChange(next === "__all__" ? "" : next)} disabled={disabled}>
        <Select.Trigger id={id} className="flex h-11 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-navy-200 bg-white px-3 text-left text-sm text-navy-900 transition-colors hover:border-navy-400 data-[state=open]:border-saffron-500 dark:border-navy-700 dark:bg-navy-900 dark:text-white [&>span:first-child]:truncate">
          <Select.Value />
          <Select.Icon><ChevronIcon size={15} className="shrink-0 rotate-90 text-navy-400" /></Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content position="popper" sideOffset={5} collisionPadding={12} className="z-50 max-h-[min(20rem,var(--radix-select-content-available-height))] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-lg border border-navy-200 bg-white p-1 shadow-lg dark:border-navy-700 dark:bg-navy-900">
            <Select.ScrollUpButton className="flex h-7 items-center justify-center"><ChevronIcon size={14} className="-rotate-90" /></Select.ScrollUpButton>
            <Select.Viewport>
              {options.map(option => <Select.Item key={option.value} value={option.value || "__all__"} className="relative flex min-h-10 cursor-default items-center rounded-md py-2 pl-8 pr-3 text-sm text-navy-800 outline-none data-[highlighted]:bg-navy-50 data-[state=checked]:font-semibold dark:text-navy-100 dark:data-[highlighted]:bg-navy-800">
                <Select.ItemIndicator className="absolute left-3 text-saffron-600">✓</Select.ItemIndicator>
                <Select.ItemText>{option.label}</Select.ItemText>
              </Select.Item>)}
            </Select.Viewport>
            <Select.ScrollDownButton className="flex h-7 items-center justify-center"><ChevronIcon size={14} className="rotate-90" /></Select.ScrollDownButton>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}
