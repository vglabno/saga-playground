"use client";

interface SwitchProps {
  label: string;
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}

export default function Switch({
  label,
  checked = false,
  onCheckedChange,
}: SwitchProps) {
  const toggleSwitch = () => {
    if (onCheckedChange) {
      onCheckedChange(!checked);
    }
  };

  return (
    <label className="flex items-center cursor-pointer">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={toggleSwitch}
        className={`${
          checked ? 'bg-primary' : 'bg-input'
        } relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background`}
      >
        <span
          className={`${
            checked ? 'translate-x-6' : 'translate-x-1'
          } inline-block h-4 w-4 transform rounded-full bg-background shadow-sm transition-transform`}
        />
      </button>
      <div className="ml-3 text-sm font-medium text-foreground">{label}</div>
    </label>
  );
}
