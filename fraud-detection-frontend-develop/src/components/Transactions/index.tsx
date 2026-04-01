import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import moment from "moment";
import axios from "axios";

import { API_URL, ROUTES } from "@/ultils/constants";
import type { Transaction } from "@/@types/transaction";
import useFetchList from "@/hook/use-fetch-list";

import Table from "../common/table";
import type { Column } from "../common/table/table";
import { Card } from "../ui/card";
import { Input } from "../ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { Button } from "../ui/button";
import Tooltip from "../common/tooltip";
import { Badge } from "../ui/badge";
import {
  SearchIcon,
  Building2,
  CreditCard,
  RefreshCw,
} from "lucide-react";
import CreateMockTrx from "../dialog/create-mock-trx";
import { getVariant } from "../Case-Management";

type Domain = "transaction" | "merchant";

const EXTRACT_API = "http://localhost:8300";

interface Verification {
  id: string;
  timestamp: string;
  decision: string;
  company_name: string;
  director_name: string;
  rule_failures: string[];
}

const MerchantVerifications = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<Verification[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = () => {
    setLoading(true);
    axios
      .get(`${EXTRACT_API}/verifications`)
      .then((r) => setItems(r.data.items || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };
  useEffect(() => {
    fetchData();
  }, []);

  const decisionBadge = (d: string) => {
    if (d === "APPROVED")
      return (
        <Badge
          variant="default"
          className="bg-green-100 text-green-800 hover:bg-green-100"
        >
          ✅ Approved
        </Badge>
      );
    if (d === "REJECTED")
      return <Badge variant="destructive">❌ Rejected</Badge>;
    return (
      <Badge
        variant="secondary"
        className="bg-amber-100 text-amber-800 hover:bg-amber-100"
      >
        ⚠️ Review
      </Badge>
    );
  };

  return (
    <Card className="p-4">
      <div className="flex justify-between items-center mb-4">
        <div className="text-sm text-gray-500">
          {items.length} verification(s)
        </div>
        <Button variant="outline" size="sm" onClick={fetchData}>
          <RefreshCw className="w-3 h-3 mr-1" /> Refresh
        </Button>
      </div>
      {loading ? (
        <div className="text-center py-8 text-gray-400">Loading...</div>
      ) : items.length === 0 ? (
        <div className="text-center py-8 text-gray-400">
          <Building2 className="w-8 h-8 mx-auto mb-2 opacity-30" />
          <div className="text-sm">
            No verifications yet. Submit from the{" "}
            <a
              href="http://fraudshield.mybank.sotatek:3002/merchant-registration"
              target="_blank"
              className="text-primary underline"
            >
              MYBank Portal
            </a>
            .
          </div>
        </div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <div className="grid grid-cols-[60px_1fr_1fr_120px_180px_100px] gap-0 px-4 py-2 bg-gray-50 text-xs font-semibold text-gray-500 border-b">
            <span>ID</span>
            <span>Company</span>
            <span>Director</span>
            <span>Decision</span>
            <span>Timestamp</span>
            <span>Issues</span>
          </div>
          <div className="divide-y">
            {items.map((v) => (
              <div
                key={v.id}
                className="grid grid-cols-[60px_1fr_1fr_120px_180px_100px] gap-0 px-4 py-3 text-sm hover:bg-gray-50 cursor-pointer transition-colors items-center"
                onClick={() => navigate(`/verifications`)}
              >
                <span className="font-mono text-xs text-gray-400">
                  #{v.id.slice(0, 6)}
                </span>
                <span className="font-medium truncate">{v.company_name}</span>
                <span className="text-gray-600 truncate">
                  {v.director_name}
                </span>
                <span>{decisionBadge(v.decision)}</span>
                <span className="text-xs text-gray-400">
                  {new Date(v.timestamp).toLocaleString()}
                </span>
                <span className="text-xs text-gray-500">
                  {v.rule_failures.length > 0
                    ? `${v.rule_failures.length} flag(s)`
                    : "—"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
};

const Transactions = () => {
  const navigate = useNavigate();
  const [domain, setDomain] = useState<Domain>("transaction");
  const [page, setPage] = useState(1);
  const [pageFraud, setPageFraud] = useState(1);
  const [search, setSearch] = useState("");
  const [textSearch, setTextSearch] = useState("");
  const [searchFraud, setSearchFraud] = useState("");
  const [textSearchFraud, setTextSearchFraud] = useState("");

  const { data, loading, total, refresh } = useFetchList<Transaction>(
    `${API_URL.TRANSACTIONS}?pageNumber=${page}&pageSize=10&search=${search}`,
  );

  const {
    data: fraudData,
    loading: fraudLoading,
    total: fraudTotal,
  } = useFetchList<Transaction>(
    `${API_URL.TRANSACTIONS}?pageNumber=${pageFraud}&pageSize=10&search=${searchFraud}&isFraud=true`,
  );

  const columns: Column<Transaction>[] = [
    {
      key: "id",
      title: "ID",
    },
    {
      key: "fullName",
      title: "Name",
    },
    {
      key: "address",
      title: "Address",
      render: (row) => {
        return (
          <Tooltip content={row.address}>
            <div className="truncate">{row.address.slice(0, 10)}...</div>
          </Tooltip>
        );
      },
    },
    {
      key: "creditCardNumber",
      title: "Credit Card Number",
    },
    {
      key: "dateOfBirth",
      title: "Date of Birth",
      render: (row) => {
        const date = new Date(row.dateOfBirth as string);
        return moment(date).format("DD/MM/YYYY");
      },
    },
    {
      key: "amount",
      title: "Amount",
    },
    {
      key: "time",
      title: "Time",
    },
    // {
    //   key: "status",
    //   title: "Status",
    //   render: (row) => {
    //     if (row.isFraud) {
    //       return (
    //         <Label className="bg-red-500/10 text-red-500 text-center block w-[100px] py-1 px-2 rounded-md text-sm">
    //           Fraud
    //         </Label>
    //       );
    //     }

    //     return (
    //       <Label className="bg-green-500/10 text-green-500 text-center block w-[100px] py-1 px-2 rounded-md text-sm">
    //         Non Fraud
    //       </Label>
    //     );
    //   },
    // },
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

  return (
    <div className="p-4">
      <div className="text-3xl text-left font-bold mb-4 flex items-center gap-2 justify-between">
        Transactions
        {domain === "transaction" && (
          <CreateMockTrx
            refresh={() => {
              setPage(1);
              setPageFraud(1);
              refresh();
            }}
          />
        )}
      </div>

      {/* Domain Selector */}
      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setDomain("transaction")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer border ${
            domain === "transaction"
              ? "bg-primary text-white border-primary shadow-sm"
              : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <div className="text-left">
            <div className="leading-tight">Credit Card Transactions</div>
          </div>
        </button>
        <button
          onClick={() => setDomain("merchant")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer border ${
            domain === "merchant"
              ? "bg-primary text-white border-primary shadow-sm"
              : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
          }`}
        >
          <Building2 className="w-4 h-4" />
          <div className="text-left">
            <div className="leading-tight">Merchant Onboarding</div>
          </div>
        </button>
      </div>

      {domain === "merchant" ? (
        <MerchantVerifications />
      ) : (
        <Tabs defaultValue="Transactions">
          <TabsList>
            <TabsTrigger
              value="Transactions"
              onClick={() => {
                setSearch("");
                setTextSearch("");
                setPage(1);
              }}
            >
              Transactions ({total})
            </TabsTrigger>
            <TabsTrigger
              value="Fraud Transactions"
              onClick={() => {
                setSearchFraud("");
                setTextSearchFraud("");
                setPageFraud(1);
              }}
            >
              Fraud Transactions ({fraudTotal})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="Transactions">
            <Card className="p-4">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Input
                    type="text"
                    placeholder="Search by Transaction ID, Name, ..."
                    className="w-96"
                    value={textSearch}
                    onChange={(e) => setTextSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        setSearch(textSearch);
                        setPage(1);
                      }
                    }}
                  />
                  <Button
                    onClick={() => {
                      setSearch(textSearch);
                      setPage(1);
                    }}
                  >
                    <SearchIcon className="w-4 h-4" />
                    Search
                  </Button>
                </div>
              </div>

              <Table
                columns={columns}
                data={data || []}
                pagination={{
                  total: total,
                  page: page,
                  pageSize: 10,
                  onChange: (page) => {
                    setPage(page);
                  },
                }}
                loading={loading}
                onRowClick={(row) => {
                  navigate(
                    ROUTES.TRANSACTIONS_DETAIL.replace(
                      ":id",
                      row.id.toString(),
                    ),
                  );
                }}
              />
            </Card>
          </TabsContent>

          <TabsContent value="Fraud Transactions">
            <Card className="p-4">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Input
                    type="text"
                    placeholder="Search by Transaction ID, Name, ..."
                    className="w-96"
                    value={textSearchFraud}
                    onChange={(e) => setTextSearchFraud(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        setSearchFraud(textSearchFraud);
                        setPageFraud(1);
                      }
                    }}
                  />
                  <Button
                    onClick={() => {
                      setSearchFraud(textSearchFraud);
                      setPageFraud(1);
                    }}
                  >
                    <SearchIcon className="w-4 h-4" />
                    Search
                  </Button>
                </div>
              </div>

              <Table
                columns={columns}
                data={fraudData || []}
                loading={fraudLoading}
                pagination={{
                  total: fraudTotal,
                  page: pageFraud,
                  pageSize: 10,
                  onChange: (page) => {
                    setPageFraud(page);
                  },
                }}
                onRowClick={(row) => {
                  navigate(
                    ROUTES.TRANSACTIONS_DETAIL.replace(
                      ":id",
                      row.id.toString(),
                    ),
                  );
                }}
              />
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
};

export default Transactions;
