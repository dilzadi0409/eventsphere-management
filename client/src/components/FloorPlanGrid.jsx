import { Building2, DollarSign, Layers } from 'lucide-react';

const STATUS_STYLES = {
  available: 'bg-emerald-50 border-emerald-300 text-emerald-900 hover:bg-emerald-100',
  reserved: 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100',
  occupied: 'bg-indigo-50 border-indigo-300 text-indigo-900 hover:bg-indigo-100',
  maintenance: 'bg-slate-100 border-slate-300 text-slate-600 hover:bg-slate-200',
};

const BADGE_STYLES = {
  available: 'bg-emerald-100 text-emerald-800',
  reserved: 'bg-amber-100 text-amber-800',
  occupied: 'bg-indigo-100 text-indigo-800',
  maintenance: 'bg-slate-200 text-slate-700',
};

export default function FloorPlanGrid({
  booths = [],
  cols = 4,
  selectedBoothId = null,
  onSelectBooth,
  highlightExhibitorId = null,
}) {
  if (!booths || booths.length === 0) {
    return (
      <div className="p-8 text-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-500">
        No booths configured on this floor plan yet.
      </div>
    );
  }

  const maxCol = Math.max(
    cols || 4,
    ...booths.map((b) => b.position?.col || 1)
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-emerald-400 inline-block" /> Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-amber-400 inline-block" /> Reserved
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-indigo-500 inline-block" /> Occupied
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-slate-400 inline-block" /> Maintenance
        </span>
      </div>

      <div className="overflow-x-auto pb-2">
        <div
          className="grid gap-3 min-w-[540px]"
          style={{ gridTemplateColumns: `repeat(${Math.min(maxCol, 8)}, minmax(0, 1fr))` }}
        >
          {booths.map((booth) => {
            const isSelected = selectedBoothId === booth._id;
            const isHighlighted =
              highlightExhibitorId &&
              (booth.exhibitor?._id === highlightExhibitorId || booth.exhibitor === highlightExhibitorId);

            return (
              <button
                key={booth._id}
                type="button"
                onClick={() => onSelectBooth && onSelectBooth(booth)}
                aria-label={`Booth ${booth.boothNumber}, ${booth.status}, ${booth.size}, $${booth.price}`}
                className={`text-left p-3 rounded-xl border-2 transition-all ${
                  STATUS_STYLES[booth.status] || STATUS_STYLES.available
                } ${isSelected ? 'ring-2 ring-indigo-600 ring-offset-2 scale-[1.01]' : ''} ${
                  isHighlighted ? 'ring-2 ring-rose-500 ring-offset-2' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-sm">{booth.boothNumber}</span>
                  <span
                    className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded ${
                      BADGE_STYLES[booth.status] || BADGE_STYLES.available
                    }`}
                  >
                    {booth.status}
                  </span>
                </div>

                <div className="mt-2 space-y-1 text-xs">
                  <p className="flex items-center gap-1 opacity-80">
                    <Layers className="w-3 h-3 shrink-0" />
                    <span className="capitalize">{booth.size}</span> ({booth.dimensions})
                  </p>
                  <p className="flex items-center gap-1 font-medium">
                    <DollarSign className="w-3 h-3 shrink-0" />
                    {booth.price}
                  </p>
                  {booth.exhibitor ? (
                    <p className="flex items-center gap-1 font-semibold truncate pt-1 border-t border-black/10">
                      <Building2 className="w-3 h-3 shrink-0" />
                      <span className="truncate">
                        {booth.exhibitor.companyName || booth.exhibitor.name}
                      </span>
                    </p>
                  ) : (
                    <p className="text-[11px] opacity-70 pt-1 border-t border-black/10">
                      {booth.position?.zone || 'Main Hall'}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
