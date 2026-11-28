import { useMemo, useState, type ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowDownAZ, Shuffle, Trash2 } from "lucide-react";

const INITIAL_LIST = [
  "Luffy",
  "Zoro",
  "Nami",
  "Usopp",
  "Sanji",
  "Chopper",
  "Robin",
  "Franky",
  "Brook",
  "Jinbe",
  "Ace",
  "Shanks",
];
const COLORS = [
  "#f59e0b",
  "#dc2626",
  "#2563eb",
  "#16a34a",
];

function point(angle: number, radius: number) {
  const radians = angle * Math.PI / 180;
  return `${(150 + Math.cos(radians) * radius).toFixed(3)} ${(150 + Math.sin(radians) * radius).toFixed(3)}`;
}

function segmentPath(start: number, end: number) {
  return `M 150 150 L ${point(start, 146)} A 146 146 0 ${end - start > 180 ? 1 : 0} 1 ${point(end, 146)} Z`;
}

function shuffle<T>(items: T[]) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function WheelSegment({ item, index, count, step }: { item: string; index: number; count: number; step: number }) {
  const start = -90 + index * step;
  const center = start + step / 2;
  const radians = center * Math.PI / 180;
  const x = 150 + Math.cos(radians) * 90;
  const y = 150 + Math.sin(radians) * 90;
  const fontSize = Math.min(15, Math.max(6, step * 0.42));

  return (
    <g>
      {count === 1 ? <circle cx="150" cy="150" r="146" fill={COLORS[0]} /> : <path d={segmentPath(start, start + step)} fill={COLORS[index % COLORS.length]} stroke="rgba(255,255,255,.4)" strokeWidth="0.5" />}
      <text x={x} y={y} transform={`rotate(${center} ${x} ${y})`} fill={index % COLORS.length === 0 ? "#111827" : "white"} fontSize={fontSize} textAnchor="middle" dominantBaseline="middle" className="select-none">{item.length > 18 ? `${item.slice(0, 17)}…` : item}</text>
    </g>
  );
}

export function SpinWheelTool() {
  const [listText, setListText] = useState(INITIAL_LIST.join("\n"));
  const [duplicates, setDuplicates] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [pendingResult, setPendingResult] = useState<{ label: string; key: string } | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [removeResult, setRemoveResult] = useState(false);
  const [excludedEntries, setExcludedEntries] = useState<Set<string>>(() => new Set());

  const items = useMemo(() => listText.split(/\r?\n/).map((item) => item.trim()).filter(Boolean), [listText]);
  const entries = useMemo(() => Array.from({ length: duplicates }, (_, copyIndex) => items.map((item, sourceIndex) => ({
    label: item,
    key: `${copyIndex}:${sourceIndex}`,
  }))).flat().filter((entry) => !excludedEntries.has(entry.key)), [items, duplicates, excludedEntries]);
  const step = 360 / entries.length;

  function spin() {
    if (!entries.length) return;
    const index = Math.floor(Math.random() * entries.length);
    const center = -90 + (index + 0.5) * step;
    const desired = ((-center % 360) + 360) % 360;
    const current = ((rotation % 360) + 360) % 360;
    const adjustment = (desired - current + 360) % 360;
    setPendingResult(entries[index]);
    setResult(null);
    setSpinning(true);
    setRotation(rotation + 360 * 5 + adjustment);
  }

  function finishSpin() {
    if (!spinning) return;
    setSpinning(false);
    setResult(pendingResult?.label ?? null);
    if (removeResult && pendingResult) {
      setExcludedEntries((current) => new Set(current).add(pendingResult.key));
    }
    setPendingResult(null);
  }

  function editList(event: ChangeEvent<HTMLTextAreaElement>) {
    setListText(event.target.value);
    setResult(null);
    setExcludedEntries(new Set());
  }

  function shuffleList() {
    setListText(shuffle(items).join("\n"));
    setResult(null);
    setExcludedEntries(new Set());
  }

  function sortList() {
    setListText([...items].sort((a, b) => a.localeCompare(b)).join("\n"));
    setExcludedEntries(new Set());
  }

  function clearList() {
    setListText("");
    setResult(null);
    setExcludedEntries(new Set());
  }

  function changeDuplicates(event: ChangeEvent<HTMLInputElement>) {
    setDuplicates(Math.min(10, Math.max(1, Number(event.target.value) || 1)));
  }

  function changeRemoveResult(event: ChangeEvent<HTMLInputElement>) {
    setRemoveResult(event.target.checked);
  }

  function restoreItems() {
    setExcludedEntries(new Set());
  }

  const segments = entries.map((item, index) => <WheelSegment key={index} item={item.label} index={index} count={entries.length} step={step} />);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
      <section className="flex min-w-0 flex-col items-center gap-4" aria-label="Spin the wheel">
        <div className="relative w-full max-w-162.5 pr-5">
          <button
            type="button"
            className="block w-full cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed"
            onClick={spin}
            disabled={!entries.length}
            aria-label="Spin the wheel"
          >
            <svg
              viewBox="0 0 300 300"
              className="w-full overflow-visible drop-shadow-lg"
              role="img"
              aria-label={`Wheel with ${entries.length} entries`}
            >
              <g style={{ transform: `rotate(${rotation}deg)`, transformOrigin: "150px 150px", transition: spinning ? "transform 4s cubic-bezier(0.12, 0.72, 0.12, 1)" : "none" }} onTransitionEnd={finishSpin}>
                {segments}
                <circle cx="150" cy="150" r="33" fill="var(--background)" stroke="rgba(100,100,100,.5)" strokeWidth="1" />
              </g>
            </svg>
          </button>
          <svg
            viewBox="0 0 30 36"
            className="pointer-events-none absolute top-1/2 right-0 z-10 w-9 -translate-y-1/2 drop-shadow-md"
            aria-hidden="true"
          >
            <path d="M 29 2 Q 29 0 26 1 L 2 16 Q 0 18 2 20 L 26 35 Q 29 36 29 33 Z" fill="#f59e0b" stroke="white" strokeWidth="2" />
          </svg>
        </div>
        <p className="text-sm text-muted-foreground">Click the wheel to spin</p>
        <div role="status" aria-live="polite" className="min-h-12 text-center text-xl font-semibold">
          {spinning ? "Spinning…" : result ? `Result: ${result}` : entries.length ? "Ready to spin" : "Add items to spin"}
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4" aria-label="Edit wheel">
        <h2 className="font-semibold">Edit wheel</h2>
        <div className="space-y-2">
          <label htmlFor="wheel-list" className="text-sm font-medium">Edit list</label>
          <textarea
            id="wheel-list"
            value={listText}
            onChange={editList}
            disabled={spinning}
            rows={12}
            placeholder="One item per line"
            className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <p className="text-xs text-muted-foreground">One item per line · {entries.length} of {items.length * duplicates} entries on wheel</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={spinning || items.length < 2}
            onClick={shuffleList}
          >
            <Shuffle className="size-4" /> Shuffle
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={spinning || items.length < 2}
            onClick={sortList}
          >
            <ArrowDownAZ className="size-4" /> Sort
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={spinning || !listText}
            onClick={clearList}
            aria-label="Clear"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
        <div className="space-y-2">
          <label htmlFor="wheel-duplicates" className="text-sm font-medium">Number of duplicates</label>
          <Input
            id="wheel-duplicates"
            type="number"
            min={1}
            max={10}
            value={duplicates}
            disabled={spinning}
            onChange={changeDuplicates}
          />
          <p className="text-xs text-muted-foreground">Repeat each list item on the wheel ({entries.length} segments).</p>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={removeResult} onChange={changeRemoveResult} disabled={spinning} className="size-4 accent-primary" />
          Remove result from future spins
        </label>
        {excludedEntries.size > 0 && <Button type="button" variant="outline" size="sm" disabled={spinning} onClick={restoreItems}>Restore removed items</Button>}
      </section>
    </div>
  );
}
