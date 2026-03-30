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
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { toast } from "sonner";
import { API_URL } from "@/ultils/constants";
import api from "@/ultils/axios";

const AddUser = ({ refresh }: { refresh: () => void }) => {
  const [open, setOpen] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAddUser = () => {
    setLoading(true);
    api
      .post(`${API_URL.REGISTER_USER}`, {
        first_name: firstName,
        last_name: lastName,
        email: email,
        password: password,
        role: "User",
      })
      .then(() => {
        toast.success("User added successfully");
        refresh();
        setOpen(false);
        setFirstName("");
        setLastName("");
        setEmail("");
      })
      .catch((error) => {
        toast.error(error.response.data.message);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const renderContent = () => {
    return (
      <div>
        <div className="flex flex-col gap-4">
          <div className="flex gap-2">
            <div className="flex-1">
              <Label className="mb-2">First Name</Label>
              <Input
                type="text"
                placeholder="First Name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>
            <div className="flex-1">
              <Label className="mb-2">Last Name</Label>
              <Input
                type="text"
                placeholder="Last Name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
          </div>
          <div>
            <Label className="mb-2">Email</Label>
            <Input
              type="text"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <Label className="mb-2">Password</Label>
            <Input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div>
            <Label className="mb-2">Confirm Password</Label>
            <Input
              type="password"
              placeholder="Confirm Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
        </div>
        <div className="flex justify-end mt-4">
          <Button
            onClick={() => {
              if (password !== confirmPassword) {
                toast.error("Password and Confirm Password do not match");
                return;
              }
              handleAddUser();
            }}
            disabled={
              !firstName || !lastName || !email || !password || !confirmPassword || loading
            }
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Add User"}
          </Button>
        </div>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusIcon className="w-4 h-4" />
          Add User
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add User</DialogTitle>
        </DialogHeader>
        <DialogDescription>{renderContent()}</DialogDescription>
      </DialogContent>
    </Dialog>
  );
};

export default AddUser;
