import { View, Text } from "react-native";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { styles } from "@/styles/styles";
import ValidatedField from "@/components/ui/ValidatedField";
import TextField from "@/components/ui/TextField";
import LabeledDropdownField, {
  type LabeledOption,
} from "@/components/ui/LabeledDropdownField";
import {
  CARBONAT_OPTIONS,
  FEINWURZELN_OPTIONS,
  PACKUNGSDICHTE_OPTIONS,
} from "@/data/horizontOptions";
import {
  validateTiefe,
  validateBodenart,
  validateTonanteil,
  validateAnteil,
  validatePh,
  validateMunsell,
  tiefeOrderInvalid,
  TIEFE_ORDER_SUGGESTION,
} from "@/lib/validation/fieldValidation";
import { Section, WithToolButton, WithUnit, formStyles } from "../shared";
import type { HorizontFormData, HorizontTool } from "./types";

type Props = {
  /** Opens the fullscreen tool (camera, Anteil) for a field. */
  onOpenTool: (tool: HorizontTool) => void;
};

/**
 * User-entered core fields of a Horizont: Horizontname, Tiefe, Bodenart,
 * Bodeneigenschaften and Notizen. Fields with a tool (Bodenfarbe, Skelettanteil)
 * show a button that opens it via `onOpenTool`.
 */
export default function GrunddatenSections({ onOpenTool }: Props) {
  const { control } = useFormContext<HorizontFormData>();
  const [tiefeOben, tiefeUnten] = useWatch({
    control,
    name: ["tiefe_oben", "tiefe_unten"],
  });
  const tiefeInvalid = tiefeOrderInvalid(tiefeOben, tiefeUnten);

  return (
    <>
      <Section title="Horizontname (58)">
        <Controller
          control={control}
          name="horizontname"
          render={({ field: { onChange, value } }) => (
            <TextField
              placeholder="z.B. Ap, Bv, C"
              onChangeText={onChange}
              value={value}
            />
          )}
        />
      </Section>

      <Section title="Tiefe (cm) (26)">
        <View style={styles.formRow}>
          {(
            [
              ["tiefe_oben", "Von", "z.B. 0", "Tiefe oben (cm)"],
              ["tiefe_unten", "Bis", "z.B. 30", "Tiefe unten (cm)"],
            ] as const
          ).map(([name, label, placeholder, fieldLabel]) => (
            <View key={name} style={styles.halfField}>
              <Text style={styles.fieldLabel}>{label}</Text>
              <Controller
                control={control}
                name={name}
                render={({ field: { onChange, value } }) => (
                  <ValidatedField
                    keyboardType="number-pad"
                    placeholder={placeholder}
                    onChangeText={onChange}
                    value={value}
                    validate={validateTiefe}
                    externalInvalid={tiefeInvalid}
                    externalSuggestion={TIEFE_ORDER_SUGGESTION}
                    fieldLabel={fieldLabel}
                  />
                )}
              />
            </View>
          ))}
        </View>
      </Section>

      <Section title="Bodenart / Textur (44)">
        <Controller
          control={control}
          name="bodenart"
          render={({ field: { onChange, value } }) => (
            <ValidatedField
              placeholder="z.B. Su2"
              onChangeText={onChange}
              value={value}
              validate={validateBodenart}
              fieldLabel="Bodenart / Textur"
            />
          )}
        />
      </Section>

      <Section title="Bodeneigenschaften">
        <Text style={styles.fieldLabel}>Tonanteil</Text>
        <WithUnit unit="%">
          <Controller
            control={control}
            name="tonanteil"
            render={({ field: { onChange, value } }) => (
              <ValidatedField
                placeholder="z.B. 17"
                keyboardType="decimal-pad"
                onChangeText={onChange}
                value={value}
                validate={validateTonanteil}
                fieldLabel="Tonanteil"
              />
            )}
          />
        </WithUnit>

        <Text style={styles.fieldLabel}>Skelettanteil (45)</Text>
        <WithToolButton onPress={() => onOpenTool("anteil")}>
          <WithUnit unit="%">
            <Controller
              control={control}
              name="anteil"
              render={({ field: { onChange, value } }) => (
                <ValidatedField
                  placeholder="z.B. 35"
                  keyboardType="number-pad"
                  onChangeText={onChange}
                  value={value}
                  validate={validateAnteil}
                  fieldLabel="Skelettanteil"
                />
              )}
            />
          </WithUnit>
        </WithToolButton>

        <Text style={styles.fieldLabel}>pH (CaCl₂)</Text>
        <Controller
          control={control}
          name="ph_cacl2"
          render={({ field: { onChange, value } }) => (
            <ValidatedField
              keyboardType="decimal-pad"
              placeholder="z.B. 5.5"
              onChangeText={onChange}
              value={value}
              validate={validatePh}
              fieldLabel="pH (CaCl₂)"
            />
          )}
        />

        <Text style={styles.fieldLabel}>Bodenfarbe (28)</Text>
        <WithToolButton onPress={() => onOpenTool("farbe")}>
          <Controller
            control={control}
            name="farbe_munsell"
            render={({ field: { onChange, value } }) => (
              <ValidatedField
                placeholder="z.B. 10YR 4/3"
                onChangeText={onChange}
                value={value}
                validate={validateMunsell}
                fieldLabel="Bodenfarbe (Munsell)"
              />
            )}
          />
        </WithToolButton>

        <CodeDropdown
          label="Carbonatgehalt (48)"
          name="carbonat"
          options={CARBONAT_OPTIONS}
        />
        <CodeDropdown
          label="Packungsdichte (42)"
          name="packungsdichte"
          options={PACKUNGSDICHTE_OPTIONS}
        />
        <CodeDropdown
          label="Feinwurzeln (41a)"
          name="feinwurzeln"
          options={FEINWURZELN_OPTIONS}
        />

        <Text style={styles.fieldLabel}>Gefüge (35)</Text>
        <Controller
          control={control}
          name="gefuege"
          render={({ field: { onChange, value } }) => (
            <TextField
              placeholder="z.B. ein, sub"
              onChangeText={onChange}
              value={value}
            />
          )}
        />
      </Section>

      <Section title="Notizen (57)">
        <Controller
          control={control}
          name="notizen"
          render={({ field: { onChange, value } }) => (
            <TextField
              style={formStyles.multiline}
              placeholder="Freitext..."
              multiline
              numberOfLines={4}
              onChangeText={onChange}
              value={value}
            />
          )}
        />
      </Section>
    </>
  );
}

/** Labeled code dropdown. */
function CodeDropdown({
  label,
  name,
  options,
}: {
  label: string;
  name: "carbonat" | "packungsdichte" | "feinwurzeln";
  options: LabeledOption[];
}) {
  const { control } = useFormContext<HorizontFormData>();
  return (
    <>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Controller
        control={control}
        name={name}
        render={({ field: { onChange, value } }) => (
          <LabeledDropdownField
            value={value}
            options={options}
            placeholder="Auswählen…"
            onChange={onChange}
          />
        )}
      />
    </>
  );
}
