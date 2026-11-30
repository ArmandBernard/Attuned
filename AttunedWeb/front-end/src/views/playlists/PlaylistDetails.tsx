import { FunctionComponent, useState } from "react";
import { PlaylistDetailsDto } from "@dtos";
import { Dialog } from "@components/Dialog.tsx";
import { Limits } from "./Limits.tsx";
import { Conjunctions } from "./Conjunctions.tsx";
import CloseIcon from "@components/icons/CloseIcon.tsx";
import IconButton from "@components/IconButton.tsx";
import EditIcon from "@components/icons/EditIcon.tsx";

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
      <div className="flex flex-col gap-2 px-4 pb-4">
        <label>
          <input
            disabled
            type="checkbox"
            checked={playlist.RuleConjunction !== undefined}
          />{" "}
          Match music for the following rules:
        </label>
        {playlist.RuleConjunction && (
          <div className="border p-2">
            <Conjunctions conjunction={playlist.RuleConjunction} />
          </div>
        )}
        <Limits playlist={playlist} />
      </div>
    </Dialog>
  );
};
