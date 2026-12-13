export function CarouselDots({ className, label, slides, selected, onChange }: {
  className?: string;
  label: string;
  slides: readonly string[];
  selected: number;
  onChange: (index: number) => void;
}) {
  return (
    <div className={className} role="group" aria-label={label}>
      {slides.map((name, index) => (
        <button key={name} type="button" aria-label={name} aria-pressed={selected === index} onClick={() => onChange(index)} />
      ))}
    </div>
  );
}
