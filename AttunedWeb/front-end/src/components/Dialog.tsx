import {
  ReactNode,
  useEffect,
  useRef,
  HTMLAttributes,
  forwardRef,
  useImperativeHandle,
} from "react";

// HTMLElement is used here to prevent users from using "open" by accident
type DialogProps = HTMLAttributes<HTMLElement> & {
  /**
   * Show the dialog as a modal
   */
  show: boolean;
  /**
   * Any children to house inside the dialog
   */
  children?: ReactNode;
  /**
   * Function to call when the dialog requests to be closed
   */
  onClose: () => void;
  /**
   * Classes to pass to the dialog itself
   */
  className: string;
  /**
   * If true, the dialog closes when the background is clicked
   */
  closeOnBackgroundClick?: boolean;
};

/**
 * An accessible modal component based on the HTML dialog element.
 * @param props All the standard HTMLElement props plus `show` to show the dialog
 */
export const Dialog = forwardRef<HTMLDialogElement, DialogProps>(
  (props, ref) => {
    const { show, children, onClose, closeOnBackgroundClick, ...rest } = props;

    const innerRef = useRef<HTMLDialogElement>(null);

    useImperativeHandle(ref, () => innerRef.current as HTMLDialogElement);

    useEffect(() => {
      if (show && !innerRef.current?.open) {
        innerRef.current?.showModal();
      } else if (!show && innerRef.current?.open) {
        innerRef.current?.close();
      }
    }, [show]);

    return (
      <dialog
        {...rest}
        className={"overscroll-contain " + props.className}
        ref={innerRef}
        // React bubbles close through the component tree, so a dialog inside this one would close this one too
        onClose={(e) => {
          if (e.target === innerRef.current) {
            onClose();
          }
        }}
        onClick={(e) => {
          if (closeOnBackgroundClick && e.target === innerRef.current) {
            onClose();
          }
        }}
      >
        {children}
      </dialog>
    );
  },
);

Dialog.displayName = "Dialog";
