import { IconButton } from "./button";

export function CarouselControls({
  label,
  variant,
  onPrevious,
  onNext,
  previousDisabled,
  nextDisabled,
}: {
  label: string;
  variant?: "light" | "glass";
  onPrevious: () => void;
  onNext: () => void;
  previousDisabled?: boolean;
  nextDisabled?: boolean;
}) {
  return (
    <div className="carousel-controls">
      <IconButton icon="left" label={`${label} sebelumnya`} variant={variant} onClick={onPrevious} disabled={previousDisabled} />
      <IconButton icon="right" label={`${label} berikutnya`} variant={variant} onClick={onNext} disabled={nextDisabled} />
    </div>
  );
}
