import { NavLink, Outlet } from "react-router-dom";

const subLink = ({ isActive }) =>
    `px-3 py-1 rounded ${isActive ? "bg-blue-600 text-white" : "hover:bg-gray-200 dark:hover:bg-gray-700"}`;

const OwnerArea = () => (
    <section>
        <h2 className="mb-4 text-2xl font-bold">Khu vực chủ trọ</h2>
        <nav className="mb-4 flex flex-wrap gap-1">
            <NavLink to="/owner" end className={subLink}>Tổng quan</NavLink>
            <NavLink to="/owner/repairs" className={subLink}>Sửa chữa</NavLink>
            <NavLink to="/owner/buildings" className={subLink}>Dãy trọ</NavLink>
            <NavLink to="/owner/rooms" className={subLink}>Phòng</NavLink>
            <NavLink to="/owner/contracts" className={subLink}>Hợp đồng</NavLink>
            <NavLink to="/owner/contacts" className={subLink}>Liên hệ</NavLink>
            <NavLink to="/owner/invoices" className={subLink}>Hóa đơn</NavLink>
            <NavLink to="/owner/readings" className={subLink}>Nhập chỉ số</NavLink>
        </nav>
        <Outlet />
    </section>
);

export default OwnerArea;