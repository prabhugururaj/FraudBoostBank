import { useForm } from "react-hook-form";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../ui/form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { API_URL } from "@/ultils/constants";
import useFetch from "@/hook/use-fetch";
import type { User } from "@/@types/user";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Button } from "../ui/button";
import { CasePriority } from "@/constants/case";
import { useState } from "react";
import api from "@/ultils/axios";
import { toast } from "sonner";
import type { Case } from "@/@types/case";

const schema = z.object({
  userId: z.number(),
  priority: z.string(),
});

type AssignUserFormData = z.infer<typeof schema>;

const priorityOptions = [
  CasePriority.Low,
  CasePriority.Medium,
  CasePriority.High,
  CasePriority.Critical,
];

const AssignUser = ({
  open,
  setOpen,
  case: selectedCase,
  refresh,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  case: Case;
  refresh: () => void;
}) => {
  const form = useForm<AssignUserFormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      userId: selectedCase?.user?.id,
      priority: selectedCase?.priority,
    },
  });

  const { reset } = form;

  const { data: users } = useFetch<User[]>(`${API_URL.USERS}`);
  const [loading, setLoading] = useState(false);

  const onSubmit = (data: AssignUserFormData) => {
    setLoading(true);
    api
      .put(`${API_URL.CASES}/${selectedCase.id}`, data)
      .then(() => {
        toast.success("User updated successfully");
        refresh();
        reset();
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

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col gap-4"
          >
            <FormField
              control={form.control}
              name={"userId"}
              render={({ field: { value, onChange } }) => (
                <FormItem className="flex-1">
                  <FormLabel>Asignee</FormLabel>
                  <FormControl>
                    <Select
                      value={(value ?? "").toString()}
                      onValueChange={(val) => onChange(Number(val))}
                    >
                      <SelectTrigger className="w-[100%]">
                        <SelectValue placeholder="Select Assignee" />
                      </SelectTrigger>
                      <SelectContent>
                        {(users ?? []).map((user) => (
                          <SelectItem
                            key={user?.id}
                            value={user?.id.toString()}
                          >
                            {user?.full_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name={"priority"}
              render={({ field: { value, onChange } }) => (
                <FormItem className="flex-1" onChange={onChange}>
                  <FormLabel>Priority</FormLabel>
                  <FormControl>
                    <Select value={value} onValueChange={onChange}>
                      <SelectTrigger className="w-[100%]">
                        <SelectValue placeholder="Select Assignee" />
                      </SelectTrigger>
                      <SelectContent>
                        {priorityOptions.map((priority) => (
                          <SelectItem key={priority} value={priority}>
                            {priority}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex justify-end">
              <Button disabled={loading} type="submit">
                Submit
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default AssignUser;
