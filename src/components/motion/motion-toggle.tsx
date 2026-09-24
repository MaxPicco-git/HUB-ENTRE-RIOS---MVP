"use client";

import { useEffect, useState } from "react";
import { getMotionPreference, setMotionPreference, type MotionPreference } from "@/lib/motion-preference";

const OPTIONS: { value: MotionPreference; label: string }[] = [
  { value: "full", label: "Completo" },
  { value: "reduce", label: "Reducido" },
];

/** Control de accesibilidad: la persona decide cuánto movimiento quiere ver. */
export function MotionToggle() {
  const [value, setValue] = useState<MotionPreference>("full");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lee una preferencia del navegador
    setValue(getMotionPreference());
  }, []);

  return (
    <fieldset className="motion-toggle">
      <legend className="index-label">Animaciones</legend>
      <div className="motion-toggle__options">
        {OPTIONS.map((o) => (
          <label key={o.value} className="motion-toggle__option" data-checked={value === o.value}>
            <input
              type="radio"
              name="motion"
              value={o.value}
              checked={value === o.value}
              onChange={() => {
                setValue(o.value);
                setMotionPreference(o.value);
                // Las secciones con scroll cambian de altura: se recarga para recalcular todo.
                window.location.reload();
              }}
              className="sr-only"
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
