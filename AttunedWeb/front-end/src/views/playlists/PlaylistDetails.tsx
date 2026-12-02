import { FunctionComponent, useState } from "react";
import {
  ConjunctionTypeDto,
  PlaylistDetailsDto,
  PlaylistPatchDto,
} from "@dtos";
import { Dialog } from "@components/Dialog.tsx";
import { Limits } from "./Limits.tsx";
import { Conjunctions } from "./Conjunctions.tsx";
import CloseIcon from "@components/icons/CloseIcon.tsx";
import IconButton from "@components/IconButton.tsx";
import EditIcon from "@components/icons/EditIcon.tsx";
import { resolveStateAction } from "@utils/resolveStateAction.ts";
import { EditingContext } from "@utils/EditingContext.ts";
import { CheckboxField } from "@components/fields/CheckboxField.tsx";
import { defaultRule } from "@views/playlists/defaultRule.ts";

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

  function handleClose() {
    setEditing(false);
    onClose();
  }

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
          <IconButton aria-label="Close" title="Close" onClick={handleClose}>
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

function PlaylistDetailsContents({
  playlist,
}: {
  playlist: PlaylistDetailsDto;
}) {
  const [patchDto, setPatchDto] = useState<PlaylistPatchDto>({});

  const modified = { ...playlist, ...patchDto };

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
          <Conjunctions
            conjunction={rules}
            onChange={(action) =>
              setPatchDto((previous) => {
                const current = previous.Rules ?? playlist.RuleConjunction;

                return current
                  ? { ...previous, Rules: resolveStateAction(action, current) }
                  : previous;
              })
            }
            isRoot={true}
          />
        </div>
      )}
      <Limits playlist={modified} onChange={setPatchDto} />
    </div>
  );
}
