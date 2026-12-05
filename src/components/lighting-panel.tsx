import { useState } from "react";
import { Lightbulb } from "lucide-react";

import { PanelSection, PanelShell } from "@/components/panel";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import type { DeviceState } from "@/lib/api";

interface Props {
  state: DeviceState;
  onApply: (mode: string, color: string, brightness: number, speed: number, zone: number | null) => void;
}

const presets = ["#FFFFFF", "#FF3030", "#FF8A00", "#FFE600", "#38D66B", "#00C8FF", "#315BFF", "#A855F7", "#FF4FA3"];

export function LightingPanel({ state, onApply }: Props) {
  const [mode, setMode] = useState("static");
  const [color, setColor] = useState("#00E5A0");
  const [brightness, setBrightness] = useState(100);
  const [speed, setSpeed] = useState(60);
  const [zone, setZone] = useState("all");
  const clusters = state.lighting?.clusters ?? 0;
  const validColor = /^#[0-9A-F]{6}$/.test(color);

  if (!clusters) {
    return (
      <PanelShell title="Подсветка">
        <PanelSection>
          <div className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
            This device did not report the LIGHTSYNC RGB Effects feature (0x8071). Check that it is the LIGHTSYNC revision and close Logitech G HUB before trying again.
          </div>
        </PanelSection>
      </PanelShell>
    );
  }

  return (
    <PanelShell title="Подсветка" aside={`${clusters} RGB zone${clusters === 1 ? "" : "s"}`}>
      <PanelSection title="Эффект" help="Изменения отправляются в мышь после нажатия «Применить».">
        <div className="grid grid-cols-2 gap-2">
          {[
            ["static", "Постоянный цвет"],
            ["breathing", "Дыхание"],
            ["cycle", "Смена цветов"],
            ["wave", "Цветовая волна"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setMode(value)}
              aria-pressed={mode === value}
              className={`rounded-lg border px-3 py-3 text-left text-sm font-semibold transition-colors ${mode === value ? "border-primary bg-primary/10 text-primary" : "border-border bg-card hover:bg-accent"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </PanelSection>

      <PanelSection title="Цвет" help="Используется для постоянного цвета и эффекта дыхания. Смена цветов и волна генерируют цвета самостоятельно.">
        <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
          <input
            aria-label="Цвет RGB"
            type="color"
            value={color}
            onChange={(event) => setColor(event.target.value.toUpperCase())}
            className="h-12 w-14 cursor-pointer rounded-md border-0 bg-transparent p-0"
          />
          <div className="min-w-0 flex-1">
            <Label htmlFor="lighting-hex">Цвет HEX</Label>
            <input
              id="lighting-hex"
              value={color}
              onChange={(event) => {
                const next = event.target.value.toUpperCase();
                if (/^#[0-9A-F]{0,6}$/.test(next)) setColor(next);
              }}
              onBlur={() => { if (!/^#[0-9A-F]{6}$/.test(color)) setColor("#00E5A0"); }}
              className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-sm uppercase"
              maxLength={7}
            />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {presets.map((preset) => (
            <button key={preset} type="button" title={preset} aria-label={`Set color ${preset}`} onClick={() => setColor(preset)} className={`size-7 rounded-full border-2 ${color === preset ? "border-foreground ring-2 ring-primary/40" : "border-border"}`} style={{ backgroundColor: preset }} />
          ))}
        </div>
      </PanelSection>

      <PanelSection title="Зона" help="Выберите одну группу светодиодов или примените эффект ко всем обнаруженным группам.">
        <Select value={zone} onValueChange={setZone}>
          <SelectTrigger className="h-10 w-full bg-card"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Все зоны</SelectItem>
            {Array.from({ length: clusters }, (_, i) => <SelectItem key={i} value={String(i)}>Zone {i + 1}</SelectItem>)}
          </SelectContent>
        </Select>
      </PanelSection>

      <PanelSection title={`Brightness · ${brightness}%`}>
        <Slider value={[brightness]} min={1} max={100} step={1} onValueChange={(v) => setBrightness(v[0] ?? 100)} />
      </PanelSection>

      <PanelSection title={`Effect speed · ${speed}%`} help="Чем выше значение, тем быстрее эффекты дыхания, смены цветов и волны.">
        <Slider value={[speed]} min={1} max={100} step={1} onValueChange={(v) => setSpeed(v[0] ?? 60)} />
      </PanelSection>

      <PanelSection>
        <Button className="h-11 w-full font-bold" disabled={!validColor} onClick={() => onApply(mode, color, brightness, speed, zone === "all" ? null : Number(zone))}>
          <Lightbulb className="size-4" /> Apply lighting
        </Button>
        <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
          Lighting is applied as a volatile software setting. Switching to software mode may be required; the mouse's on-board profile can take control again after power is removed.
        </p>
      </PanelSection>
    </PanelShell>
  );
}
