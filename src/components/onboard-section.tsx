import { useState } from "react";
import { open, save } from "@tauri-apps/plugin-dialog";
import { Download, HardDrive, Pencil, RefreshCw, Upload } from "lucide-react";
import { toast } from "sonner";

import { OnboardSlotEditor } from "@/components/onboard-slot-editor";
import { PanelSection } from "@/components/panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { api, type DeviceSummary, type OnboardButton, type OnboardProfile, type OnboardSnapshot, type SlotSettings } from "@/lib/api";
import { cn } from "@/lib/utils";

/** Buttons that do something other than their own mouse button. */
function remapped(buttons: OnboardButton[]): OnboardButton[] {
  return buttons.filter((b, i) => b.description !== `Mouse button ${i + 1}`);
}

function ProfileCard({ profile, active, onEdit }: { profile: OnboardProfile; active: boolean; onEdit?: () => void }) {
  const changed = remapped(profile.buttons);
  const gshift = profile.gshift_buttons.filter((b) => b.kind !== "disabled");
  return (
    <div className={cn("rounded-lg bg-secondary/60 px-3.5 py-3 text-[13px]", !profile.enabled && "opacity-60")}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">
          {profile.rom ? "Заводские настройки" : `Slot ${profile.slot}`}
          {profile.name ? ` · ${profile.name}` : ""}
        </span>
        {active && <Badge>Активен</Badge>}
        {!profile.enabled && <Badge variant="secondary">Отключено</Badge>}
        {profile.crc_valid === false && <Badge variant="destructive">Ошибка контрольной суммы</Badge>}
        <span className="ml-auto text-xs text-muted-foreground tabular-nums">{profile.report_rate_hz} Hz</span>
        {onEdit && (
          <Button variant="ghost" size="icon-sm" aria-label={`Edit slot ${profile.slot}`} onClick={onEdit}>
            <Pencil />
          </Button>
        )}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {profile.dpi_levels.map((dpi, i) => (
          <span
            key={i}
            title={i === profile.default_dpi_index ? "Начальный DPI" : undefined}
            className={cn(
              "rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums",
              i === profile.default_dpi_index ? "bg-primary text-primary-foreground" : "bg-background/60 text-muted-foreground",
            )}
          >
            {dpi}
          </span>
        ))}
      </div>
      <div className="mt-2 text-xs text-muted-foreground">
        {changed.length === 0 ? (
          "Кнопки: стандартные"
        ) : (
          <>Buttons: {changed.map((b) => `${profile.buttons.indexOf(b) + 1} → ${b.description}`).join(", ")}</>
        )}
        {gshift.length > 0 && <> · G-Shift: {gshift.length} assigned</>}
      </div>
    </div>
  );
}

/** Profiles stored in the mouse: view, edit DPI/report rate per slot, back up and restore. */
export function OnboardSection({ device, supportedDpi }: { device: DeviceSummary; supportedDpi: number[] }) {
  const [snapshot, setSnapshot] = useState<OnboardSnapshot | null>(null);
  const [reading, setReading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<OnboardProfile | null>(null);
  const [restorePath, setRestorePath] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);

  const writeSlot = async (settings: SlotSettings) => {
    try {
      const result = await api.writeOnboardSlot(device.id, settings);
      setSnapshot(result.snapshot);
      if (result.report.unchanged) {
        toast.info(`Slot ${settings.slot} already has these settings`);
      } else {
        toast.success(`Slot ${settings.slot} saved to the mouse`, {
          description: `Verified by reading it back. Backup: ${result.backup_path}`,
        });
      }
      return true;
    } catch (e) {
      toast.error(String(e));
      return false;
    }
  };

  const pickRestore = async () => {
    const path = await open({
      title: "Восстановить встроенную память из резервной копии",
      multiple: false,
      directory: false,
      filters: [{ name: "Резервная копия", extensions: ["json"] }],
    });
    if (typeof path === "string") setRestorePath(path);
  };

  const restore = async () => {
    if (!restorePath) return;
    setRestoring(true);
    try {
      const result = await api.restoreOnboardBackup(device.id, restorePath);
      setSnapshot(result.snapshot);
      toast.success(
        result.sectors_written === 0 ? "Содержимое мыши уже соответствует этой резервной копии" : `Restored ${result.sectors_written} sector(s) from the backup`,
        { description: `The previous state was backed up to ${result.backup_path}` },
      );
      setRestorePath(null);
    } catch (e) {
      toast.error(String(e));
    } finally {
      setRestoring(false);
    }
  };

  const read = async () => {
    setReading(true);
    try {
      setSnapshot(await api.onboardSnapshot(device.id));
    } catch (e) {
      toast.error(`Could not read on-board memory: ${e}`);
    } finally {
      setReading(false);
    }
  };

  const backup = async () => {
    const date = new Date().toISOString().slice(0, 10);
    const path = await save({
      title: "Сохранить резервную копию встроенной памяти",
      defaultPath: `open-ghub-onboard-${device.name.replace(/[^\w-]+/g, "_")}-${date}.json`,
      filters: [{ name: "Резервная копия", extensions: ["json"] }],
    });
    if (!path) return;
    setSaving(true);
    try {
      await api.saveOnboardBackup(device.id, path);
      toast.success("Резервная копия встроенной памяти создана");
    } catch (e) {
      toast.error(String(e));
    } finally {
      setSaving(false);
    }
  };

  const info = snapshot?.info;
  return (
    <PanelSection
      title="Встроенная память"
      help="Профили, сохранённые в мыши. Используются во встроенном режиме даже при закрытом Open GHub. Чтение не изменяет мышь; перед каждой записью создаётся резервная копия."
    >
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={read} disabled={reading}>
          <RefreshCw className={cn(reading && "animate-spin")} /> {snapshot ? "Прочитать снова" : "Прочитать из мыши"}
        </Button>
        <Button variant="ghost" onClick={backup} disabled={saving}>
          <Download /> {saving ? "Сохранение…" : "Сохранить копию…"}
        </Button>
        <Button variant="ghost" onClick={pickRestore} disabled={restoring}>
          <Upload /> Restore from backup…
        </Button>
      </div>

      {snapshot && info && (
        <div className="mt-4 grid gap-2">
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <HardDrive className="size-3.5" />
            {info.profile_count} profile slots · {info.button_count} buttons · format {info.profile_format} ·{" "}
            {info.sector_count} sectors of {info.sector_size} bytes ·{" "}
            {snapshot.active_profile === 0 ? "none active (software mode)" : `slot ${snapshot.active_profile} active`}
          </p>
          {!snapshot.directory_crc_valid && (
            <p className="text-xs text-destructive">Контрольная сумма каталога профилей не совпала; мышь использует заводской профиль.</p>
          )}
          {snapshot.profiles.map((p) => (
            <ProfileCard
              key={`u${p.slot}`}
              profile={p}
              active={snapshot.active_profile === p.slot}
              onEdit={p.crc_valid ? () => setEditing(p) : undefined}
            />
          ))}
          {snapshot.rom_profiles.map((p) => (
            <ProfileCard key={`r${p.slot}`} profile={p} active={false} />
          ))}
        </div>
      )}

      <OnboardSlotEditor profile={editing} supportedDpi={supportedDpi} onClose={() => setEditing(null)} onSave={writeSlot} />

      <Dialog open={restorePath !== null} onOpenChange={(o) => !o && setRestorePath(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Восстановить встроенную память?</DialogTitle>
            <DialogDescription>
              The mouse's profile directory and user profiles will be replaced with the ones in this backup. The factory
              profile is never touched, and the current memory is backed up first.
            </DialogDescription>
          </DialogHeader>
          <p className="font-mono text-xs break-all text-muted-foreground">{restorePath}</p>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRestorePath(null)}>
              Cancel
            </Button>
            <Button onClick={restore} disabled={restoring}>
              <Upload /> {restoring ? "Восстановление…" : "Восстановить"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PanelSection>
  );
}
