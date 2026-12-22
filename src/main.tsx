import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { isDemo } from "./store";
import { SessionProvider, RequireRole } from "./session";
import { Submit, Wall } from "./pages/Wall";
import Dashboard from "./pages/Dashboard";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Portal from "./pages/Portal";
import AdminLayout from "./pages/AdminLayout";
import OpenAdmin from "./pages/OpenAdmin";
import Clients from "./pages/Clients";
import ClientEdit from "./pages/ClientEdit";
import Services from "./pages/Services";
import SiteContent from "./pages/SiteContent";
import "./styles.css";

const Router = isDemo ? HashRouter : BrowserRouter;
const onSocialDomain = window.location.hostname === "social.aiphotobooth4u.com";
const onAdminDomain = window.location.hostname.startsWith("admin.");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Router>
      <SessionProvider>
        <Routes>
          <Route path="/" element={onSocialDomain ? <Wall /> : onAdminDomain ? <Navigate to="/admin" replace /> : <Home />} />
          <Route path="/activities" element={<Home />} />
          <Route path="/wall" element={<Wall />} />
          <Route path="/submit" element={<Submit />} />
          <Route path="/login" element={<Login />} />
          <Route path="/portal" element={<RequireRole role="client"><Portal /></RequireRole>} />
          <Route path="/admin" element={<RequireRole role="admin"><AdminLayout /></RequireRole>}>
            <Route index element={<Dashboard />} />
            <Route path="open/social" element={<Wall admin />} />
            <Route path="open/:key" element={<OpenAdmin />} />
            <Route path="clients" element={<Clients />} />
            <Route path="clients/:id" element={<ClientEdit />} />
            <Route path="links" element={<Services />} />
            <Route path="home-page" element={<SiteContent />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </SessionProvider>
    </Router>
  </StrictMode>,
);
