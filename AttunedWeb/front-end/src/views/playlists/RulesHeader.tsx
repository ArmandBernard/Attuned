import { Dispatch, SetStateAction } from "react";
import { ConjunctionDto } from "@dtos";
import { CheckboxField } from "@components/fields/CheckboxField.tsx";
import { SelectField } from "@components/fields/SelectField.tsx";
import {
  conjunctionTypeDictionary,
  mediaFilterDictionary,
} from "@utils/displayDictionaries.ts";
import {
  CUSTOM_MEDIA_FILTER,
  getMediaFilter,
  getRulesGroup,
  isTopLevelShape,
  MediaFilter,
  setMediaFilter,
  updateRulesGroup,
} from "@views/playlists/isTopLevelShape.ts";

const customMediaFilterDictionary: Record<MediaFilter | "custom", string> = {
  ...mediaFilterDictionary,
  [CUSTOM_MEDIA_FILTER]: "custom",
};

/**
 * The line above a playlist's rules, as in iTunes: "Match [music] for [all] of the following rules:". The checkbox
 * says whether the playlist has rules at all, and the dropdowns are about the media kinds and the rules' conjunction.
 */
export function RulesHeader({
  rules,
  onToggle,
  onChange,
}: {
  /** The rules the playlist has, if it has any */
  rules: ConjunctionDto | null | undefined;
  onToggle: (hasRules: boolean) => void;
  onChange: Dispatch<SetStateAction<ConjunctionDto>>;
}) {
  const shape = rules && isTopLevelShape(rules) ? rules : undefined;
  const mediaFilter = shape ? getMediaFilter(shape) : undefined;

  function handleChangeMediaFilter(value: MediaFilter | "custom") {
    if (value === "custom") {
      return;
    }

    onChange((previous) => setMediaFilter(previous, value));
  }

  return (
    <div className="flex flex-wrap items-baseline gap-x-2">
      <label>
        <CheckboxField
          checked={!!rules}
          onChange={(e) => onToggle(e.target.checked)}
        />{" "}
        Match
      </label>
      {shape && mediaFilter ? (
        <>
          {mediaFilter === CUSTOM_MEDIA_FILTER ? (
            // a set of media kinds that iTunes doesn't offer, which is kept until another is picked
            <SelectField
              className="inline"
              value={mediaFilter}
              options={customMediaFilterDictionary}
              onChange={(e) => handleChangeMediaFilter(e.target.value)}
            />
          ) : (
            <SelectField
              className="inline"
              value={mediaFilter}
              options={mediaFilterDictionary}
              onChange={(e) => handleChangeMediaFilter(e.target.value)}
            />
          )}
          for
          <SelectField
            className="inline"
            // the root is always an AND, it's the group of rules that is all or any
            value={getRulesGroup(shape).Type}
            options={conjunctionTypeDictionary}
            onChange={(e) => {
              // read now. The select goes back to its old value once the event is handled, which is before the update
              const type = e.target.value;

              onChange((previous) =>
                updateRulesGroup(previous, (group) => ({
                  ...group,
                  Type: type,
                })),
              );
            }}
          />
          of the following rules:
        </>
      ) : (
        rules && "the following rules:"
      )}
    </div>
  );
}
