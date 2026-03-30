import {
  createBrowserRouter,
  Outlet,
  redirect,
  useLocation,
  useNavigate,
} from "react-router-dom";
import Login from "./pages/Login";
import Transactions from "./pages/Transactions";
import Home from "./pages/Home";
import { ROUTES } from "./ultils/constants";
import { Button } from "./components/ui/button";
// import Rule from "./pages/Rule";
import TransactionDetail from "./pages/Transaction-detail";
import { Toaster } from "sonner";
import RuleDetail from "./pages/Rule-detail";
import CaseManagement from "./pages/Case-Management";
import UserManagement from "./pages/User-Management";
import CaseDetail from "./pages/Case-Detail";
import Verifications from "./pages/Verifications";
import { Bell, Shield } from "lucide-react";
import { Input } from "./components/ui/input";
import CreateRule from "./components/Create-Rule";
import Integrations from "./pages/Integrations";

const isAuthenticated = () => {
  return localStorage.getItem("access_token") !== null;
};

// Loader that protects a route
const protectedLoader = async () => {
  if (!isAuthenticated()) {
    throw redirect(ROUTES.LOGIN);
  }
  return null;
};

// eslint-disable-next-line react-refresh/only-export-components
const Layout = () => {
  const navigate = useNavigate();

  const pathname = useLocation();

  return (
    <div className="bg-[#f9fafb] min-h-screen">
      <div className="w-full flex h-full justify-between items-center gap-3 border-r border-gray-200">
        <div className="px-8 w-full flex justify-between items-center bg-[#ffffff] shadow-sm">
          <div className="text-2xl font-bold mb-4 mt-4 flex items-center gap-2 w-[435px]">
            <Shield className="w-6 h-6" /> Fraud Sentinel
          </div>
          <div className="flex items-end gap-1">
            {/* Executive */}
            <div className="flex flex-col items-center">
              <div className="text-[8px] font-semibold text-gray-400 uppercase tracking-widest mb-1">Executive</div>
              <div className="flex gap-0.5">
                <Button size="sm" className="cursor-pointer text-xs h-8"
                  variant={pathname.pathname === ROUTES.HOME ? "secondary" : "ghost"}
                  onClick={() => navigate(ROUTES.HOME)}>
                  Dashboard
                </Button>
              </div>
            </div>

            <div className="w-px h-8 bg-gray-200 mx-1 shrink-0" />

            {/* Fraud Ops */}
            <div className="flex flex-col items-center">
              <div className="text-[8px] font-semibold text-gray-400 uppercase tracking-widest mb-1">Fraud Ops</div>
              <div className="flex gap-0.5">
                <Button size="sm" className="cursor-pointer text-xs h-8"
                  variant={pathname.pathname.includes(ROUTES.CASE_MANAGEMENT) ? "secondary" : "ghost"}
                  onClick={() => navigate(ROUTES.CASE_MANAGEMENT)}>
                  Cases
                </Button>
                <Button size="sm" className="cursor-pointer text-xs h-8"
                  variant={pathname.pathname.includes(ROUTES.TRANSACTIONS) ? "secondary" : "ghost"}
                  onClick={() => navigate(ROUTES.TRANSACTIONS)}>
                  Transactions
                </Button>
                <Button size="sm" className="cursor-pointer text-xs h-8"
                  variant={pathname.pathname.includes(ROUTES.VERIFICATIONS) ? "secondary" : "ghost"}
                  onClick={() => navigate(ROUTES.VERIFICATIONS)}>
                  Verifications
                </Button>
              </div>
            </div>

            <div className="w-px h-8 bg-gray-200 mx-1 shrink-0" />

            {/* Fraud Analyst */}
            <div className="flex flex-col items-center">
              <div className="text-[8px] font-semibold text-gray-400 uppercase tracking-widest mb-1">Analyst</div>
              <div className="flex gap-0.5">
                <Button size="sm" className="cursor-pointer text-xs h-8"
                  variant={pathname.pathname.includes(ROUTES.RULES) ? "secondary" : "ghost"}
                  onClick={() => navigate(ROUTES.RULES)}>
                  Rules
                </Button>
              </div>
            </div>

            <div className="w-px h-8 bg-gray-200 mx-1 shrink-0" />

            {/* Platform Engineering */}
            <div className="flex flex-col items-center">
              <div className="text-[8px] font-semibold text-gray-400 uppercase tracking-widest mb-1">Engineering</div>
              <div className="flex gap-0.5">
                <Button size="sm" className="cursor-pointer text-xs h-8"
                  variant={pathname.pathname.includes(ROUTES.INTEGRATIONS) ? "secondary" : "ghost"}
                  onClick={() => navigate(ROUTES.INTEGRATIONS)}>
                  Integrations
                </Button>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Input className="w-[300px]" placeholder="Search cases...." />
            <Bell className="w-10 h-10 cursor-pointer hover:bg-gray-200 rounded-full p-2" />
            <Button
              onClick={() => {
                localStorage.removeItem("token");
                navigate(ROUTES.LOGIN);
              }}
            >
              Logout
            </Button>
          </div>
        </div>
      </div>
      <div className="px-8">
        <Outlet />
      </div>
      <Toaster />
    </div>
  );
};

const router = createBrowserRouter([
  {
    path: ROUTES.HOME,
    element: <Layout />,
    children: [
      {
        path: ROUTES.HOME,
        element: <Home />,
      },
    ],
    loader: protectedLoader,
  },
  {
    path: ROUTES.TRANSACTIONS,
    element: <Layout />,
    children: [
      {
        path: ROUTES.TRANSACTIONS,
        element: <Transactions />,
      },
    ],
    loader: protectedLoader,
  },
  {
    path: ROUTES.LOGIN,
    element: <Login />,
  },
  {
    path: ROUTES.RULES,
    element: <Layout />,
    children: [
      {
        path: ROUTES.RULES,
        element: <CreateRule />,
      },
    ],
    loader: protectedLoader,
  },
  // {
  //   path: ROUTES.CREATE_RULE,
  //   element: <Layout />,
  //   children: [
  //     {
  //       path: ROUTES.CREATE_RULE,
  //       element: <CreateRule />,
  //     },
  //   ],
  //   loader: protectedLoader,
  // },
  {
    path: ROUTES.TRANSACTIONS_DETAIL,
    element: <Layout />,
    children: [
      {
        path: ROUTES.TRANSACTIONS_DETAIL,
        element: <TransactionDetail />,
      },
    ],
    loader: protectedLoader,
  },
  {
    path: ROUTES.RULE_DETAIL,
    element: <Layout />,
    children: [
      {
        path: ROUTES.RULE_DETAIL,
        element: <RuleDetail />,
      },
    ],
  },
  {
    path: ROUTES.CASE_MANAGEMENT,
    element: <Layout />,
    children: [
      {
        path: ROUTES.CASE_MANAGEMENT,
        element: <CaseManagement />,
      },
    ],
    loader: protectedLoader,
  },
  {
    path: ROUTES.CASE_MANAGEMENT_DETAIL,
    element: <Layout />,
    children: [
      {
        path: ROUTES.CASE_MANAGEMENT_DETAIL,
        element: <CaseDetail />,
      },
    ],
    loader: protectedLoader,
  },
  {
    path: ROUTES.USER_MANAGEMENT,
    element: <Layout />,
    children: [
      {
        path: ROUTES.USER_MANAGEMENT,
        element: <UserManagement />,
      },
    ],
    loader: protectedLoader,
  },
  {
    path: ROUTES.VERIFICATIONS,
    element: <Layout />,
    children: [
      {
        path: ROUTES.VERIFICATIONS,
        element: <Verifications />,
      },
    ],
    loader: protectedLoader,
  },
  {
    path: ROUTES.INTEGRATIONS,
    element: <Layout />,
    children: [
      {
        path: ROUTES.INTEGRATIONS,
        element: <Integrations />,
      },
    ],
    loader: protectedLoader,
  },
]);

export default router;
