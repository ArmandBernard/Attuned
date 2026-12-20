import { CellComponent } from "./CellComponent.ts";
import { ReadonlyLove } from "@components/ReadonlyLove.tsx";

export const LoveCell: CellComponent<boolean | undefined> = (props) => {
  const { className, value, ...rest } = props;

  const classNames = ["px-2 text-center", className].filter(Boolean).join(" ");

  return (
    <td aria-label={`${value} stars`} className={classNames} {...rest}>
      <ReadonlyLove value={value} className="w-4 h-4 inline-block" />
    </td>
  );
};
