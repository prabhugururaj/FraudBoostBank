import { cn } from "@/lib/utils";
import React from "react";

const Divider = ({ className = "" }: { className?: string }) => (
  <div className={cn(`w-full h-px bg-gray-200 my-2`, className)} />
);

interface WithDividerProps {
  children?: React.ReactNode;
  divider?: React.ReactNode;
  className?: string;
  dividerClassName?: string;
}

const WidthDivider: React.FC<WithDividerProps> = ({
  children,
  divider,
  className = "",
  dividerClassName = "",
}) => {
  const actualDivider =
    divider !== undefined ? divider : <Divider className={dividerClassName} />;

  // If no children or empty children, return only the divider
  if (!children || (Array.isArray(children) && children.length === 0)) {
    return <div className={className}>{actualDivider}</div>;
  }

  // If only 1 child, no need for divider in between, just render child
  const childArr = React.Children.toArray(children);
  if (childArr.length === 1) {
    return <div className={className}>{childArr[0]}</div>;
  }

  // More than 1 child: insert divider in between
  return (
    <div className={className}>
      {childArr.map((child, idx) => (
        <React.Fragment key={idx}>
          {child}
          {idx !== childArr.length - 1 && actualDivider}
        </React.Fragment>
      ))}
    </div>
  );
};

export { WidthDivider };
