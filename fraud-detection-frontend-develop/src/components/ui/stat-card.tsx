import { cn } from "@/lib/utils";
import { ArrowDownIcon, ArrowUpIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  icon: React.ElementType;
  value: string | number;
  change: {
    value: number;
    decrease: boolean;
  };
}

const formatNumber = (value: number | string) => {
  const num = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(num)) return "0";

  if (Number.isInteger(num)) {
    return num.toString();
  }

  return num.toFixed(2).replace(/\.?0+$/, "");
};

const StatCard = (props: StatCardProps) => {
  const { title, icon: Icon, value, change } = props;
  return (
    <div
      data-slot="stat-card"
      className="p-4 flex flex-col gap-2 bg-white rounded-lg border shadow-sm"
    >
      <div className="flex items-center gap-4 justify-between text-sm font-medium">
        {title}
        <Icon className="size-5" />
      </div>
      <div className="text-start text-2xl font-bold">{formatNumber(value)}</div>
      <div
        className={cn(
          "flex gap-1 items-center text-xs",
          change.decrease ? "text-red-500" : "text-green-500"
        )}
      >
        {change.decrease ? (
          <ArrowDownIcon className="size-4" />
        ) : (
          <ArrowUpIcon className="size-4" />
        )}{" "}
        {`${change.decrease ? "" : "+"}${formatNumber(change.value)}%`}
        <span className="text-[#5f6c86]">from last month</span>
      </div>
    </div>
  );
};

export { StatCard };
