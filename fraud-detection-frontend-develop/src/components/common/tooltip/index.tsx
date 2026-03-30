import {
  Tooltip as T,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const Tooltip = ({
  content,
  children,
}: {
  content: string;
  children: React.ReactNode;
}) => {
  return (
    <T>
      <TooltipTrigger>{children}</TooltipTrigger>
      <TooltipContent>
        <p>{content}</p>
      </TooltipContent>
    </T>
  );
};

export default Tooltip;
