import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import useOwnerNotifications from "../hooks/useOwnerNotifications";
import useLocalStorage from "../hooks/useLocalStorage";
import DeleteAccountModal from "./DeleteAccountModal";
import GuestHeader from "./GuestHeader";
import GuestFooter from "./GuestFooter";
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
    SunIcon,
    MoonIcon,
    LogoutIcon,
    MenuIcon,
    CloseIcon,
    ChevronLeftIcon,
    UserIcon,
    LockIcon,
    TrashIcon,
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
    { to: "/", label: "Trang chủ", icon: HomeIcon, end: true },
    { to: "/tenant", label: "Phòng và hợp đồng", icon: RoomIcon, end: true },
    { to: "/tenant/invoices", label: "Hóa đơn", icon: InvoiceIcon },
    { to: "/tenant/repairs", label: "Sửa chữa", icon: RepairIcon },
];

const sidebarLinkClass = ({ isActive }) =>
    `flex min-h-10 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors ${
        isActive
            ? "bg-cream font-semibold text-ink"
            : "text-white/75 hover:bg-white/10 hover:text-white"
    }`;

const tenantSidebarLinkClass = ({ isActive }) =>
    `flex min-h-10 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors ${
        isActive
            ? "bg-brand-soft font-semibold text-brand dark:bg-emerald-500/20 dark:text-emerald-300"
            : "text-ink/75 hover:bg-cream-card hover:text-ink dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
    }`;

const getPageTitle = (pathname, role) => {
    if (pathname === "/account") return "Thông tin cá nhân";
    if (pathname === "/account/password") return "Đổi mật khẩu";
    const items = role === "owner" ? OWNER_MENU : TENANT_MENU;
    const exact = items.find((item) => item.to === pathname);
    if (exact) return exact.label;
    const prefix = items.find((item) => !item.end && pathname.startsWith(`${item.to}/`));
    if (prefix) return prefix.label;
    return role === "owner" ? "Khu vực chủ trọ" : "Khu vực người thuê";
};

const getInitials = (name = "") => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "U";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return parts
        .slice(0, 3)
        .map((part) => part[0])
        .join("")
        .toUpperCase();
};

const Layout = () => {
    const { user } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const { pathname } = useLocation();
    const [menuOpen, setMenuOpen] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useLocalStorage("sidebar-open", true);
    const [accountOpen, setAccountOpen] = useState(false);
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const accountMenuRef = useRef(null);
    const ownerCounts = useOwnerNotifications(user?.role === "owner", pathname);
    const totalOwnerAlerts = ownerCounts.repairs + ownerCounts.contacts;

    useEffect(() => {
        if (!accountOpen) return undefined;
        const handleClickOutside = (e) => {
            if (accountMenuRef.current && !accountMenuRef.current.contains(e.target)) {
                setAccountOpen(false);
            }
        };
        const handleEscape = (e) => {
            if (e.key === "Escape") setAccountOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleEscape);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleEscape);
        };
    }, [accountOpen]);

    const handleLogout = () => {
        localStorage.removeItem("token");
        window.history.replaceState(null, "", "/login");
        window.location.replace("/login");
    };

    const isAuthPage = pathname === "/login" || pathname === "/register";
    const isPublicPage =
        pathname === "/" ||
        pathname === "/rooms" ||
        pathname.startsWith("/rooms/") ||
        pathname.startsWith("/buildings/") ||
        pathname === "/huong-dan" ||
        pathname === "/lien-he" ||
        isAuthPage;

    if (!user || isPublicPage) {
        return (
            <div className="flex min-h-screen flex-col overflow-x-clip bg-cream text-ink dark:bg-slate-950 dark:text-slate-100">
                <GuestHeader
                    user={user}
                    theme={theme}
                    onToggleTheme={toggleTheme}
                    onLogout={handleLogout}
                />

                <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
                    <Outlet />
                </main>

                {!isAuthPage && <GuestFooter />}
            </div>
        );
    }

    const isTenant = user.role === "tenant";
    const menuItems = user.role === "owner" ? OWNER_MENU : TENANT_MENU;
    const pageTitle = getPageTitle(pathname, user.role);
    const isOwnerDashboard = pathname === "/owner";
    const initials = getInitials(user.name);
    const roleLabel = isTenant ? "Người thuê" : "Chủ trọ";

    const renderSidebarBody = (onNavigate) => (
        <div className="flex h-full flex-col p-4">
            <div className="mb-6 flex items-center justify-between gap-2 px-1 pt-1">
                <Link to="/" onClick={onNavigate} className="flex min-w-0 items-center gap-2.5">
                    <span
                        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            isTenant
                                ? "bg-brand text-white shadow-xs dark:bg-emerald-500 dark:text-ink"
                                : "bg-pastel-yellow text-ink"
                        }`}
                    >
                        <BuildingIcon className="h-5 w-5" />
                    </span>
                    <span
                        className={`truncate text-base font-bold tracking-tight ${
                            isTenant ? "text-ink dark:text-white" : "text-white"
                        }`}
                    >
                        Quản lý nhà trọ
                    </span>
                </Link>
                {onNavigate ? (
                    <button
                        type="button"
                        onClick={onNavigate}
                        aria-label="Đóng menu"
                        className={`inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl transition-colors lg:hidden ${
                            isTenant
                                ? "text-ink/70 hover:bg-cream-card hover:text-ink dark:text-slate-300 dark:hover:bg-slate-800"
                                : "text-white/80 hover:bg-white/10 hover:text-white"
                        }`}
                    >
                        <CloseIcon className="h-5 w-5" />
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={() => setSidebarOpen(false)}
                        aria-label="Ẩn thanh menu"
                        title="Ẩn thanh menu"
                        className={`hidden h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors lg:inline-flex ${
                            isTenant
                                ? "text-ink/60 hover:bg-cream-card hover:text-ink dark:text-slate-300 dark:hover:bg-slate-800"
                                : "text-white/70 hover:bg-white/10 hover:text-white"
                        }`}
                    >
                        <ChevronLeftIcon className="h-4 w-4" />
                    </button>
                )}
            </div>

            <nav aria-label="Menu điều hướng" className="flex-1 space-y-1 overflow-y-auto">
                {menuItems.map(({ to, label, icon: Icon, end, badgeKey }) => {
                    const badgeCount = badgeKey ? ownerCounts[badgeKey] : 0;
                    return (
                        <NavLink
                            key={to}
                            to={to}
                            end={end}
                            onClick={onNavigate}
                            className={isTenant ? tenantSidebarLinkClass : sidebarLinkClass}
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

            <div className={`mt-4 border-t pt-3 ${isTenant ? "border-black/10 dark:border-white/10" : "border-white/10"}`}>
                <Link
                    to="/"
                    onClick={onNavigate}
                    className={`flex min-h-10 items-center gap-3 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors ${
                        isTenant
                            ? "text-ink/70 hover:bg-cream-card hover:text-ink dark:text-slate-300 dark:hover:bg-slate-800"
                            : "text-white/70 hover:bg-white/10 hover:text-white"
                    }`}
                >
                    <HomeIcon className="h-4 w-4 shrink-0" />
                    <span>Xem trang khách</span>
                </Link>
            </div>
        </div>
    );

    return (
        <div
            className={`flex min-h-screen overflow-x-clip bg-cream text-ink dark:bg-slate-950 dark:text-slate-100 ${
                isOwnerDashboard ? "desktop-fit:h-dvh desktop-fit:overflow-hidden" : ""
            }`}
        >
            {sidebarOpen && (
                <aside
                    className={`hidden w-64 shrink-0 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col ${
                        isTenant
                            ? "border-r border-black/10 bg-white text-ink dark:border-white/10 dark:bg-slate-900 dark:text-slate-100"
                            : "bg-ink text-white dark:border-r dark:border-white/10"
                    }`}
                >
                    {renderSidebarBody(undefined)}
                </aside>
            )}

            {menuOpen && (
                <div className="fixed inset-0 z-50 flex lg:hidden">
                    <div
                        className="fixed inset-0 bg-black/50"
                        onClick={() => setMenuOpen(false)}
                        aria-hidden="true"
                    />
                    <aside
                        aria-label="Menu di động"
                        className={`relative z-10 flex h-full w-64 max-w-[82vw] flex-col shadow-xl ${
                            isTenant
                                ? "bg-white text-ink dark:bg-slate-900 dark:text-slate-100"
                                : "bg-ink text-white"
                        }`}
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
                <header className="sticky top-0 z-30 border-b border-black/5 bg-cream/95 px-4 py-2.5 backdrop-blur-xs sm:px-6 lg:px-8 dark:border-white/10 dark:bg-slate-950/95">
                    <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                            <button
                                type="button"
                                onClick={() => setMenuOpen(true)}
                                aria-label="Mở menu"
                                className="relative inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-ink transition-colors hover:bg-black/5 lg:hidden dark:text-slate-100 dark:hover:bg-white/10"
                            >
                                <MenuIcon className="h-5 w-5" />
                                {totalOwnerAlerts > 0 && (
                                    <span
                                        aria-label={`${totalOwnerAlerts} thông báo mới`}
                                        className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-cream dark:ring-slate-950"
                                    />
                                )}
                            </button>
                            <button
                                type="button"
                                onClick={() => setSidebarOpen((prev) => !prev)}
                                aria-label={sidebarOpen ? "Ẩn thanh menu" : "Hiện thanh menu"}
                                title={sidebarOpen ? "Ẩn thanh menu" : "Hiện thanh menu"}
                                className="relative hidden h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-black/10 bg-cream-card text-ink transition-colors hover:bg-black/5 lg:inline-flex dark:border-white/10 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-white/10"
                            >
                                <MenuIcon className="h-5 w-5" />
                                {!sidebarOpen && totalOwnerAlerts > 0 && (
                                    <span
                                        aria-label={`${totalOwnerAlerts} thông báo mới`}
                                        className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-cream dark:ring-slate-950"
                                    />
                                )}
                            </button>
                            <div className="min-w-0">
                                <h1 className="truncate text-base font-bold tracking-tight sm:text-lg">
                                    Xin chào, {user.name}
                                </h1>
                                <p className="truncate text-xs font-medium text-ink/60 dark:text-slate-400">
                                    {pageTitle}
                                </p>
                            </div>
                        </div>

                        <div ref={accountMenuRef} className="relative flex shrink-0 items-center gap-2 sm:gap-3">
                            <button
                                type="button"
                                onClick={toggleTheme}
                                aria-label="Đổi chế độ giao diện"
                                title={theme === "light" ? "Chuyển sang chế độ tối" : "Chuyển sang chế độ sáng"}
                                className="inline-flex cursor-pointer items-center gap-0.5 rounded-full border border-black/10 bg-cream-card p-1 transition-colors hover:border-black/20 dark:border-white/10 dark:bg-slate-900 dark:hover:border-white/20"
                            >
                                <span
                                    className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                                        theme === "light"
                                            ? "bg-white text-ink shadow-xs"
                                            : "text-slate-400"
                                    }`}
                                >
                                    <SunIcon className="h-4 w-4" />
                                </span>
                                <span
                                    className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                                        theme === "dark"
                                            ? "bg-slate-800 text-pastel-yellow shadow-xs"
                                            : "text-ink/45"
                                    }`}
                                >
                                    <MoonIcon className="h-4 w-4" />
                                </span>
                            </button>

                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setAccountOpen((prev) => !prev)}
                                    aria-label="Mở menu tài khoản"
                                    aria-expanded={accountOpen}
                                    className="flex cursor-pointer items-center gap-2.5 rounded-xl py-1 pl-2 pr-1 transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                                >
                                    <div className="hidden text-right sm:block">
                                        <p className="max-w-[140px] truncate text-sm font-semibold leading-tight">
                                            {user.name}
                                        </p>
                                        <p className="text-xs leading-tight opacity-65">{roleLabel}</p>
                                    </div>
                                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-black/10 bg-cream-card text-xs font-bold text-ink dark:border-white/15 dark:bg-slate-800 dark:text-slate-100">
                                        {initials}
                                    </span>
                                </button>

                                {accountOpen && (
                                    <div className="absolute right-0 mt-2 w-68 overflow-hidden rounded-xl border border-black/10 bg-white shadow-lg dark:border-white/10 dark:bg-slate-900">
                                        <div className="flex items-center gap-3 border-b border-black/5 px-4 py-3.5 dark:border-white/10">
                                            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream-card text-xs font-bold text-ink dark:bg-slate-800 dark:text-slate-100">
                                                {initials}
                                            </span>
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-bold">{user.name}</p>
                                                <p className="truncate text-xs opacity-65 tabular-nums">
                                                    {user.phone || user.email}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="p-1.5">
                                            <Link
                                                to="/account"
                                                onClick={() => setAccountOpen(false)}
                                                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-cream-card dark:hover:bg-slate-800"
                                            >
                                                <UserIcon className="h-4 w-4 opacity-70" />
                                                <span>Thông tin cá nhân</span>
                                            </Link>
                                            <Link
                                                to="/account/password"
                                                onClick={() => setAccountOpen(false)}
                                                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-cream-card dark:hover:bg-slate-800"
                                            >
                                                <LockIcon className="h-4 w-4 opacity-70" />
                                                <span>Đổi mật khẩu</span>
                                            </Link>
                                        </div>

                                        <div className="space-y-2 border-t border-black/5 p-2.5 dark:border-white/10">
                                            {user.role === "tenant" && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setAccountOpen(false);
                                                        setDeleteModalOpen(true);
                                                    }}
                                                    className="flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-50/70 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-400/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
                                                >
                                                    <TrashIcon className="h-4 w-4" />
                                                    <span>Xóa tài khoản</span>
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={handleLogout}
                                                className="flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-black/10 text-sm font-medium text-ink transition-colors hover:bg-cream-card dark:border-white/10 dark:text-slate-100 dark:hover:bg-slate-800"
                                            >
                                                <LogoutIcon className="h-4 w-4" />
                                                <span>Đăng xuất</span>
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </header>

                <main
                    className={`mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 ${
                        isOwnerDashboard
                            ? "desktop-fit:flex desktop-fit:min-h-0 desktop-fit:flex-col desktop-fit:overflow-hidden desktop-fit:py-4"
                            : "lg:py-6"
                    }`}
                >
                    <Outlet />
                </main>
            </div>

            <DeleteAccountModal open={deleteModalOpen} onClose={() => setDeleteModalOpen(false)} />
        </div>
    );
};

export default Layout;
