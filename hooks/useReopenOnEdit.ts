import { useCallback, useRef } from "react";
import { Alert, Platform, ToastAndroid } from "react-native";
import { reopenAufnahmeForEdit } from "@/lib/db/aufnahmeQueries";

/** Short non-blocking hint (Android toast; an alert elsewhere). */
export function showHint(message: string) {
  if (Platform.OS === "android") {
    ToastAndroid.show(message, ToastAndroid.SHORT);
  } else {
    Alert.alert(message);
  }
}

/**
 * Reopens the Aufnahme (and its Feldkampagne) when it is abgeschlossen and
 * shows a hint naming what was reopened. Cheap no-op when both are open.
 */
export function reopenAufnahmeWithHint(aufnahmeId: number) {
  const r = reopenAufnahmeForEdit(aufnahmeId);
  if (r.aufnahme && r.kampagne) {
    showHint("Aufnahme und Kampagne wieder geöffnet");
  } else if (r.aufnahme) {
    showHint("Aufnahme wieder geöffnet");
  } else if (r.kampagne) {
    showHint("Kampagne wieder geöffnet");
  }
}

/**
 * For form screens of an Aufnahme (Standortdaten, Horizont): returns a function
 * to call on every save with a check whether the save changes user data. The
 * first real edit reopens a closed Aufnahme/Feldkampagne (with a hint); after
 * that the check is skipped, so it runs once per screen visit and not on every
 * keystroke. Nothing can close the Aufnahme while its form is open.
 */
export function useReopenOnEdit(aufnahmeId: number) {
  const doneRef = useRef(false);
  return useCallback(
    (isUserEdit: () => boolean) => {
      if (doneRef.current || !isUserEdit()) return;
      doneRef.current = true;
      reopenAufnahmeWithHint(aufnahmeId);
    },
    [aufnahmeId],
  );
}
