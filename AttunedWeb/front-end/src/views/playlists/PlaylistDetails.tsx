import {
  Dispatch,
  FunctionComponent,
  SetStateAction,
  useContext,
  useState,
} from "react";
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
import Button from "@components/Button.tsx";
import { useQueryClient } from "@tanstack/react-query";
import { useRouteMutation } from "@utils/useRouteMutation.ts";
import { ErrorAlert } from "@components/ErrorAlert.tsx";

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
  const [patchDto, setPatchDto] = useState<PlaylistPatchDto>({});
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
    setPatchDto({});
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
        <PlaylistDetailsContents
          playlist={playlist}
          patchDto={patchDto}
          setPatchDto={setPatchDto}
        />
      </EditingContext.Provider>
    </Dialog>
  );
};

function PlaylistDetailsContents({
  playlist,
  patchDto,
  setPatchDto,
}: {
  playlist: PlaylistDetailsDto;
  patchDto: PlaylistPatchDto;
  setPatchDto: Dispatch<SetStateAction<PlaylistPatchDto>>;
}) {
  const [editing, setEditing] = useContext(EditingContext);

  const modified = { ...playlist, ...patchDto };

  const queryClient = useQueryClient();

  const {
    mutateAsync: patchPlaylist,
    isPending: patchPlaylistIsPending,
    error: patchPlaylistError,
    reset: resetPatch,
  } = useRouteMutation<PlaylistDetailsDto, { id: number }, PlaylistPatchDto>({
    url: "playlist/{id}",
    method: "PATCH",
  });

  async function handleSave() {
    await patchPlaylist({
      body: patchDto,
      parameters: {
        id: playlist.Id,
      },
    });
    setPatchDto({});
    setEditing(false);
    await queryClient.invalidateQueries({ queryKey: ["playlist/{id}"] });
    await queryClient.invalidateQueries({ queryKey: ["playlist"] });
  }

  function handleCancel() {
    setEditing(false);
    setPatchDto({});
    resetPatch();
  }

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
      <ErrorAlert error={patchPlaylistError} />
      {editing && (
        <div className="self-end flex gap-2">
          <Button
            variant="secondary"
            disabled={patchPlaylistIsPending}
            onClick={handleCancel}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={patchPlaylistIsPending}
            onClick={handleSave}
          >
            Save
          </Button>
        </div>
      )}
    </div>
  );
}
