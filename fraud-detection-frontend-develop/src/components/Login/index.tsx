import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/ultils/constants";
import { useNavigate } from "react-router-dom";
import { Card } from "../ui/card";
import api from "@/ultils/axios";
import { toast } from "sonner";

const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  console.log("🚀 ~ Login ~ error:", error);

  const handleLogin = () => {
    setIsLoading(true);
    api
      .post("/auth/login", { email, password })
      .then((res) => {
        return res.data;
      })
      .then((res) => {
        localStorage.setItem("token_type", res.token_type);
        localStorage.setItem("access_token", res.access_token);
        localStorage.setItem("refresh_token", res.refresh_token);
        toast.success("Login successfully");
        navigate(ROUTES.HOME);
      })
      .catch((err) => {
        setError(err.response.data.message);
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  return (
    <div className="flex flex-col items-center justify-center h-screen">
      {/* <div className=" max-w-md w-full flex flex-col gap-2 border-1 border-gray-300 rounded-md p-4"> */}
      <Card className="max-w-md w-full flex flex-col gap-3 p-4">
        <div className="text-2xl font-bold mb-4 mt-2">Fraud AI Detection</div>
        <h1 className="text-xl font-bold">Login</h1>

        <Input
          type="email"
          placeholder="Email"
          className="mt-4"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setError("");
          }}
        />
        <Input
          type="password"
          placeholder="Password"
          className={`${error ? "mb-0" : "mb-4"}`}
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setError("");
          }}
        />

        {error && (
          <p className="text-red-500 mb-4 text-sm text-left">{error}</p>
        )}
        <Button
          className="w-[200px] mx-auto"
          onClick={handleLogin}
          disabled={!email || !password || isLoading}
        >
          {isLoading ? "Logging in..." : "Login"}
        </Button>
      </Card>
      {/* </div> */}
    </div>
  );
};

export default Login;
