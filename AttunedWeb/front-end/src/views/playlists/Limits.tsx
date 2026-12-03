import { Dispatch, FunctionComponent, SetStateAction } from "react";
import {
  LimitDto,
  LimitUnitsDto,
  PlaylistPatchDto,
  SortDirection,
  SortFieldDto,
} from "@dtos";
import { CheckboxField } from "@components/fields/CheckboxField.tsx";
import { TextField } from "@components/fields/TextField.tsx";
import { SelectField } from "@components/fields/SelectField.tsx";
import {
  limitUnitsDictionary,
  sortFieldDictionary,
} from "@utils/displayDictionaries.ts";
import { fromEnumEntries } from "@utils/fromEnumEntries.ts";

const defaultLimit = {
  IsLimited: true,
  OnlyChecked: true,
  SortField: SortFieldDto.Rating,
  Units: LimitUnitsDto.Items,
  Amount: 25,
  SortDirection: SortDirection.Descending,
};

export const Limits: FunctionComponent<{
  playlist: PlaylistPatchDto;
  onChange: Dispatch<SetStateAction<PlaylistPatchDto>>;
}> = ({ playlist, onChange }) => {
  function handleModifyLimit(newLimitPatch: Partial<LimitDto>) {
    onChange((prev) => ({
      ...prev,
      Limit: {
        ...defaultLimit,
        ...prev.Limit,
        ...newLimitPatch,
      },
    }));
  }

  const canHaveSortDirection = playlist.Limit?.SortField !== "Random";

  return (
    <>
      <label>
        <CheckboxField
          checked={playlist.Limit?.IsLimited}
          onChange={(e) => handleModifyLimit({ IsLimited: e.target.checked })}
        />{" "}
        Limit to{" "}
        <TextField
          className="w-16 inline"
          value={playlist.Limit?.Amount}
          onChange={(e) =>
            handleModifyLimit({ Amount: e.target.value as unknown as number })
          }
        />{" "}
        <SelectField
          className="inline"
          value={playlist.Limit?.Units}
          options={limitUnitsDictionary}
          onChange={(e) => handleModifyLimit({ Units: e.target.value })}
        />{" "}
        selected by{" "}
        <SelectField
          className="inline"
          value={playlist.Limit?.SortField}
          options={sortFieldDictionary}
          onChange={(e) => handleModifyLimit({ SortField: e.target.value })}
        />{" "}
        {canHaveSortDirection && (
          <SelectField
            className="inline"
            value={playlist.Limit?.SortDirection}
            options={sortDirectionDictionary}
            onChange={(e) =>
              handleModifyLimit({ SortDirection: e.target.value })
            }
          />
        )}
      </label>
      <label>
        <CheckboxField
          checked={playlist.Limit?.OnlyChecked}
          onChange={(e) => handleModifyLimit({ OnlyChecked: e.target.checked })}
        />{" "}
        Match only ticked items
      </label>
      <label>
        <CheckboxField
          checked={playlist.LiveUpdating}
          onChange={(e) =>
            onChange((prev) => ({
              ...prev,
              LiveUpdating: e.target.checked,
            }))
          }
        />{" "}
        Live updating
      </label>
    </>
  );
};

const sortDirectionDictionary = fromEnumEntries(
  Object.values(SortDirection).map((v) => [v, v.toLocaleLowerCase()]),
);
