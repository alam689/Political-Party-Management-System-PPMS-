import { Routes, Route, Navigate } from "react-router-dom";
import AppShell from "./components/AppShell.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import ModuleHome from "./pages/ModuleHome.jsx";
import Committees from "./pages/Committees.jsx";
import Wings from "./pages/Wings.jsx";
import Members from "./pages/Members.jsx";
import Fees from "./pages/Fees.jsx";
import Donations from "./pages/Donations.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import { MODULES } from "./data/modules.js";

const CUSTOM = {
  dashboard: <Dashboard />,
  committees: <Committees />,
  wings: <Wings />,
  members: <Members />,
  fees: <Fees />,
  donations: <Donations />,
};

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<AppShell />}>
        {MODULES.map((m) => (
          <Route
            key={m.key}
            path={m.route}
            element={m.custom ? CUSTOM[m.custom] || CUSTOM[m.key] : <ModuleHome module={m} />}
          />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
