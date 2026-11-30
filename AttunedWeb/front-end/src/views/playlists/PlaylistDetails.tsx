import { FunctionComponent, useState } from "react";
import {
  BooleanRuleDto,
  ConjunctionTypeDto,
  DateRuleDto,
  DictionaryRuleDto,
  IntRuleDto,
  OperatorDto,
  PlaylistDetailsDto,
  PlaylistPatchDto,
  PlaylistRuleDto,
  RatingRuleDto,
  SignDto,
  StringFieldsDto,
  StringRuleDto,
  TimeSpanRuleDto,
} from "@dtos";
import { Dialog } from "@components/Dialog.tsx";
import { Limits } from "./Limits.tsx";
import { Conjunctions } from "./Conjunctions.tsx";
import CloseIcon from "@components/icons/CloseIcon.tsx";
import IconButton from "@components/IconButton.tsx";
import EditIcon from "@components/icons/EditIcon.tsx";
import { EditingContext } from "@utils/EditingContext.ts";
import { CheckboxField } from "@components/fields/CheckboxField.tsx";

interface PlaylistDetailsProps {
  playlist: PlaylistDetailsDto;
  show: boolean;
  onClose: () => void;
}

export const PlaylistDetails: FunctionComponent<PlaylistDetailsProps> = ({
  playlist,
  show,
  onClose,
}) => {
  const [editing, setEditing] = useState(false);

  return (
    <Dialog
      className="max-sm:w-full sm:max-w-[1000px] sm:w-4/5 bg-background text-text-color m-auto"
      show={show}
      onClose={onClose}
    >
      <div className="flex justify-between py-3 px-4 text-xl">
        <h1>{playlist.Name}</h1>
        <div className="flex gap-2">
          {!editing && (
            <IconButton
              aria-label="Edit"
              title="Edit"
              onClick={() => setEditing(true)}
            >
              <EditIcon />
            </IconButton>
          )}
          <IconButton aria-label="Close" title="Close" onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </div>
      </div>
      <EditingContext.Provider value={[editing, setEditing]}>
        <PlaylistDetailsContents playlist={playlist} />
      </EditingContext.Provider>
    </Dialog>
  );
};

type RuleDto =
  | BooleanRuleDto
  | DateRuleDto
  | DictionaryRuleDto
  | IntRuleDto
  | RatingRuleDto
  | PlaylistRuleDto
  | StringRuleDto
  | TimeSpanRuleDto;

const defaultRule: RuleDto = {
  RuleType: "String",
  Field: StringFieldsDto.Artist,
  Operator: OperatorDto.Contains,
  Sign: SignDto.Positive,
  ValueA: "",
};

function PlaylistDetailsContents({
  playlist,
}: {
  playlist: PlaylistDetailsDto;
}) {
  const [patchDto, setPatchDto] = useState<PlaylistPatchDto>({});

  // In the patch, a missing property means "leave it" and null means "clear it"
  const rules =
    patchDto.Rules !== undefined ? patchDto.Rules : playlist.RuleConjunction;

  return (
    <div className="flex flex-col gap-2 px-4 pb-4">
      <label>
        <CheckboxField
          checked={!!rules}
          onChange={(e) => {
            setPatchDto((previous) => {
              const next = { ...previous };
              delete next.Rules;

              if (e.target.checked) {
                return {
                  ...next,
                  Rules: {
                    Type: ConjunctionTypeDto.And,
                    SubConjunctions: [],
                    Rules: [defaultRule],
                  },
                };
              }

              return { ...next, Rules: null };
            });
          }}
        />{" "}
        Match music for the following rules:
      </label>
      {rules && (
        <div className="border p-2">
          <Conjunctions conjunction={rules} />
        </div>
      )}
      <Limits playlist={playlist} />
    </div>
  );
}
