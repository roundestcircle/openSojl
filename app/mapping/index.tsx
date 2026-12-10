import { useCallback, useState } from "react";
import { View, Text, FlatList, Alert, StyleSheet } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { styles } from "@/styles/styles";
import {
  getAllFeldkampagnen,
  createFeldkampagne,
  deleteFeldkampagne,
  closeFeldkampagne,
  countOffeneAufnahmen,
  renameFeldkampagne,
  reopenFeldkampagneIfClosed,
  type Feldkampagne,
} from "@/lib/db/feldkampagneQueries";
import { KA6_NOTICE } from "@/data/ka6Notice";
import { exportKampagneAsZip } from "@/lib/io/csvExport";
import { pickAndImportCampaignZip } from "@/lib/io/zipImport";
import { pickAndImportGpx } from "@/lib/io/gpxImport";
import { HelpButton, useInstruction } from "@/components/ui/Instruction";
import Button from "@/components/ui/Button";
import {
  ConfirmDialog,
  MenuDialog,
  TextInputDialog,
  type MenuItem,
} from "@/components/ui/Dialog";
import NavRow from "@/components/ui/NavRow";
import StatusBadge from "@/components/ui/StatusBadge";
import { useMenuTarget } from "@/hooks/useMenuTarget";
import { formatDate } from "@/lib/formatDate";
import { count } from "@/lib/text";
import { spacing } from "@/styles/theme";

const INSTRUCTION =
  "Über „Kampagne starten oder laden“ beginnst du eine neue, leere Kampagne, lädst eine geplante Kampagne (Wegpunkte aus einer GPX-Datei, eine Aufnahme je Wegpunkt) oder setzt eine exportierte Kampagne (ZIP-Datei) fort. Innerhalb der Kampagne kannst du mehrere Bodenaufnahmen erstellen und in diesen deine erhobenen Daten eintragen. Die Daten werden automatisch gespeichert. Am Ende kannst du sowohl einzelne Aufnahmen als auch die gesamte Kampagne als ZIP exportieren. Diese Datei enthält CSV-Dateien mit den Kampagnen-, Aufnahme- und Horizontdaten.\n\n" +
  "Langes Drücken auf eine Kampagne oder Aufnahme öffnet ein Menü zum Umbenennen, Abschließen bzw. Wieder öffnen und Löschen.\n\n" +
  "Mit „Standort verfolgen“ in einer Kampagne werden Aufnahmen in deiner Nähe (unter 5 m) grün hervorgehoben und ihre Distanz wird angezeigt. Über „Ort finden“ in einer Aufnahme weisen dir ein Kompasspfeil und die Entfernung den Weg zu ihren Koordinaten.\n\n" +
  KA6_NOTICE;

/** The message of a thrown error without the "Error: " prefix. */
function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

/**
 * Feldkampagnen overview screen.
 * Lists all campaigns with their status badge; long-pressing a row opens a
 * menu (Umbenennen / Abschließen or Wieder öffnen / Löschen). "Kampagne
 * starten oder laden" creates an empty campaign or imports one from a GPX or
 * ZIP file, then navigates into it.
 */
export default function FeldkampagnenScreen() {
  // Full list of campaigns, reloaded on every focus to reflect changes from child screens
  const [kampagnen, setKampagnen] = useState<Feldkampagne[]>([]);
  const instruction = useInstruction("mappingDontShowAgain", INSTRUCTION);
  const [exportingId, setExportingId] = useState<number | null>(null);
  // Whether the "Kampagne starten oder laden" menu is open
  const [startMenuOpen, setStartMenuOpen] = useState(false);
  // Whether the name dialog for a new, empty campaign is open
  const [creating, setCreating] = useState(false);
  // Import in progress (picker + reconstruction); drives the button spinner
  const [importing, setImporting] = useState(false);
  // Campaign whose long-press menu is open
  const menu = useMenuTarget<Feldkampagne>();
  // Campaign being renamed; non-null opens the name dialog
  const [renameTarget, setRenameTarget] = useState<Feldkampagne | null>(null);
  // Campaign queued for deletion; non-null triggers the confirmation dialog
  const [deleteTarget, setDeleteTarget] = useState<Feldkampagne | null>(null);
  // Campaign to close that still has open Aufnahmen; non-null shows the warning
  const [closeTarget, setCloseTarget] = useState<{
    kampagne: Feldkampagne;
    offene: number;
  } | null>(null);

  const reload = useCallback(() => setKampagnen(getAllFeldkampagnen()), []);
  useFocusEffect(reload);

  /** Exports a Feldkampagne as a ZIP and opens the system share dialog. */
  const handleExport = async (item: Feldkampagne) => {
    try {
      setExportingId(item.id);
      await exportKampagneAsZip(item.id, item.name);
    } catch (e) {
      Alert.alert("Export fehlgeschlagen", String(e));
    } finally {
      setExportingId(null);
    }
  };

  /** Creates an empty Feldkampagne, then navigates to its detail screen. */
  const handleCreate = (name: string) => {
    const id = createFeldkampagne(name);
    setCreating(false);
    router.push(`/mapping/kampagne/${id}`);
  };

  /**
   * Runs a file import (GPX or ZIP): navigates into the new campaign and
   * reports the result. No-ops on cancel; alerts on failure.
   */
  const runImport = async (
    pick: () => Promise<{ campaignId: number; message: string } | null>,
  ) => {
    setStartMenuOpen(false);
    try {
      setImporting(true);
      const result = await pick();
      if (!result) return; // cancelled
      router.push(`/mapping/kampagne/${result.campaignId}`);
      Alert.alert("Import abgeschlossen", result.message);
    } catch (e) {
      Alert.alert("Import fehlgeschlagen", errorMessage(e));
    } finally {
      setImporting(false);
    }
  };

  /** Planned campaign: one Aufnahme per GPX waypoint. */
  const importGpx = () =>
    runImport(async () => {
      const result = await pickAndImportGpx();
      return (
        result && {
          campaignId: result.campaignId,
          message: `${count(result.count, "Wegpunkt", "Wegpunkte")} importiert.`,
        }
      );
    });

  /** Started campaign: reconstructs a previously exported ZIP. */
  const importZip = () =>
    runImport(async () => {
      const result = await pickAndImportCampaignZip();
      if (!result) return null;
      let message = `${count(result.aufnahmen, "Aufnahme", "Aufnahmen")}, ${count(result.horizonte, "Horizont", "Horizonte")} importiert.`;
      if (result.skippedHorizonte > 0) {
        message += `\n\n${count(result.skippedHorizonte, "Horizont", "Horizonte")} ohne zugehörige Aufnahme übersprungen.`;
      }
      return { campaignId: result.campaignId, message };
    });

  const startItems: MenuItem[] = [
    {
      label: "Neue Kampagne",
      description: "Leer beginnen",
      icon: "add",
      onPress: () => {
        setStartMenuOpen(false);
        setCreating(true);
      },
    },
    {
      label: "Geplante Kampagne",
      description: "Wegpunkte aus GPX-Datei laden",
      icon: "map-outline",
      onPress: importGpx,
    },
    {
      label: "Begonnene Kampagne",
      description: "Exportierte Kampagne aus ZIP-Datei laden",
      icon: "folder-open-outline",
      onPress: importZip,
    },
  ];

  /** Closes a campaign; warns first when Aufnahmen are still open. */
  const handleClose = (kampagne: Feldkampagne) => {
    const offene = countOffeneAufnahmen(kampagne.id);
    if (offene > 0) {
      setCloseTarget({ kampagne, offene });
    } else {
      closeFeldkampagne(kampagne.id);
      reload();
    }
  };

  /** Long-press menu of the campaign `k`; every item closes the menu first. */
  const rowMenuItems = (k: Feldkampagne): MenuItem[] => {
    const run = (action: () => void) => () => {
      menu.close();
      action();
    };
    return [
      {
        label: "Umbenennen",
        icon: "create-outline",
        onPress: run(() => setRenameTarget(k)),
      },
      k.status === "abgeschlossen"
        ? {
            label: "Wieder öffnen",
            icon: "lock-open-outline",
            onPress: run(() => {
              reopenFeldkampagneIfClosed(k.id);
              reload();
            }),
          }
        : {
            label: "Abschließen",
            icon: "checkmark-done",
            onPress: run(() => handleClose(k)),
          },
      {
        label: "Löschen",
        icon: "trash-outline",
        variant: "danger",
        onPress: run(() => setDeleteTarget(k)),
      },
    ];
  };

  /**
   * Permanently deletes the target campaign (and all its Aufnahmen + Horizonte via CASCADE),
   * then refreshes the list.
   */
  const confirmDelete = () => {
    if (!deleteTarget) return;
    deleteFeldkampagne(deleteTarget.id);
    reload();
    setDeleteTarget(null);
  };

  return (
    <View style={{ flex: 1 }}>
      {instruction.modal}

      <FlatList
        data={kampagnen}
        keyExtractor={(item) => String(item.id)}
        style={{ flex: 1 }}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Noch keine Kampagnen vorhanden.</Text>
        }
        renderItem={({ item }) => (
          <NavRow
            title={item.name}
            subtitle={formatDate(item.erstellt_am)}
            badge={<StatusBadge status={item.status} />}
            onPress={() => router.push(`/mapping/kampagne/${item.id}`)}
            onLongPress={() => menu.show(item)}
            action={{
              label: "ZIP",
              accessibilityLabel: "Kampagne als ZIP exportieren",
              onPress: () => handleExport(item),
              loading: exportingId === item.id,
            }}
          />
        )}
      />

      <View style={[styles.bottomBar, localStyles.row]}>
        <Button
          title="Kampagne starten oder laden"
          icon="add"
          variant="outline"
          style={localStyles.grow}
          loading={importing}
          onPress={() => setStartMenuOpen(true)}
        />
        <HelpButton onPress={instruction.show} />
      </View>

      <MenuDialog
        visible={startMenuOpen}
        title="Kampagne starten oder laden"
        items={startItems}
        onClose={() => setStartMenuOpen(false)}
      />

      <TextInputDialog
        visible={creating}
        title="Neue Kampagne"
        placeholder="Kampagnenname"
        confirmLabel="Erstellen"
        onSubmit={handleCreate}
        onCancel={() => setCreating(false)}
      />

      <MenuDialog
        visible={menu.open}
        title={menu.target?.name ?? ""}
        items={menu.target ? rowMenuItems(menu.target) : []}
        onClose={menu.close}
      />

      <TextInputDialog
        visible={renameTarget !== null}
        title="Kampagne umbenennen"
        initialValue={renameTarget?.name}
        placeholder="Kampagnenname"
        confirmLabel="Umbenennen"
        onSubmit={(name) => {
          if (renameTarget) renameFeldkampagne(renameTarget.id, name);
          setRenameTarget(null);
          reload();
        }}
        onCancel={() => setRenameTarget(null)}
      />

      <ConfirmDialog
        visible={closeTarget !== null}
        title="Offene Aufnahmen"
        message={`${count(closeTarget?.offene ?? 0, "Aufnahme ist", "Aufnahmen sind")} noch offen. Kampagne trotzdem abschließen?`}
        confirmLabel="Trotzdem abschließen"
        tone="warning"
        onConfirm={() => {
          if (closeTarget) closeFeldkampagne(closeTarget.kampagne.id);
          setCloseTarget(null);
          reload();
        }}
        onCancel={() => setCloseTarget(null)}
      />

      <ConfirmDialog
        visible={deleteTarget !== null}
        title="Kampagne löschen"
        message={`„${deleteTarget?.name}“ und alle enthaltenen Aufnahmen löschen?`}
        confirmLabel="Löschen"
        tone="danger"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </View>
  );
}

const localStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  grow: {
    flex: 1,
  },
});
