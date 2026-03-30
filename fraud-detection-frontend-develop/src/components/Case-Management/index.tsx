import Table from "../common/table";
import type { Column } from "../common/table/table";
import { Card } from "../ui/card";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import {
  CheckIcon,
  CircleXIcon,
  ListFilterIcon,
  SearchIcon,
  UserPenIcon,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { API_URL, ROUTES } from "@/ultils/constants";
import useFetchList from "@/hook/use-fetch-list";
import type { Case } from "@/@types/case";
import { useState } from "react";
import moment from "moment";
import { Badge } from "../ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { WidthDivider } from "../ui/width-divider";
import { CasePriority, CaseStatus } from "@/constants/case";
import { getParams } from "@/ultils/query";
import AssignUser from "./AssignUserDialog";
import CloseCaseDialog from "./CloseCaseDialog";

export const getVariant = (value: CasePriority | CaseStatus) => {
  switch (value) {
    case CaseStatus.Open:
    case CasePriority.High:
      return "default";
    case CaseStatus.Closed:
    case CasePriority.Low:
      return "outline";
    case CaseStatus.InReview:
    case CasePriority.Medium:
      return "secondary";
    case CaseStatus.Escalated:
    case CasePriority.Critical:
      return "destructive";
    default:
      return "default";
  }
};

export const statusList = [
  CaseStatus.Open,
  CaseStatus.InReview,
  CaseStatus.Closed,
  CaseStatus.Escalated,
];

const CaseManagement = () => {
  const navigate = useNavigate();
  const [textSearch, setTextSearch] = useState("");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<
    CaseStatus | string | null
  >("All");

  const [selectedCase, setSelectedCase] = useState<Case | null>(null);
  const [openAssign, setOpenAssign] = useState(false);
  const [open, setOpen] = useState(false);

  const params = getParams({
    pageNumber: page,
    pageSize: 10,
    search,
    status:
      !selectedStatus || selectedStatus === "All" ? undefined : selectedStatus,
  });

  const { data, loading, error, total, refresh } = useFetchList<Case>(
    `${API_URL.CASES}?${params}`
  );

  const columns: Column<Case>[] = [
    {
      key: "caseName",
      title: "Case Name",
      render: (row) => row?.caseName || `#${row?.id}` || "-",
    },
    {
      key: "subject",
      title: "Subject",
    },
    {
      key: "status",
      title: "Status",
      render: (row) =>
        row?.status ? (
          <Badge variant={getVariant(row?.status)}>{row?.status}</Badge>
        ) : (
          "-"
        ),
    },
    {
      key: "priority",
      title: "Priority",
      render: (row) =>
        row?.priority ? (
          <Badge variant={getVariant(row?.priority)}>
            {row?.priority || "-"}
          </Badge>
        ) : (
          "-"
        ),
    },
    {
      key: "updatedAt",
      title: "Last Updated",
      render: (row) => moment(row?.updatedAt).format("DD/MM/YYYY") || "-",
    },
    {
      key: "assigned_to",
      title: "Assignee",
      render: (row) => {
        if (row?.user) {
          return (
            row?.user?.firstName +
            " " +
            row?.user?.lastName +
            " (" +
            row?.user?.email +
            ")"
          );
        }
        return "-";
      },
    },
    {
      key: "action",
      title: "Action",
      render: (row) => (
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedCase(row);
              setOpenAssign(true);
            }}
          >
            <UserPenIcon className="size-4" />
          </Button>
          <Button
            onClick={(e) => {
              e.stopPropagation();
              setOpen(true);
              setSelectedCase(row);
            }}
          >
            <CircleXIcon className="size-4" />
          </Button>
        </div>
      ),
    },
  ];

  const handleRowClick = (row: Case) => {
    navigate(
      `${ROUTES.CASE_MANAGEMENT_DETAIL.replace(":id", row.id.toString())}`
    );
  };

  const renderUI = () => {
    if (error) {
      return (
        <div className="flex justify-center items-center h-full">
          <div className="text-red-500">Error: {error}</div>
        </div>
      );
    }
    return (
      <Card className="p-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Input
              type="text"
              placeholder="Search by Name, ..."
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
          <div className="flex items-center gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline">
                  <ListFilterIcon className="w-4 h-4" />
                  Filter
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[10vw] p-0" align="end">
                <div className="flex flex-col rounded-md">
                  <div className="p-2 flex items-center justify-center font-semibold text-sm">
                    Filter by status
                  </div>
                  <WidthDivider dividerClassName="my-0" />
                  <div className="flex flex-col">
                    {["All", ...statusList].map((status, index) => (
                      <div
                        key={status}
                        role="button"
                        className="p-2 hover:bg-gray-100 cursor-pointer flex items-center justify-start text-sm gap-2"
                        tabIndex={index}
                        onClick={() => {
                          setSelectedStatus(status);
                          setPage(1);
                        }}
                      >
                        {selectedStatus === status ? (
                          <CheckIcon className="w-4 h-4 text-primary" />
                        ) : (
                          <div className="w-4 h-4" />
                        )}
                        {status}
                      </div>
                    ))}
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>

        <Table
          columns={columns}
          data={data || []}
          loading={loading}
          pagination={{
            total,
            page: page,
            pageSize: 10,
            className: "justify-center",
            onChange: (page) => {
              setPage(page);
            },
          }}
          onRowClick={handleRowClick}
        />
        {openAssign && selectedCase && (
          <AssignUser
            open={openAssign}
            setOpen={setOpenAssign}
            case={selectedCase}
            refresh={refresh}
          />
        )}
        {open && selectedCase && (
          <CloseCaseDialog
            open={open}
            setOpen={setOpen}
            caseId={selectedCase.id}
            refresh={refresh}
          />
        )}
      </Card>
    );
  };

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-4">
        <div className="text-3xl text-left font-bold">Case Management</div>
      </div>
      {renderUI()}
    </div>
  );
};

export default CaseManagement;
