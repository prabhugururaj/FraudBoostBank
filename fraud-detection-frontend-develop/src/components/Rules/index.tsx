import Table from "../common/table";
import type { Column } from "../common/table/table";
import { Card } from "../ui/card";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { PlusIcon, SearchIcon, Trash } from "lucide-react";
import useFetchList from "@/hook/use-fetch-list";
import { API_URL, ROUTES } from "@/ultils/constants";
import { useState } from "react";
import moment from "moment";
import Tooltip from "../common/tooltip";
import api from "@/ultils/axios";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

const Rules = () => {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [textSearch, setTextSearch] = useState("");
  const [search, setSearch] = useState("");
  const {
    data: rules,
    loading,
    total,
    refresh,
  } = useFetchList<Rule>(
    `${API_URL.RULE}?pageNumber=${page}&pageSize=${pageSize}&search=${search}`
  );

  const handleDelete = (id: string) => {
    api
      .delete(`${API_URL.RULE}/${id}`)
      .then(() => {
        refresh();
        toast.success("Rule deleted successfully");
      })
      .catch((err) => {
        console.log(err);
      });
  };

  const columns: Column<Rule>[] = [
    {
      key: "ruleTags",
      title: "Rule Tags",
      render: (row) => (row?.ruleTags || []).join(", "),
    },
    {
      key: "decisionFunctionName",
      title: "Decision Function Name",
      render: (row) => (
        <Tooltip content={row?.decisionFunctionName}>
          {row?.decisionFunctionName?.length > 15
            ? row?.decisionFunctionName.slice(0, 15) + "..."
            : row?.decisionFunctionName}
        </Tooltip>
      ),
    },
    {
      key: "description",
      title: "Description",
      render: (row) => (
        <Tooltip content={row?.description}>
          {row?.description?.length > 15
            ? row?.description?.slice(0, 15) + "..."
            : row?.description}
        </Tooltip>
      ),
    },
    {
      key: "instruction",
      title: "Instruction",
      render: (row) => (
        <Tooltip content={row?.instruction}>
          {row?.instruction?.length > 15
            ? row?.instruction?.slice(0, 15) + "..."
            : row?.instruction}
        </Tooltip>
      ),
    },
    {
      key: "isUseMlScore",
      title: "Is Use ML Score",
      render: (row) => (row?.isUseMlScore ? "Yes" : "No"),
    },
    {
      key: "startDate",
      title: "Start Date",
      render: (row) => moment(row?.startDate).format("DD/MM/YYYY"),
    },
    {
      key: "endDate",
      title: "End Date",
      render: (row) => moment(row?.endDate).format("DD/MM/YYYY"),
    },
    {
      key: "action",
      title: "Action",
      render: (row) => (
        <div>
          <Button
            variant="outline"
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(row.id);
            }}
          >
            <Trash className="w-4 h-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-4">
        <div className="text-3xl text-left font-bold">Rules</div>
        <div className="flex items-center gap-2">
          {/* <Setting /> */}

          {/* <AddRule refresh={refresh} />
           */}
          <Button
            onClick={() => {
              navigate(ROUTES.CREATE_RULE);
            }}
          >
            <PlusIcon className="w-4 h-4" />
            Add Rule
          </Button>
        </div>
      </div>

      <Card className="p-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Input
              type="text"
              placeholder="Search by Rule Tag, ..."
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
          data={rules}
          loading={loading}
          pagination={{
            page,
            pageSize,
            total,
            onChange: (page) => {
              setPage(page);
            },
          }}
          onRowClick={(row) => {
            navigate(`${ROUTES.RULE_DETAIL.replace(":id", row.id)}`);
          }}
        />
      </Card>
    </div>
  );
};

export default Rules;
