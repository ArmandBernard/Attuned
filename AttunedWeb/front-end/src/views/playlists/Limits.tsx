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

  return (
    <>
      <label>
        <CheckboxField
          checked={playlist.Limit?.IsLimited}
          onChange={(e) => handleModifyLimit({ IsLimited: e.target.checked })}
        />{" "}
        Limit to{" "}
        <TextField
          className="w-16"
          value={playlist.Limit?.Amount}
          onChange={(e) =>
            handleModifyLimit({ Amount: e.target.value as unknown as number })
          }
        />{" "}
        <SelectField
          className="inline"
          value={playlist.Limit?.Units}
          options={Object.values(LimitUnitsDto)}
          onChange={(e) => handleModifyLimit({ Units: e.target.value })}
        />{" "}
        selected by{" "}
        <SelectField
          className="inline"
          value={playlist.Limit?.SortField}
          options={Object.values(SortFieldDto)}
          onChange={(e) => handleModifyLimit({ SortField: e.target.value })}
        />{" "}
        <SelectField
          className="inline"
          value={playlist.Limit?.SortDirection}
          options={Object.values(SortDirection)}
          onChange={(e) => handleModifyLimit({ SortDirection: e.target.value })}
        />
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
