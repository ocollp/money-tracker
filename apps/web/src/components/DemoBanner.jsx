export default function DemoBanner({ t, names, onExit }) {
  return (
    <div className="mx-auto w-full px-3 sm:px-6 lg:px-10 pt-2">
      <div
        role="status"
        className="glass-banner flex items-center justify-between gap-3 px-3 py-2.5 sm:px-4"
      >
        <p className="text-sm text-text-primary min-w-0">
          <span aria-hidden className="mr-1.5">🧪</span>
          {t.demoBanner(names)}
        </p>
        <button
          type="button"
          onClick={onExit}
          className="glass-btn shrink-0 px-3 py-1.5 text-xs font-semibold text-text-primary active:scale-[0.98]"
        >
          {t.demoExit}
        </button>
      </div>
    </div>
  );
}
