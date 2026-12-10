import { View, Text, StyleSheet } from "react-native";
import { Controller, useFormContext } from "react-hook-form";
import { styles } from "@/styles/styles";
import LabeledDropdownField from "@/components/ui/LabeledDropdownField";
import ValidatedField from "@/components/ui/ValidatedField";
import TextField from "@/components/ui/TextField";
import {
  validateEffektiverWurzelraum,
  validateGrundigkeit,
} from "@/lib/validation/fieldValidation";
import { HUMUSFORMEN } from "@/data/aufnahmeOptions";
import { WithUnit } from "../shared";
import type { AufnahmeFormData } from "./types";

/**
 * "Profil" block: Bodentyp, Humusform, Ausgangsgestein, Gründigkeit and
 * Effektiver Wurzelraum.
 */
export default function ProfilSection() {
  const { control } = useFormContext<AufnahmeFormData>();

  return (
    <>
      <Text style={[styles.sectionTitle, localStyles.sectionGap]}>Profil</Text>

      <View style={styles.formRow}>
        <View style={styles.halfField}>
          <Text style={styles.fieldLabel}>Bodentyp (60)</Text>
          <Controller
            control={control}
            name="bodentyp"
            render={({ field: { onChange, value } }) => (
              <TextField
                placeholder="z.B. Braunerde"
                onChangeText={onChange}
                value={value}
              />
            )}
          />
        </View>
        <View style={[styles.halfField, { flex: 0.6 }]}>
          <Text style={styles.fieldLabel}>Abk.</Text>
          <Controller
            control={control}
            name="bodtyp_abk"
            render={({ field: { onChange, value } }) => (
              <TextField
                placeholder="BB"
                autoCapitalize="characters"
                onChangeText={onChange}
                value={value}
              />
            )}
          />
        </View>
      </View>

      <View style={styles.formRow}>
        <View style={styles.halfField}>
          <Text style={styles.fieldLabel}>Humusform (63)</Text>
          <Controller
            control={control}
            name="humusform"
            render={({ field: { onChange, value } }) => (
              <LabeledDropdownField
                value={value}
                options={HUMUSFORMEN}
                placeholder="Auswählen…"
                onChange={onChange}
              />
            )}
          />
        </View>
        <View style={[styles.halfField, { flex: 0.6 }]}>
          <Text style={styles.fieldLabel}>Abk.</Text>
          <Controller
            control={control}
            name="humsfrm_abk"
            render={({ field: { onChange, value } }) => (
              <TextField
                placeholder="mf"
                onChangeText={onChange}
                value={value}
              />
            )}
          />
        </View>
      </View>

      <Text style={styles.fieldLabel}>Ausgangsgestein (62)</Text>
      <Controller
        control={control}
        name="ausgangsgestein"
        render={({ field: { onChange, value } }) => (
          <TextField
            placeholder="z.B. Kalkstein"
            onChangeText={onChange}
            value={value}
          />
        )}
      />

      <Text style={[styles.fieldLabel, { marginTop: 8 }]}>Gründigkeit</Text>
      <Controller
        control={control}
        name="grundigkeit"
        render={({ field: { onChange, value } }) => (
          <WithUnit unit="cm">
            <ValidatedField
              keyboardType="number-pad"
              placeholder="z.B. 120"
              onChangeText={onChange}
              value={value}
              validate={validateGrundigkeit}
              fieldLabel="Gründigkeit"
            />
          </WithUnit>
        )}
      />

      <Text style={styles.fieldLabel}>Effektiver Wurzelraum</Text>
      <Controller
        control={control}
        name="effektiver_wurzelraum"
        render={({ field: { onChange, value } }) => (
          <WithUnit unit="cm">
            <ValidatedField
              keyboardType="number-pad"
              placeholder="z.B. 80"
              onChangeText={onChange}
              value={value}
              validate={validateEffektiverWurzelraum}
              fieldLabel="Effektiver Wurzelraum"
            />
          </WithUnit>
        )}
      />
    </>
  );
}

const localStyles = StyleSheet.create({
  sectionGap: {
    marginTop: 16,
  },
});
