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
import TrackApplication from "./pages/TrackApplication.jsx";
import Registration from "./pages/Registration.jsx";
import Leadership from "./pages/modules/Leadership.jsx";
import Volunteers from "./pages/modules/Volunteers.jsx";
import Campaigns from "./pages/modules/Campaigns.jsx";
import Elections from "./pages/modules/Elections.jsx";
import InternalElections from "./pages/modules/InternalElections.jsx";
import VoterDatabase from "./pages/modules/VoterDatabase.jsx";
import Events from "./pages/modules/Events.jsx";
import Communication from "./pages/modules/Communication.jsx";
import Complaints from "./pages/modules/Complaints.jsx";
import Surveys from "./pages/modules/Surveys.jsx";
import Meetings from "./pages/modules/Meetings.jsx";
import Media from "./pages/modules/Media.jsx";
import Finance from "./pages/modules/Finance.jsx";
import Donations from "./pages/modules/Donations.jsx";
import Assets from "./pages/modules/Assets.jsx";
import Documents from "./pages/modules/Documents.jsx";
import Tasks from "./pages/modules/Tasks.jsx";
import Training from "./pages/modules/Training.jsx";
import Analytics from "./pages/modules/Analytics.jsx";
import Reports from "./pages/modules/Reports.jsx";
import Marketplace from "./pages/modules/Marketplace.jsx";
import { MODULES } from "./data/modules.js";

const CUSTOM = {
  dashboard: <Dashboard />,
  committees: <Committees />,
  wings: <Wings />,
  members: <Members />,
<<<<<<< HEAD
  fees: <Fees />,
  donations: <Donations />,
=======
  leadership: <Leadership />,
  volunteers: <Volunteers />,
  campaigns: <Campaigns />,
  elections: <Elections />,
  "internal-elections": <InternalElections />,
  voters: <VoterDatabase />,
  events: <Events />,
  communication: <Communication />,
  complaints: <Complaints />,
  surveys: <Surveys />,
  meetings: <Meetings />,
  media: <Media />,
  finance: <Finance />,
  donations: <Donations />,
  assets: <Assets />,
  documents: <Documents />,
  tasks: <Tasks />,
  training: <Training />,
  analytics: <Analytics />,
  reports: <Reports />,
  marketplace: <Marketplace />,
>>>>>>> 4279b1af1c3f1080bd8607165dfaaea1156e63b7
};

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/register/track" element={<TrackApplication />} />
      <Route element={<AppShell />}>
        <Route path="/members/registration" element={<Registration />} />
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
