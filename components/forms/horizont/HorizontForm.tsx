import { useState } from "react";
import { View } from "react-native";
import { useForm, FormProvider } from "react-hook-form";
import type { HorizontData } from "@/lib/db/horizontQueries";
import { useFormAutosave } from "@/hooks/useFormAutosave";
import Ka6Notice from "../Ka6Notice";
import GrunddatenSections from "./GrunddatenSections";
import ErweiterteSection from "./ErweiterteSection";
import HorizontToolModals from "./HorizontToolModals";
import {
  toHorizontFormDefaults,
  toHorizontData,
  type HorizontFormData,
  type HorizontTool,
} from "./types";

export type { HorizontFormData } from "./types";

type Props = {
  initialData?: Partial<HorizontData> | null;
  /** Called with the DB payload on every change. */
  onSave: (data: HorizontData) => void;
};

/**
 * Horizont detail form.
 * Renders all horizon fields grouped into sections; fields with associated
 * determination tools open them in a fullscreen modal. All field changes
 * autosave via onSave (no explicit save button).
 *
 * Scrolling (incl. keyboard avoidance) is handled by the surrounding screen.
 */
export default function HorizontForm({ initialData, onSave }: Props) {
  const methods = useForm<HorizontFormData>({
    defaultValues: toHorizontFormDefaults(initialData),
  });
  const [activeTool, setActiveTool] = useState<HorizontTool | null>(null);

  useFormAutosave(methods, (values) => onSave(toHorizontData(values)));

  return (
    <FormProvider {...methods}>
      <View style={{ gap: 8 }}>
        <Ka6Notice />
        <GrunddatenSections onOpenTool={setActiveTool} />
        <ErweiterteSection />
      </View>
      <HorizontToolModals
        active={activeTool}
        onClose={() => setActiveTool(null)}
      />
    </FormProvider>
  );
}
