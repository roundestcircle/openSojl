import { useLocalSearchParams, useNavigation } from "expo-router";
import { useLayoutEffect, useCallback, useState } from "react";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";

import {
  getHorizont,
  saveHorizont,
  type HorizontData,
} from "@/lib/db/horizontQueries";
import { horizontUserDataChanged } from "@/lib/db/status";
import HorizontForm from "@/components/forms/horizont/HorizontForm";
import { useAutosave } from "@/hooks/useAutosave";
import { useReopenOnEdit } from "@/hooks/useReopenOnEdit";
import { spacing } from "@/styles/theme";

/** Route params may arrive as arrays in edge cases; normalize to a number. */
const toInt = (p: string | string[]) =>
  parseInt(Array.isArray(p) ? p[0] : p, 10);

/**
 * Individual horizon detail screen.
 * Loads the horizon by aufnahme_id + nummer, passes it to HorizontForm,
 * and autosaves every form change to SQLite.
 */
export default function HorizontScreen() {
  const params = useLocalSearchParams<{ aufnahmeId: string; nr: string }>();
  const aufnahmeId = toInt(params.aufnahmeId);
  const nummer = toInt(params.nr);
  const navigation = useNavigation();

  useLayoutEffect(() => {
    navigation.setOptions({ title: `Horizont ${nummer}` });
  }, [navigation, nummer]);

  // The form only uses this as initial values, so read it once (synchronous).
  const [horizont] = useState(() => getHorizont(aufnahmeId, nummer));

  const reopenOnEdit = useReopenOnEdit(aufnahmeId);

  /**
   * Status is derived inside saveHorizont from the filled fields. The first
   * change of user data reopens a closed Aufnahme/Kampagne.
   */
  const handleSave = useCallback(
    (data: HorizontData) => {
      reopenOnEdit(() => horizontUserDataChanged(horizont ?? {}, data));
      saveHorizont(aufnahmeId, nummer, data);
    },
    [aufnahmeId, nummer, horizont, reopenOnEdit],
  );
  // Debounced so per-keystroke changes don't each run a full-row UPDATE;
  // flushed on blur, backgrounding and unmount.
  const autosave = useAutosave(handleSave);

  return (
    <KeyboardAwareScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ padding: spacing.screen, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
      enableOnAndroid
      extraScrollHeight={165}
    >
      <HorizontForm initialData={horizont} onSave={autosave} />
    </KeyboardAwareScrollView>
  );
}
