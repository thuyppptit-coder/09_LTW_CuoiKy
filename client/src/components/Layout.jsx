import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import useOwnerNotifications from "../hooks/useOwnerNotifications";
import Button from "./Button";
import {
    HomeIcon,
    DashboardIcon,
    BuildingIcon,
    RoomIcon,
    ContractIcon,
    GaugeIcon,
    InvoiceIcon,
    RepairIcon,
    ContactIcon,
    LoginIcon,
    RegisterIcon,
    SunIcon,
    MoonIcon,
    LogoutIcon,
    MenuIcon,
    CloseIcon,
} from "./Icons";

const OWNER_MENU = [
    { to: "/owner", label: "Tổng quan", icon: DashboardIcon, end: true },
    { to: "/owner/buildings", label: "Dãy trọ", icon: BuildingIcon },
    { to: "/owner/rooms", label: "Phòng", icon: RoomIcon },
    { to: "/owner/contracts", label: "Hợp đồng", icon: ContractIcon },
    { to: "/owner/readings", label: "Nhập chỉ số", icon: GaugeIcon },
    { to: "/owner/invoices", label: "Hóa đơn", icon: InvoiceIcon },
    { to: "/owner/repairs", label: "Sửa chữa", icon: RepairIcon, badgeKey: "repairs" },
    { to: "/owner/contacts", label: "Liên hệ", icon: ContactIcon, badgeKey: "contacts" },
];

const TENANT_MENU = [
    { to: "/tenant", label: "Phòng và hợp đồng", icon: RoomIcon, end: true },
    { to: "/rooms", label: "Phòng trống", icon: HomeIcon },
    { to: "/tenant/invoices", label: "Hóa đơn", icon: InvoiceIcon },
    { to: "/tenant/repairs", label: "Sửa chữa", icon: RepairIcon },
];

const guestLinkClass = ({ isActive }) =>
    `inline-flex min-h-10 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
        isActive
            ? "bg-ink text-white dark:bg-cream dark:text-ink"
            : "text-ink/80 hover:bg-black/5 hover:text-ink dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
    }`;

const sidebarLinkClass = ({ isActive }) =>
    `flex min-h-10 items-center gap-3 rounded-full px-4 py-2.5 text-sm transition-colors ${
        isActive
            ? "bg-cream font-semibold text-ink"
            : "text-white/75 hover:bg-white/10 hover:text-white"
    }`;

const getPageTitle = (pathname, role) => {
    const items = role === "owner" ? OWNER_MENU : TENANT_MENU;
    const exact = items.find((item) => item.to === pathname);
    if (exact) return exact.label;
    const prefix = items.find((item) => !item.end && pathname.startsWith(`${item.to}/`));
    if (prefix) return prefix.label;
    return role === "owner" ? "Khu vực chủ trọ" : "Khu vực người thuê";
};

const Layout = () => {
    const { user } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const { pathname } = useLocation();
    const [menuOpen, setMenuOpen] = useState(false);
    const ownerCounts = useOwnerNotifications(user?.role === "owner", pathname);
    const totalOwnerAlerts = ownerCounts.repairs + ownerCounts.contacts;

    const handleLogout = () => {
        localStorage.removeItem("token");
        window.history.replaceState(null, "", "/login");
        window.location.replace("/login");
    };

    if (!user) {
        return (
            <div className="min-h-screen overflow-x-clip bg-cream text-ink dark:bg-slate-950 dark:text-slate-100">
                <header className="sticky top-0 z-30 border-b border-black/5 bg-cream/90 backdrop-blur-xs dark:border-white/10 dark:bg-slate-950/90">
                    <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
                        <div className="flex items-center gap-2.5">
                            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-ink text-cream dark:bg-cream dark:text-ink">
                                <BuildingIcon className="h-5 w-5" />
                            </span>
                            <h1 className="text-lg font-bold tracking-tight">Quản lý nhà trọ</h1>
                        </div>

                        <nav aria-label="Điều hướng chính" className="flex flex-wrap items-center gap-1.5">
                            <NavLink to="/" end className={guestLinkClass}>
                                <HomeIcon className="h-4 w-4" />
                                <span>Trang chủ</span>
                            </NavLink>
                            <NavLink to="/login" className={guestLinkClass}>
                                <LoginIcon className="h-4 w-4" />
                                <span>Đăng nhập</span>
                            </NavLink>
                            <NavLink to="/register" className={guestLinkClass}>
                                <RegisterIcon className="h-4 w-4" />
                                <span>Đăng ký</span>
                            </NavLink>
                            <Button
                                variant="secondary"
                                onClick={toggleTheme}
                                aria-label="Đổi chế độ giao diện"
                                className="px-3.5"
                            >
                                {theme === "light" ? <MoonIcon className="h-4 w-4" /> : <SunIcon className="h-4 w-4" />}
                                <span>{theme === "light" ? "Tối" : "Sáng"}</span>
                            </Button>
                        </nav>
                    </div>
                </header>

                <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
                    <Outlet />
                </main>
            </div>
        );
    }

    const menuItems = user.role === "owner" ? OWNER_MENU : TENANT_MENU;
    const pageTitle = getPageTitle(pathname, user.role);
    const isOwnerDashboard = pathname === "/owner";

    const renderSidebarBody = (onNavigate) => (
        <div className="flex h-full flex-col justify-between p-4">
            <div>
                <div className="mb-6 flex items-center justify-between gap-2 px-2 pt-1">
                    <div className="flex items-center gap-2.5">
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-pastel-yellow text-ink">
                            <BuildingIcon className="h-5 w-5" />
                        </span>
                        <span className="text-base font-bold tracking-tight text-white">Quản lý nhà trọ</span>
                    </div>
                    {onNavigate && (
                        <button
                            type="button"
                            onClick={onNavigate}
                            aria-label="Đóng menu"
                            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
                        >
                            <CloseIcon className="h-5 w-5" />
                        </button>
                    )}
                </div>

                <nav aria-label="Menu điều hướng" className="space-y-1">
                    {menuItems.map(({ to, label, icon: Icon, end, badgeKey }) => {
                        const badgeCount = badgeKey ? ownerCounts[badgeKey] : 0;
                        return (
                            <NavLink
                                key={to}
                                to={to}
                                end={end}
                                onClick={onNavigate}
                                className={sidebarLinkClass}
                            >
                                <Icon className="h-5 w-5 shrink-0" />
                                <span className="flex-1 truncate">{label}</span>
                                {badgeCount > 0 && (
                                    <span
                                        aria-label={`${badgeCount} mới`}
                                        className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-bold leading-none text-white tabular-nums"
                                    >
                                        {badgeCount > 99 ? "99+" : badgeCount}
                                    </span>
                                )}
                            </NavLink>
                        );
                    })}
                </nav>
            </div>

            <div className="mt-6 space-y-2 border-t border-white/10 pt-4">
                <button
                    type="button"
                    onClick={toggleTheme}
                    aria-label="Đổi chế độ giao diện"
                    className="flex min-h-10 w-full cursor-pointer items-center gap-3 rounded-full px-4 py-2 text-sm text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                >
                    {theme === "light" ? <MoonIcon className="h-5 w-5 shrink-0" /> : <SunIcon className="h-5 w-5 shrink-0" />}
                    <span>{theme === "light" ? "Chế độ tối" : "Chế độ sáng"}</span>
                </button>
                <button
                    type="button"
                    onClick={handleLogout}
                    className="flex min-h-10 w-full cursor-pointer items-center gap-3 rounded-full px-4 py-2 text-sm text-rose-300 transition-colors hover:bg-rose-500/20 hover:text-rose-200"
                >
                    <LogoutIcon className="h-5 w-5 shrink-0" />
                    <span>Đăng xuất</span>
                </button>
            </div>
        </div>
    );

    return (
        <div
            className={`flex min-h-screen overflow-x-clip bg-cream text-ink dark:bg-slate-950 dark:text-slate-100 ${
                isOwnerDashboard ? "desktop-fit:h-dvh desktop-fit:overflow-hidden" : ""
            }`}
        >
            <aside className="hidden w-60 shrink-0 bg-ink text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
                {renderSidebarBody(undefined)}
            </aside>

            {menuOpen && (
                <div className="fixed inset-0 z-50 flex lg:hidden">
                    <div
                        className="fixed inset-0 bg-black/50"
                        onClick={() => setMenuOpen(false)}
                        aria-hidden="true"
                    />
                    <aside
                        aria-label="Menu di động"
                        className="relative z-10 flex h-full w-64 max-w-[82vw] flex-col bg-ink text-white shadow-xl"
                    >
                        {renderSidebarBody(() => setMenuOpen(false))}
                    </aside>
                </div>
            )}

            <div
                className={`flex min-w-0 flex-1 flex-col ${
                    isOwnerDashboard ? "desktop-fit:min-h-0 desktop-fit:overflow-hidden" : ""
                }`}
            >
                <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-black/5 bg-cream/90 px-4 py-2.5 backdrop-blur-xs lg:hidden dark:border-white/10 dark:bg-slate-950/90">
                    <button
                        type="button"
                        onClick={() => setMenuOpen(true)}
                        aria-label="Mở menu"
                        className="relative inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-ink transition-colors hover:bg-black/5 dark:text-slate-100 dark:hover:bg-white/10"
                    >
                        <MenuIcon className="h-5 w-5" />
                        {totalOwnerAlerts > 0 && (
                            <span
                                aria-label={`${totalOwnerAlerts} thông báo mới`}
                                className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-cream dark:ring-slate-950"
                            />
                        )}
                    </button>
                    <span className="truncate text-base font-bold tracking-tight">Quản lý nhà trọ</span>
                    <button
                        type="button"
                        onClick={toggleTheme}
                        aria-label="Đổi chế độ giao diện"
                        className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-ink transition-colors hover:bg-black/5 dark:text-slate-100 dark:hover:bg-white/10"
                    >
                        {theme === "light" ? <MoonIcon className="h-5 w-5" /> : <SunIcon className="h-5 w-5" />}
                    </button>
                </header>

                <main
                    className={`mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 ${
                        isOwnerDashboard
                            ? "desktop-fit:flex desktop-fit:min-h-0 desktop-fit:flex-col desktop-fit:overflow-hidden desktop-fit:py-4"
                            : "lg:py-8"
                    }`}
                >
                    <div
                        className={
                            isOwnerDashboard
                                ? "mb-4 flex flex-wrap items-baseline justify-between gap-2 desktop-fit:mb-3 desktop-fit:h-9 desktop-fit:shrink-0 desktop-fit:items-center"
                                : "mb-6"
                        }
                    >
                        {isOwnerDashboard ? (
                            <>
                                <h1 className="text-xl font-bold tracking-tight">{pageTitle}</h1>
                                <p className="text-sm opacity-70">Xin chào, {user.name}</p>
                            </>
                        ) : (
                            <>
                                <p className="text-sm opacity-70">Xin chào, {user.name}</p>
                                <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">{pageTitle}</h1>
                            </>
                        )}
                    </div>
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default Layout;
