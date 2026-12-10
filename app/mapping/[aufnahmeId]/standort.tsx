import { useCallback, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { useLocalSearchParams } from "expo-router";
import { styles } from "@/styles/styles";
import { colors, spacing } from "@/styles/theme";
import {
  getAufnahme,
  saveAufnahmeDetails,
  type AufnahmeDetails,
} from "@/lib/db/aufnahmeQueries";
import { aufnahmeUserDataChanged } from "@/lib/db/status";
import AufnahmeForm from "@/components/forms/aufnahme/AufnahmeForm";
import { useAutosave } from "@/hooks/useAutosave";
import { useReopenOnEdit } from "@/hooks/useReopenOnEdit";

/**
 * Standortdaten screen.
 * Renders AufnahmeForm for the location and profile fields of an Aufnahme.
 * Autosaves on every form change via the onSave callback.
 */
export default function StandortScreen() {
  const { aufnahmeId: param } = useLocalSearchParams<{ aufnahmeId: string }>();
  const aufnahmeId = parseInt(param, 10);

  // The form only uses the record as initial values, so read it once.
  const [aufnahme] = useState(() => getAufnahme(aufnahmeId));
  const reopenOnEdit = useReopenOnEdit(aufnahmeId);

  /**
   * Persists the form. The first change of user data reopens a closed
   * Aufnahme/Kampagne.
   */
  const handleSave = useCallback(
    (data: AufnahmeDetails) => {
      reopenOnEdit(
        () => aufnahme != null && aufnahmeUserDataChanged(aufnahme, data),
      );
      saveAufnahmeDetails(aufnahmeId, data);
    },
    [aufnahmeId, aufnahme, reopenOnEdit],
  );
  const autosave = useAutosave(handleSave);

  if (!aufnahme) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <KeyboardAwareScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ padding: spacing.screen, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
      enableOnAndroid
      extraScrollHeight={165}
    >
      <AufnahmeForm initialData={aufnahme} onSave={autosave} />
    </KeyboardAwareScrollView>
  );
}
