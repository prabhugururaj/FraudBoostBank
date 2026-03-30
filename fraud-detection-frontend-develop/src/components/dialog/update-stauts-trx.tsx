import { useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { ShieldBanIcon, ShieldCheckIcon } from "lucide-react";
import { Label } from "../ui/label";
import type { Transaction } from "@/@types/transaction";
import api from "@/ultils/axios";

interface UpdateStatusTrxProps {
  isFraud: boolean;
  transaction: Transaction;
  refresh: () => void;
}

const UpdateStatusTrx = ({
  isFraud,
  transaction,
  refresh,
}: UpdateStatusTrxProps) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleUpdateStatus = () => {
    setLoading(true);
    api
      .put(`/transactions/${transaction.id}`)
      .then(() => {
        setLoading(false);
        setOpen(false);
        refresh();
      })
      .catch(() => {
        setLoading(false);
      });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {isFraud ? (
          <Button>
            <ShieldCheckIcon className="w-4 h-4" />
            Mask as Non-Fraud
          </Button>
        ) : (
          <Button>
            <ShieldBanIcon className="w-4 h-4" />
            Mask as Fraud
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Update Status Transaction</DialogTitle>
        </DialogHeader>
        <DialogDescription>
          <div className="flex flex-col gap-2">
            <Label className="text-md">
              Are you sure you want to mask this transaction as{" "}
              <span className="text-primary font-bold">
                {isFraud ? "non-fraud" : "fraud"}
              </span>
              ?
            </Label>
          </div>
          <div className="flex flex-col gap-2">
            <Label className="text-sm mt-2">
              This action cannot be undone. Please confirm your choice.
            </Label>
          </div>
        </DialogDescription>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleUpdateStatus} disabled={loading}>
            {loading ? "Updating..." : "Confirm"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default UpdateStatusTrx;
