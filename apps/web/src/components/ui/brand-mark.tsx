export function BrandMark() {
  return (
    <div className="flex h-10 items-center gap-2.5">
      <span className="flex size-[30px] items-center justify-center rounded-lg bg-christmas">
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 2 14 10 22 12 14 14 12 22 10 14 2 12 10 10Z" fill="#fff" />
        </svg>
      </span>
      <span className="text-[17px] font-medium tracking-[-0.01em]">Which Christmas?</span>
    </div>
  );
}
