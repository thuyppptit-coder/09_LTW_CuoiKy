import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import GuestRoomsPage from "./pages/GuestRoomsPage";
import BuildingDetailPage from "./pages/BuildingDetailPage";
import HowToRentPage from "./pages/HowToRentPage";
import ContactPage from "./pages/ContactPage";
import Login from "./pages/Login";
import Register from "./pages/Register";
import { ProfilePage, ChangePasswordPage } from "./pages/Account";
import OwnerArea from "./pages/OwnerArea";
import TenantArea from "./pages/TenantArea";
import NotFound from "./pages/NotFound";
import TenantRepairs from "./pages/tenant/Repairs";
import OwnerRepairs from "./pages/owner/Repairs";
import TenantOverview from "./pages/tenant/Overview";
import TenantInvoices from "./pages/tenant/Invoices";
import TenantInvoiceDetail from "./pages/tenant/InvoiceDetail";
import TenantActivityHistory from "./pages/tenant/ActivityHistory";
import TenantNotifications from "./pages/tenant/Notifications";
import RoomDetail from "./pages/RoomDetail";
import OwnerBuildings from "./pages/owner/Buildings";
import OwnerRooms from "./pages/owner/Rooms";
import OwnerContacts from "./pages/owner/Contacts";
import OwnerContractsPage from "./pages/OwnerContractsPage";
import OwnerInvoices from "./pages/owner/Invoices";
import OwnerDashboard from "./pages/owner/Dashboard";
import OwnerReadings from "./pages/owner/Readings";

const App = () => (
  <Routes>
    <Route element={<Layout />}>
      {/* Công khai */}
      <Route index element={<Home />} />
      <Route path="login" element={<Login />} />
      <Route path="register" element={<Register />} />
      <Route path="rooms" element={<GuestRoomsPage />} />
      <Route path="buildings/:id" element={<BuildingDetailPage />} />
      <Route path="rooms/:id" element={<RoomDetail />} />
      <Route path="huong-dan" element={<HowToRentPage />} />
      <Route path="lien-he" element={<ContactPage />} />

      {/* Chỉ chủ trọ */}
      <Route element={<ProtectedRoute roles={["owner"]} />}>
        <Route path="owner" element={<OwnerArea />}>
          <Route index element={<OwnerDashboard />} />
          <Route path="repairs" element={<OwnerRepairs />} />
          <Route path="buildings" element={<OwnerBuildings />} />
          <Route path="buildings/:buildingId" element={<OwnerBuildings />} />
          <Route path="rooms" element={<OwnerRooms />} />
          <Route path="rooms/:id" element={<RoomDetail />} />
          <Route path="contacts" element={<OwnerContacts />} />
          <Route path="contracts" element={<OwnerContractsPage />} />
          <Route path="invoices" element={<OwnerInvoices />} />
          <Route path="readings" element={<OwnerReadings />} />
        </Route>
      </Route>

      {/* Chỉ người thuê */}
      <Route element={<ProtectedRoute roles={["tenant"]} />}>
        <Route path="tenant" element={<TenantArea />}>
          <Route index element={<TenantOverview />} />
          <Route path="invoices" element={<TenantInvoices />} />
          <Route path="invoices/:id" element={<TenantInvoiceDetail />} />
          <Route path="repairs" element={<TenantRepairs />} />
          <Route path="activity" element={<TenantActivityHistory />} />
          <Route path="notifications" element={<TenantNotifications />} />
        </Route>
      </Route>

      {/* Quản lý tài khoản cá nhân (cả chủ trọ & người thuê) */}
      <Route element={<ProtectedRoute />}>
        <Route path="account" element={<ProfilePage />} />
        <Route path="account/password" element={<ChangePasswordPage />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Route>
  </Routes>
);

export default App;