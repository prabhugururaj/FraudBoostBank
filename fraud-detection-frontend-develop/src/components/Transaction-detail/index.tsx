import moment from "moment";
import { ArrowLeftIcon } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import type { Transaction } from "@/@types/transaction";
import { API_URL, ROUTES } from "@/ultils/constants";
import useFetch from "@/hook/use-fetch";

import { Card } from "../ui/card";
import UpdateStatusTrx from "../dialog/update-stauts-trx";
import { Badge } from "../ui/badge";
import { getVariant } from "../Case-Management";

const TransactionDetail = () => {
  const { id } = useParams();

  const { data, loading, error, refresh } = useFetch<Transaction>(
    `${API_URL.TRANSACTIONS_DETAIL.replace(":id", id || "")}`
  );

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-8">
        <div className="text-3xl text-left font-bold flex items-center gap-2">
          <Link to="/transactions">
            <ArrowLeftIcon className="w-6 h-6 mr-2" />
          </Link>
          Transactions Detail{" "}
          {error ? (
            <></>
          ) : data?.fraudLevel ? (
            <Badge variant={getVariant(data.fraudLevel)}>
              {data.fraudLevel}
            </Badge>
          ) : (
            "-"
          )}
        </div>
        {error ? (
          <></>
        ) : data?.isFraud !== undefined ? (
          <UpdateStatusTrx
            isFraud={data?.isFraud}
            transaction={data as Transaction}
            refresh={refresh}
          />
        ) : (
          <></>
        )}
      </div>

      {error && <div className="text-red-500 text-left ">Error: {error}</div>}

      {!error && (
        <Card className="p-4" loading={loading}>
          <div className="text-lg text-left font-bold">
            Transactions Information
          </div>

          <div className="flex gap-2">
            <div className="flex-1 flex flex-col gap-2">
              {TransactionInformationLeft.map((item) => (
                <div className="flex items-center gap-2">
                  <div className="text-base text-gray-900 text-left font-medium w-[180px]">
                    {item.label}:{" "}
                  </div>
                  <div className="text-base text-gray-500">
                    {item.render
                      ? item.render(
                          // eslint-disable-next-line @typescript-eslint/no-explicit-any
                          data?.[item.key as keyof Transaction] as any
                        )
                      : String(data?.[item.key as keyof Transaction] ?? "")}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex-1 flex flex-col gap-2">
              {TransactionInformationRight.map((item) => (
                <div className="flex items-center gap-2">
                  <div className="text-base text-gray-900 text-left font-medium w-[150px]">
                    {item.label}:{" "}
                  </div>
                  <div className="text-base text-gray-500">
                    {String(data?.[item.key as keyof Transaction] ?? "")}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}

      {data?.fraudHistory?.reason && (
        <Card
          className="p-4 mt-4"
          loading={loading}
          classNameSkeleton="h-[125px] w-full mt-4"
        >
          <div className="text-lg text-left font-bold">Reason</div>

          <div className="text-base text-gray-500 text-left">
            {data?.fraudHistory?.reason.split("\n").map((line, idx) => (
              <span key={idx}>
                {line}
                {idx !== data.fraudHistory.reason.split("\n").length - 1 && (
                  <br />
                )}
              </span>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};

export default TransactionDetail;

const TransactionInformationLeft = [
  {
    label: "Card Holder Name",
    key: "fullName",
  },
  {
    label: "Card Number",
    key: "creditCardNumber",
  },
  {
    label: "Date of Birth",
    key: "dateOfBirth",
    render: (value: string | number | boolean) => {
      const date = new Date(value as string);
      return moment(date).format("DD/MM/YYYY");
    },
  },
  {
    label: "Amount",
    key: "amount",
  },
  {
    label: "Gender",
    key: "gender",
    render: (value: string | number | boolean) => {
      if (value === "M") return "Male";
      if (value === "F") return "Female";
      return value;
    },
  },
  {
    label: "Transaction Date",
    key: "time",
    render: (value: string | number | boolean) => {
      const date = new Date(value as string);
      return moment(date).format("DD/MM/YYYY HH:mm");
    },
  },
  {
    label: "Category",
    key: "category",
  },
  {
    label: "Fraud Detect By",
    key: "fraudHistory",
    render: (value: Transaction["fraudHistory"]) => {
      return value?.fraudDetectBy || "-";
    },
  },
  {
    label: "Risk Score",
    key: "fraudHistory",
    render: (value: Transaction["fraudHistory"]) => {
      return value?.riskScore || "-";
    },
  },
  {
    label: "Rule Tag ",
    key: "fraudHistory",
    render: (value: Transaction["fraudHistory"]) => {
      if (!value?.rule) return "-";
      return (
        <Link
          to={ROUTES.RULE_DETAIL.replace(
            ":id",
            value?.rule?.id.toString() ?? ""
          )}
          className="text-blue-500"
        >
          {(value?.rule?.ruleTags || []).join(", ") || "-"}
        </Link>
      );
    },
  },
];

const TransactionInformationRight = [
  {
    label: "Shop/Merchant",
    key: "merchant",
  },
  {
    label: "Merchant Latitude",
    key: "merchLat",
  },
  {
    label: "Merchant Longitude",
    key: "merchLong",
  },
  {
    label: "Address",
    key: "address",
  },
  {
    label: "Job",
    key: "job",
  },
  {
    label: "Longitude",
    key: "long",
  },
  {
    label: "Latitude",
    key: "lat",
  },
];
