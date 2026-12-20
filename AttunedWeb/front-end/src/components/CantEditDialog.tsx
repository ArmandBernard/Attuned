import { Dialog } from "@components/Dialog.tsx";
import IconButton from "@components/IconButton.tsx";
import CloseIcon from "@components/icons/CloseIcon.tsx";

export function CantEditDialog({
  noun,
  show,
  onClose,
}: {
  noun: string;
  show: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog
      closeOnBackgroundClick={true}
      className="max-sm:w-full sm:max-w-[700px] sm:w-4/5 bg-background text-base text-text-color m-auto p-4"
      show={show}
      onClose={onClose}
    >
      <h1 className="text-xl mb-2">Cannot edit in read-only mode</h1>
      <IconButton
        aria-label="Close"
        title="Close"
        className="absolute top-2 right-2"
        onClick={onClose}
      >
        <CloseIcon />
      </IconButton>
      You cannot edit {noun} when in read-only mode. Go to settings to turn it
      off.
    </Dialog>
  );
}
