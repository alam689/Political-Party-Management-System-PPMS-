import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar.jsx";
import Topbar from "./Topbar.jsx";
import AiAssistant from "./AiAssistant.jsx";

export default function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div className={`app-shell ${collapsed ? "collapsed" : ""}`}>
      <Sidebar />
      <div className="content-col">
        <Topbar onToggleSidebar={() => setCollapsed((c) => !c)} />
        <main className="page">
          <div className="page-inner">
            <Outlet />
          </div>
        </main>
      </div>
      <AiAssistant />
    </div>
  );
}
