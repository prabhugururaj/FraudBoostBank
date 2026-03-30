import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { Shield, Building2, CreditCard, Home } from "lucide-react";

export default function App() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const navItems = [
    { path: "/", label: "Home", icon: Home },
    { path: "/merchant-registration", label: "Merchant Registration", icon: Building2 },
    { path: "/transactions", label: "Transaction Monitor", icon: CreditCard },
  ];

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      {/* Header */}
      <header className="bg-[#0c2340] text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div
            className="flex items-center gap-3 cursor-pointer"
            onClick={() => navigate("/")}
          >
            <div className="w-9 h-9 bg-[#c8a951] rounded-lg flex items-center justify-center">
              <Building2 className="w-5 h-5 text-[#0c2340]" />
            </div>
            <div>
              <div className="text-lg font-bold leading-tight tracking-wide">
                MYBank
              </div>
              <div className="text-[10px] text-[#c8a951] font-medium -mt-0.5 tracking-widest">
                DIGITAL BANKING
              </div>
            </div>
          </div>

          <nav className="flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.path;
              return (
                <button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                    active
                      ? "bg-white/15 text-[#c8a951]"
                      : "text-white/70 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-white/10 rounded-full px-3 py-1.5">
              <Shield className="w-4 h-4 text-[#c8a951]" />
              <span className="text-xs font-medium">
                Powered by <span className="text-[#c8a951] font-bold">Fraud Sentinel</span>
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}
