import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./index.css";
import App from "./App";
import Landing from "./pages/Landing";
import MerchantRegistration from "./pages/MerchantRegistration";
import TransactionMonitor from "./pages/TransactionMonitor";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<App />}>
          <Route path="/" element={<Landing />} />
          <Route path="/merchant-registration" element={<MerchantRegistration />} />
          <Route path="/transactions" element={<TransactionMonitor />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>
);
