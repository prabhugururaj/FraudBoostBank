import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { CartesianChartProps } from "recharts/types/util/types";

// function getRandomColor() {
//   return `#${Math.floor(Math.random() * 16777215)
//     .toString(16)
//     .padStart(6, "0")}`;
// }

interface DataKey {
  name: string;
  key: string;
}

function BarChartComp({
  dataKeys,
  loading = false,
  ...props
}: CartesianChartProps & {
  dataKeys?: DataKey[];
  loading?: boolean;
}) {
  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <ResponsiveContainer
      width="100%"
      height="100%"
      minWidth={500}
      minHeight={300}
    >
      <BarChart
        {...props}
        margin={{
          top: 5,
          right: 30,
          left: 20,
          bottom: 5,
        }}
      >
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" />
        <YAxis />
        <Tooltip />
        <Legend />
        {dataKeys?.map((data) => {
          console.log("🚀 ~ data:", data);
          return (
            <Bar
              key={data?.key}
              dataKey={data?.key}
              fill={data.key === "fraud_count" ? "#1f3a84" : "#c3c9dc"}
              name={data?.name}
            />
          );
        })}
        console.log("🚀 ~ dataKeys:", dataKeys)
      </BarChart>
    </ResponsiveContainer>
  );
}

export { BarChartComp };
