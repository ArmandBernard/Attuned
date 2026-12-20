import { FunctionComponent, SVGProps } from "react";
import HeartIconFilled from "@components/icons/HeartIconFilled.tsx";
import HeartIconDisliked from "@components/icons/HeartIconDisliked.tsx";
import { HeartIcon } from "@components/icons/HeartIcon.tsx";

type ReadonlyLoveProps = SVGProps<SVGSVGElement> & {
  /** True is loved, false is disliked, and anything else is neither */
  value: boolean | null | undefined;
};

export const ReadonlyLove: FunctionComponent<ReadonlyLoveProps> = (props) => {
  const { value, ...rest } = props;
  const style = { fill: "currentColor", ...rest.style };

  switch (value) {
    case true:
      return <HeartIconFilled {...rest} style={style} />;
    case false:
      return <HeartIconDisliked {...rest} style={style} />;
    default:
      return <HeartIcon {...rest} style={style} />;
  }
};
