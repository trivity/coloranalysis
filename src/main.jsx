import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { LanguageProvider } from "./lib/i18n.jsx";
import Landing from "./landing/Landing.jsx";
import App from "./App.jsx";
import Account from "./pages/Account.jsx";
import Share from "./pages/Share.jsx";
import AdminApp from "./admin/AdminApp.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <LanguageProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/scan" element={<App />} />
          <Route path="/account" element={<Account />} />
          <Route path="/r/:shareId" element={<Share />} />
          <Route path="/admin/*" element={<AdminApp />} />
        </Routes>
      </BrowserRouter>
    </LanguageProvider>
  </StrictMode>
);
