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
import { PlusIcon } from "lucide-react";
import { Textarea } from "../ui/input";
import { Label } from "../ui/label";
import api from "@/ultils/axios";
import { API_URL } from "@/ultils/constants";
import { toast } from "sonner";

const CreateMockTrx = ({ refresh }: { refresh: () => void }) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [transactionInformation, setTransactionInformation] =
    useState<string>(`{
  "transDateTransTime": "2019-01-01 00:00:44.000",
  "ccNum": "string",
  "merchant": "string",
  "category": "string",
  "amt": 0,
  "first": "string",
  "last": "string",
  "gender": "string",
  "street": "string",
  "city": "string",
  "state": "string",
  "zip": 0,
  "lat": 0,
  "long": 0,
  "cityPop": 0,
  "job": "string",
  "dob": "1978-06-21",
  "transNum": "string",
  "unixTime": 0,
  "merchLat": 0,
  "merchLong": 0,
  "merchZipcode": 0
}`);

  const handleCreateTransaction = () => {
    setLoading(true);
    try {
      const payload = JSON.parse(transactionInformation);
      api
        .post(API_URL.TRANSACTIONS, {
          ...payload,
        })
        .then(() => {
          setLoading(false);
          toast.success("Transaction created successfully");
          setOpen(false);
          refresh();
        })
        .catch((err) => {
          toast.error(err.response.data.detail || err.response.data.message);
          setLoading(false);
        });
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error("Invalid JSON format");
      }
      setLoading(false);
    }
  };

  const renderContent = () => {
    return (
      <div>
        <div>
          <div>
            <Label>Transaction Information</Label>
          </div>
          <Textarea
            placeholder="Transaction Information"
            value={transactionInformation}
            onChange={(e) => setTransactionInformation(e.target.value)}
            rows={10}
            className="h-[500px] resize-none mt-2"
          />
        </div>

        <div className="flex items-center gap-2 mt-4 justify-end">
          <Button onClick={handleCreateTransaction} disabled={loading}>
            Create Transaction
          </Button>
        </div>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <PlusIcon className="w-4 h-4" />
          Create Mock Transaction
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Create Mock Transaction</DialogTitle>
        </DialogHeader>
        <DialogDescription>{renderContent()}</DialogDescription>
      </DialogContent>
    </Dialog>
  );
};

export default CreateMockTrx;
