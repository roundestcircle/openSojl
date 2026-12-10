import { useState } from "react";
import { View, Text, type KeyboardTypeOptions } from "react-native";
import { Controller, useFormContext } from "react-hook-form";
import * as Location from "expo-location";
import { styles } from "@/styles/styles";
import { latLonToUTM } from "@/lib/geo/utmConversion";
import Button from "@/components/ui/Button";
import TextField from "@/components/ui/TextField";
import { MessageDialog } from "@/components/ui/Dialog";
import {
  LOCATION_FAILURE,
  type LocationFailure,
} from "@/hooks/useLiveLocation";
import type { AufnahmeFormData, CoordMode } from "./types";

type CoordField = {
  name: "easting" | "northing" | "zone" | "lat" | "lon";
  label: string;
  placeholder: string;
  keyboardType?: KeyboardTypeOptions;
  narrow?: boolean;
};

const UTM_FIELDS: CoordField[] = [
  {
    name: "easting",
    label: "Ostwert (6a)",
    placeholder: "z.B. 692000",
    keyboardType: "number-pad",
  },
  {
    name: "northing",
    label: "Nordwert (6b)",
    placeholder: "z.B. 5334000",
    keyboardType: "number-pad",
  },
  { name: "zone", label: "Zone", placeholder: "32N", narrow: true },
];

/**
 * Signed decimal keyboard: on Android "numeric" is a number pad with decimal
 * separator and minus key (decimal-pad has no minus), so coordinates of the
 * southern/western hemisphere and heights below sea level can be entered.
 */
const SIGNED_DECIMAL: KeyboardTypeOptions = "numeric";

const DEGREE_FIELDS: CoordField[] = [
  {
    name: "lat",
    label: "Breite (°)",
    placeholder: "z.B. 51.5074",
    keyboardType: SIGNED_DECIMAL,
  },
  {
    name: "lon",
    label: "Länge (°)",
    placeholder: "z.B. 9.3456",
    keyboardType: SIGNED_DECIMAL,
  },
];

/**
 * "Standortdaten" block: coordinate entry (UTM or decimal degrees, switchable),
 * GPS fix button and Höhe. The parent owns `mode` because autosave needs it.
 */
export default function StandortSection({
  mode,
  onToggleMode,
}: {
  mode: CoordMode;
  onToggleMode: () => void;
}) {
  const { control, setValue } = useFormContext<AufnahmeFormData>();
  // Drives the spinner on the GPS button while location is being fetched
  const [locating, setLocating] = useState(false);
  // Why the GPS fix failed; non-null shows the shared location message
  const [locationFailure, setLocationFailure] =
    useState<LocationFailure | null>(null);

  /** Requests a GPS fix and fills both coordinate formats. */
  const handleGetLocation = async () => {
    try {
      setLocating(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setLocationFailure("denied");
        return;
      }
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const { latitude, longitude } = loc.coords;
      const utm = latLonToUTM(latitude, longitude);
      setValue("easting", String(utm.easting));
      setValue("northing", String(utm.northing));
      setValue("zone", utm.label);
      setValue("lat", latitude.toFixed(6));
      setValue("lon", longitude.toFixed(6));
    } catch {
      setLocationFailure("error");
    } finally {
      setLocating(false);
    }
  };

  return (
    <>
      <Text style={styles.sectionTitle}>Standortdaten</Text>

      <View style={styles.formRow}>
        {(mode === "utm" ? UTM_FIELDS : DEGREE_FIELDS).map((f) => (
          <View
            key={f.name}
            style={[styles.halfField, f.narrow && { flex: 0.6 }]}
          >
            <Text style={styles.fieldLabel}>{f.label}</Text>
            <Controller
              control={control}
              name={f.name}
              render={({ field: { onChange, value } }) => (
                <TextField
                  keyboardType={f.keyboardType}
                  autoCapitalize={f.name === "zone" ? "characters" : undefined}
                  placeholder={f.placeholder}
                  onChangeText={onChange}
                  value={value}
                />
              )}
            />
          </View>
        ))}
      </View>

      <Button
        title={mode === "utm" ? "Zu Dezimalgrad wechseln" : "Zu UTM wechseln"}
        variant="outline"
        size="sm"
        icon="swap-horizontal"
        style={{ alignSelf: "flex-start" }}
        onPress={onToggleMode}
      />

      <Button
        title="GPS automatisch bestimmen"
        icon="locate"
        onPress={handleGetLocation}
        loading={locating}
      />

      <Text style={styles.fieldLabel}>Höhe (m ü. NN) (8a)</Text>
      <Controller
        control={control}
        name="m_ue_nn"
        render={({ field: { onChange, value } }) => (
          <TextField
            // Höhe can be negative (e.g. below sea level).
            keyboardType={SIGNED_DECIMAL}
            placeholder="z.B. 350"
            onChangeText={onChange}
            value={value}
          />
        )}
      />

      <MessageDialog
        visible={locationFailure !== null}
        title={locationFailure ? LOCATION_FAILURE[locationFailure].title : ""}
        message={
          locationFailure ? LOCATION_FAILURE[locationFailure].message : ""
        }
        onClose={() => setLocationFailure(null)}
      />
    </>
  );
}
