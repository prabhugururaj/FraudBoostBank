import { useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Loader2, PlusIcon } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import useFetch from "@/hook/use-fetch";
import { Input } from "../ui/input";
import moment from "moment";
import { Tooltip } from "../ui/tooltip";
import type { Transaction } from "@/@types/transaction";
import type { Column } from "../common/table/table";
import { Label } from "../ui/label";
import Table from "../common/table";

const AddCase = () => {
  const [open, setOpen] = useState(false);
  const { data: tableColumns, loading: loadingTableColumns } = useFetch<
    {
      name: string;
      type: string;
    }[]
  >("/tables/transaction/columns");
  const [selectedTable, setSelectedTable] = useState<string>("");
  const [check, setCheck] = useState<boolean>(false);
  const [value, setValue] = useState<string>("");
  const [assignTo, setAssignTo] = useState<string>("");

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
          <Tooltip>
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
      render: (row) => {
        const date = new Date(row.time as string);
        return moment(date).format("DD/MM/YYYY HH:mm:ss");
      },
    },
    {
      key: "status",
      title: "Status",
      render: (row) => {
        if (row.isFraud) {
          return (
            <Label className="bg-red-500/10 text-red-500 text-center block w-[100px] py-1 px-2 rounded-md text-sm">
              Fraud
            </Label>
          );
        }

        return (
          <Label className="bg-green-500/10 text-green-500 text-center block w-[100px] py-1 px-2 rounded-md text-sm">
            Non Fraud
          </Label>
        );
      },
    },
  ];

  const renderContent = () => {
    if (loadingTableColumns) {
      return (
        <div className="flex items-center justify-center h-full my-4">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      );
    }

    return (
      <div>
        <div>
          <div>
            <Label>Aggregation Field</Label>
          </div>
          <div className="flex items-center gap-2 mt-2">
            <Select
              onValueChange={(value) => {
                setSelectedTable(value);
              }}
            >
              <SelectTrigger className="flex-1">
                <SelectValue placeholder="Select Table" />
              </SelectTrigger>
              <SelectContent>
                {tableColumns?.map((column) => (
                  <SelectItem key={column.name} value={column.name}>
                    {column.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="text-2xl">=</div>
            <Input
              className="flex-1"
              placeholder="Value"
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </div>
        </div>
        {check && (
          <div className="mt-6 h-[300px] overflow-x-auto border-t pt-4">
            <div className="text-sm mb-2 text-gray-500">
              Transaction data for{" "}
              <span className="font-bold">{selectedTable}</span> with value{" "}
              <span className="font-bold">{value}</span>
            </div>
            <Table columns={columns} data={data as unknown as Transaction[]} />

            <div className="mt-4 border-t pt-4">
              <Select
                value={assignTo}
                onValueChange={(value) => setAssignTo(value)}
              >
                <SelectTrigger className="w-[300px]">
                  <SelectValue placeholder="Assign to" />
                </SelectTrigger>
                <SelectContent>
                  {mockUser.map((user) => (
                    <SelectItem key={user.id} value={user.id.toString()}>
                      <span className="font-medium text-primary">
                        {user.name}
                      </span>{" "}
                      ({user.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}
        <div className="flex items-center gap-2 mt-4 justify-end">
          <Button
            disabled={
              selectedTable === "" || value === "" || loadingTableColumns
            }
            onClick={() => setCheck(true)}
          >
            Check
          </Button>
          {check && (
            <Button
              onClick={() => {
                setOpen(false);
                setCheck(false);
                setSelectedTable("");
                setValue("");
                setAssignTo("");
              }}
              disabled={!assignTo}
            >
              Add Case
            </Button>
          )}
        </div>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusIcon className="w-4 h-4" />
          Add Case
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[1000px]">
        <DialogHeader>
          <DialogTitle>Add Case</DialogTitle>
        </DialogHeader>
        <DialogDescription>{renderContent()}</DialogDescription>
      </DialogContent>
    </Dialog>
  );
};

export default AddCase;

const data = [
  {
    id: 8,
    fullName: "Heather Chase",
    gender: "F",
    address: "6888 Hicks Stream Suite 954 Manor, PA",
    creditCardNumber: "4922710831011201",
    dateOfBirth: "1941-03-07",
    job: "Public affairs consultant",
    lat: 40.3359,
    long: -79.6607,
    merchant: "fraud_Herzog Ltd",
    merchLat: 40.351813,
    merchLong: -79.958146,
    category: "misc_pos",
    amount: 4.27,
    time: "2012-01-01T00:05:18",
    status: null,
    isFraud: false,
  },
  {
    id: 9,
    fullName: "Melissa Aguilar",
    gender: "F",
    address: "21326 Taylor Squares Suite 708 Clarksville, TN",
    creditCardNumber: "2720830304681674",
    dateOfBirth: "1974-03-28",
    job: "Pathologist",
    lat: 36.522,
    long: -87.34899999999999,
    merchant: "fraud_Schoen, Kuphal and Nitzsche",
    merchLat: 37.179198,
    merchLong: -87.485381,
    category: "grocery_pos",
    amount: 198.39,
    time: "2012-01-01T00:06:01",
    status: null,
    isFraud: false,
  },
  {
    id: 10,
    fullName: "Eddie Mendez",
    gender: "M",
    address: "1831 Faith View Suite 653 Clarinda, IA",
    creditCardNumber: "4642894980163",
    dateOfBirth: "1990-07-13",
    job: "IT trainer",
    lat: 40.7491,
    long: -95.038,
    merchant: "fraud_Rutherford-Mertz",
    merchLat: 40.275890999999994,
    merchLong: -96.011548,
    category: "grocery_pos",
    amount: 24.74,
    time: "2012-01-01T00:06:23",
    status: null,
    isFraud: false,
  },
];

const mockUser = [
  {
    id: 1,
    name: "John Doe",
    email: "john.doe@example.com",
  },
  {
    id: 2,
    name: "Jane Doe",
    email: "jane.doe@example.com",
  },
  {
    id: 3,
    name: "John Smith",
    email: "john.smith@example.com",
  },
  {
    id: 4,
    name: "Chandler Bing",
    email: "chandler.bing@example.com",
  },
  {
    id: 5,
    name: "Rachel Green",
    email: "rachel.green@example.com",
  },
  {
    id: 6,
    name: "Ross Geller",
    email: "ross.geller@example.com",
  },
];
