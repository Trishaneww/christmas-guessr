export function PausedOverlay() {
  return (
    <div role="alertdialog" aria-modal="true" aria-labelledby="paused-title" className="fixed inset-0 z-30 flex items-center justify-center bg-white/90 px-8 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="flex size-[52px] items-center justify-center rounded-[14px] bg-christmas-tint">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="#C8322F" aria-hidden="true">
            <rect x="6" y="5" width="4" height="14" rx="1.5" />
            <rect x="14" y="5" width="4" height="14" rx="1.5" />
          </svg>
        </span>
        <h2 id="paused-title" className="m-0 text-[28px] font-semibold tracking-[-0.03em]">
          Paused <span className="font-medium text-faint">by the host.</span>
        </h2>
        <p className="m-0 text-[15px] text-muted-foreground">The timer is frozen. Hang tight.</p>
      </div>
    </div>
  );
}
