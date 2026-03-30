import {
  BriefcaseIcon,
  DollarSignIcon,
  InfoIcon,
  SigmaIcon,
} from "lucide-react";
import { StatCard } from "../ui/stat-card";
import Table from "../common/table";
import type { Column } from "../common/table/table";
import { Badge } from "../ui/badge";
import { BarChartComp } from "../ui/bar-chart";
import { getVariant } from "../Case-Management";
import useFetch from "@/hook/use-fetch";
import { API_URL, ROUTES } from "@/ultils/constants";
import { useMemo, useState } from "react";
import moment from "moment";
import type { Transaction } from "@/@types/transaction";
import useFetchList from "@/hook/use-fetch-list";
import { useNavigate } from "react-router-dom";

const StatCardWrapper = ({
  title,
  desc,
  children,
}: {
  title: string;
  desc: string;
  children: React.ReactNode;
}) => {
  return (
    <div
      data-slot="stat-card-wrapper"
      className="p-6 flex flex-col gap-4 bg-white rounded-lg border shadow-sm items-start w-full"
    >
      <div className="flex flex-col gap-2 text-start">
        <div className="text-2xl font-semibold leading-none">{title}</div>
        <div className="text-sm text-muted-foreground">{desc}</div>
      </div>
      {children}
    </div>
  );
};

interface DashboardData {
  currentFraudedTransactions: number;
  fraudValuePrecentChange: number;
  currentOpenCases: number;
  percentChangeOpenCases: number;
  potentialFraudValue: string;
  percentChangeFraudedTransactions: number;
  currentAcc: number;
  accPercentChange: number;
  monthlyFraudDatachart: {
    month: string;
    fraud_count: number;
    non_fraud_count: number;
  }[];
}

const columns: Column<Transaction>[] = [
  {
    key: "id",
    title: "Case ID",
  },
  {
    key: "fullName",
    title: "User",
  },
  {
    key: "amount",
    title: "Amount",
  },
  {
    key: "risk",
    title: "Risk",
    render: (row) =>
      row?.fraudLevel ? (
        <Badge variant={getVariant(row.fraudLevel)}>{row.fraudLevel}</Badge>
      ) : (
        "-"
      ),
  },
];

const checkDecrease = (value: number) => {
  return value.toString().startsWith("-");
};

const Home = () => {
  const navigate = useNavigate();
  const { data, loading, error } = useFetch<DashboardData>(
    `${API_URL.DASHBOARD}`
  );
  const [page, setPage] = useState(1);
  const {
    data: transactions,
    loading: loadingTransactions,
    error: errorTransactions,
    total,
  } = useFetchList<DashboardData>(
    `${API_URL.TRANSACTIONS}?pageNumber=${page}&pageSize=10`
  );

  const dataChart = useMemo(
    () =>
      data?.monthlyFraudDatachart.map(({ month, ...elm }) => ({
        ...elm,
        name: moment(month).format("DD/MM/YYYY"),
      })),
    [data?.monthlyFraudDatachart]
  );

  if (error || errorTransactions) {
    return (
      <div className="flex justify-center items-center h-full">
        <div className="text-red-500">Error: {error || errorTransactions}</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full p-4 gap-4">
      <div className="text-3xl text-left font-bold">Dashboard</div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Flagged Transactions"
          value={data?.currentFraudedTransactions ?? 0}
          icon={InfoIcon}
          change={{
            decrease: checkDecrease(data?.fraudValuePrecentChange ?? 0),
            value: data?.fraudValuePrecentChange ?? 0,
          }}
        />
        <StatCard
          title="Open Cases"
          value={data?.currentOpenCases ?? 0}
          icon={BriefcaseIcon}
          change={{
            decrease: checkDecrease(data?.percentChangeOpenCases ?? 0),
            value: data?.percentChangeOpenCases ?? 0,
          }}
        />
        <StatCard
          title="Potential Fraud Value"
          value={data?.potentialFraudValue ?? 0}
          icon={DollarSignIcon}
          change={{
            decrease: checkDecrease(
              data?.percentChangeFraudedTransactions ?? 0
            ),
            value: data?.percentChangeFraudedTransactions ?? 0,
          }}
        />
        <StatCard
          title="Model Accuracy"
          value={data?.currentAcc ?? 0}
          icon={SigmaIcon}
          change={{
            decrease: checkDecrease(data?.accPercentChange ?? 0),
            value: data?.accPercentChange ?? 0,
          }}
        />
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <div className="lg:col-span-4">
          <StatCardWrapper
            title="Fraud Trends"
            desc="Comparison of fraudulent vs. legitimate transactions over the last 7 months."
          >
            <BarChartComp
              data={dataChart}
              dataKeys={[
                { name: "Fraudulent Transactions", key: "fraud_count" },
                { name: "Legitimate Transactions", key: "non_fraud_count" },
              ]}
              loading={loading}
            />
          </StatCardWrapper>
        </div>
        <div className="lg:col-span-3">
          <StatCardWrapper
            title="Recent High-Risk Transactions"
            desc="Transactions flagged with the highest risk scores."
          >
            <Table
              columns={columns}
              data={transactions as unknown as Transaction[]}
              containerClassName="w-full"
              tdClassName="py-4"
              onRowClick={(row) =>
                navigate(
                  ROUTES.TRANSACTIONS_DETAIL.replace(":id", row.id.toString())
                )
              }
              loading={loadingTransactions}
              pagination={{
                total,
                page: page,
                pageSize: 10,
                className: "justify-center",
                onChange: (page) => {
                  setPage(page);
                },
              }}
            />
          </StatCardWrapper>
        </div>
      </div>
    </div>
  );
};

export default Home;
