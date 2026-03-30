import Table from "../common/table";
import type { Column } from "../common/table/table";
import { Card } from "../ui/card";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { SearchIcon, Trash } from "lucide-react";
import AddUser from "../dialog/add-user";
import { useState } from "react";
import type { User } from "@/@types/user";
import { API_URL } from "@/ultils/constants";
import useFetch from "@/hook/use-fetch";
import api from "@/ultils/axios";
import { toast } from "sonner";

const UserManagement = () => {
  const [textSearch, setTextSearch] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const { data, loading, error, refresh } = useFetch<User[]>(
    `${API_URL.USERS}?pageNumber=${page}&pageSize=10&search=${search}`
  );
  console.log("🚀 ~ UserManagement ~ data:", data);

  const columns: Column<User>[] = [
    {
      key: "name",
      title: "Name",
      render: (row) => row?.full_name,
    },
    {
      key: "email",
      title: "Email",
      render: (row) => row?.email,
    },
    {
      key: "role",
      title: "Role",
      render: (row) => row?.role,
    },
    {
      key: "action",
      title: "Action",
      render: (row) => (
        <Button
          variant="outline"
          onClick={(e) => {
            e.stopPropagation();
            handleDelete(row.id.toString());
          }}
        >
          <Trash className="w-4 h-4" />
        </Button>
      ),
    },
  ];

  const handleDelete = (id: string) => {
    api
      .delete(`${API_URL.USERS}/${id}`)
      .then(() => {
        refresh();
        toast.success("User deleted successfully");
      })
      .catch((err) => {
        toast.error(err.response.data.message);
      });
  };

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-4">
        <div className="text-3xl text-left font-bold">User Management</div>
        <div className="flex items-center gap-2">
          <AddUser refresh={refresh} />
        </div>
      </div>

      <Card className="p-4">
        {error && <div className="text-red-500">{error}</div>}
        {!error && (
          <>
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Input
                  type="text"
                  placeholder="Search by Name, Email, ..."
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
            <Table columns={columns} data={data || []} loading={loading} />
          </>
        )}
      </Card>
    </div>
  );
};

export default UserManagement;
