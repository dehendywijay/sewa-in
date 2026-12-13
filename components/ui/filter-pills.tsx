export function FilterPills<T extends string>({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: readonly T[];
  selected: T;
  onChange: (option: T) => void;
}) {
  return (
    <div className="filter-pills" role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option} type="button" aria-pressed={selected === option} onClick={() => onChange(option)}>
          {option}
        </button>
      ))}
    </div>
  );
}
