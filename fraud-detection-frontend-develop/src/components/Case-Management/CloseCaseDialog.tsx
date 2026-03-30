import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { API_URL } from "@/ultils/constants";
import { Button } from "../ui/button";
import { CaseStatus } from "@/constants/case";
import { useState } from "react";
import api from "@/ultils/axios";
import { toast } from "sonner";

const CloseCaseDialog = ({
  open,
  setOpen,
  caseId,
  refresh,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  caseId: number;
  refresh: () => void;
}) => {
  const [loading, setLoading] = useState(false);

  const handleCloseCase = () => {
    setLoading(true);
    api
      .put(`${API_URL.CASES}/${caseId}`, {
        status: CaseStatus.Closed,
      })
      .then(() => {
        toast.success("Close case successfully");
        refresh();
        setOpen(false);
      })
      .catch((error) => {
        toast.error(error.response.data.message);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Assign User</DialogTitle>
        </DialogHeader>
        <DialogDescription>
          Are you sure want to close this case?
        </DialogDescription>
        <div className="flex items-center justify-end gap-2">
          <Button
            disabled={loading}
            variant="destructive"
            onClick={() => setOpen(false)}
          >
            Cancel
          </Button>
          <Button disabled={loading} onClick={handleCloseCase}>
            Close Case
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CloseCaseDialog;
