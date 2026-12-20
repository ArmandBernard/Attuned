import { FunctionComponent, SetStateAction, useState } from "react";
import { ConjunctionDto, PlaylistDetailsDto, PlaylistPatchDto } from "@dtos";
import { Dialog } from "@components/Dialog.tsx";
import { Limits } from "./Limits.tsx";
import { Conjunctions } from "./Conjunctions.tsx";
import CloseIcon from "@components/icons/CloseIcon.tsx";
import IconButton from "@components/IconButton.tsx";
import EditIcon from "@components/icons/EditIcon.tsx";
import { resolveStateAction } from "@utils/resolveStateAction.ts";
import { EditingContext } from "@utils/EditingContext.ts";
import { RulesHeader } from "@views/playlists/RulesHeader.tsx";
import {
  getRulesGroup,
  isTopLevelShape,
  newSmartRules,
  updateRulesGroup,
} from "@views/playlists/isTopLevelShape.ts";
import { CantEditDialog } from "@components/CantEditDialog.tsx";
import { useIsReadonlyMode } from "@utils/useIsReadonlyMode.ts";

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
  const readonly = useIsReadonlyMode();
  const [cantEditOpen, setCantEditOpen] = useState(false);

  function handleEditClick() {
    if (readonly) {
      setCantEditOpen(true);
    } else {
      setEditing(true);
    }
  }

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
              onClick={handleEditClick}
            >
              <EditIcon />
            </IconButton>
          )}
          <CantEditDialog
            show={cantEditOpen}
            noun="playlists"
            onClose={() => setCantEditOpen(false)}
          />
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

  function updateRules(action: SetStateAction<ConjunctionDto>) {
    setPatchDto((previous) => {
      const current = previous.Rules ?? playlist.RuleConjunction;

      return current
        ? { ...previous, Rules: resolveStateAction(action, current) }
        : previous;
    });
  }

  function handleToggleRules(hasRules: boolean) {
    setPatchDto((previous) => {
      const next = { ...previous };
      delete next.Rules;

      return hasRules
        ? { ...next, Rules: newSmartRules() }
        : { ...next, Rules: null };
    });
  }

  return (
    <div className="flex flex-col gap-2 px-4 pb-4">
      <RulesHeader
        rules={rules}
        onToggle={handleToggleRules}
        onChange={updateRules}
      />
      {rules && (
        <div className="border border-divider p-2">
          {isTopLevelShape(rules) ? (
            <Conjunctions
              conjunction={getRulesGroup(rules)}
              onChange={(action) =>
                updateRules((previous) => updateRulesGroup(previous, action))
              }
              isRoot={true}
            />
          ) : (
            <Conjunctions
              conjunction={rules}
              onChange={updateRules}
              isRoot={true}
            />
          )}
        </div>
      )}
      <Limits playlist={modified} onChange={setPatchDto} />
    </div>
  );
}
