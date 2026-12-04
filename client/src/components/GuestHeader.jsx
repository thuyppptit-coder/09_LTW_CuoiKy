import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
    ArrowUpRight,
    Building2,
    KeyRound,
    LayoutDashboard,
    LogIn,
    LogOut,
    Menu,
    Moon,
    Sun,
    User,
    UserPlus,
    X,
} from "lucide-react";
import { scrollPageToTop } from "../utils/scroll";

// 3 mục điều hướng công khai (dùng thống nhất cho cả khách, người thuê và chủ trọ khi xem trang ngoài)
const PUBLIC_NAV_ITEMS = [
    { to: "/rooms", label: "Phòng trống" },
    { to: "/huong-dan", label: "Cách thuê phòng" },
    { to: "/lien-he", label: "Liên hệ" },
];

const getInitials = (name = "") => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "U";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

// Nút đổi sáng/tối chỉ icon tròn nhỏ
function ThemeToggle({ theme, onToggle }) {
    const isLight = theme === "light";
    return (
        <button
            type="button"
            onClick={onToggle}
            aria-label={isLight ? "Chuyển sang chế độ tối" : "Chuyển sang chế độ sáng"}
            title={isLight ? "Chế độ tối" : "Chế độ sáng"}
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-black/10 bg-white text-ink transition-colors hover:bg-cream-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:border-white/15 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 dark:focus-visible:ring-emerald-400"
        >
            {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4 text-amber-300" />}
        </button>
    );
}

// Danh sách link điều hướng (desktop hoặc mobile)
function NavLinks({ items, pathname, mobile = false, onNavigate }) {
    const handleClick = (to) => {
        if (pathname === to) scrollPageToTop(true);
        onNavigate?.();
    };

    return items.map(({ to, label, end }) => (
        <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => handleClick(to)}
            className={({ isActive }) =>
                mobile
                    ? `block rounded-xl px-3.5 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                          isActive
                              ? "bg-brand-soft font-semibold text-brand dark:bg-emerald-500/20 dark:text-emerald-300"
                              : "font-medium text-ink/80 hover:bg-cream-card dark:text-slate-200 dark:hover:bg-slate-800"
                      }`
                    : `inline-flex h-16 items-center border-b-2 text-sm whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 ${
                          isActive
                              ? "border-brand font-semibold text-brand dark:border-emerald-400 dark:text-emerald-400"
                              : "border-transparent font-normal text-ink/80 hover:text-brand dark:text-slate-300 dark:hover:text-emerald-300"
                      }`
            }
        >
            {label}
        </NavLink>
    ));
}

// Cụm Avatar + nút tinh tế quay về khu vực người thuê / chủ trọ
function AccountDropdown({ user, onLogout }) {
    const [open, setOpen] = useState(false);
    const ref = useRef(null);
    const isOwner = user.role === "owner";
    const dashboardPath = isOwner ? "/owner" : "/tenant";
    const dashboardLabel = isOwner ? "Trang chủ trọ" : "Trang người thuê";

    useEffect(() => {
        if (!open) return undefined;
        const onClickOut = (e) => {
            if (ref.current && !ref.current.contains(e.target)) setOpen(false);
        };
        const onEsc = (e) => {
            if (e.key === "Escape") setOpen(false);
        };
        document.addEventListener("mousedown", onClickOut);
        document.addEventListener("keydown", onEsc);
        return () => {
            document.removeEventListener("mousedown", onClickOut);
            document.removeEventListener("keydown", onEsc);
        };
    }, [open]);

    return (
        <div ref={ref} className="relative">
            <div className="inline-flex items-center rounded-full border border-black/10 bg-white p-1 shadow-xs dark:border-white/15 dark:bg-slate-900">
                <button
                    type="button"
                    onClick={() => setOpen((prev) => !prev)}
                    aria-label="Mở menu tài khoản"
                    aria-expanded={open}
                    title={`Tài khoản: ${user.name}`}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-brand text-xs font-bold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:bg-emerald-500 dark:text-ink"
                >
                    {getInitials(user.name)}
                </button>

                <span className="mx-1.5 hidden h-4 w-px bg-black/10 sm:inline-block dark:bg-white/15" aria-hidden="true" />

                <Link
                    to={dashboardPath}
                    className="hidden h-8 items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-brand transition-colors hover:bg-brand-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:inline-flex dark:text-emerald-300 dark:hover:bg-emerald-500/15"
                >
                    <span>{dashboardLabel}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
            </div>

            {open && (
                <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-black/10 bg-white shadow-xl dark:border-white/10 dark:bg-slate-900">
                    <div className="border-b border-black/5 px-4 py-3 dark:border-white/10">
                        <p className="truncate text-sm font-bold text-ink dark:text-white">{user.name}</p>
                        <p className="truncate text-xs text-ink/60 dark:text-slate-400">
                            {isOwner ? "Chủ trọ" : "Người thuê"}
                        </p>
                    </div>

                    <div className="p-1.5 text-sm">
                        <Link
                            to={dashboardPath}
                            onClick={() => setOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl bg-brand-soft/70 px-3 py-2 font-semibold text-brand transition-colors hover:bg-brand-soft dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
                        >
                            <LayoutDashboard className="h-4 w-4" />
                            <span>{isOwner ? "Vào khu vực chủ trọ" : "Về khu vực người thuê"}</span>
                        </Link>
                        <Link
                            to="/account"
                            onClick={() => setOpen(false)}
                            className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2 text-ink transition-colors hover:bg-cream-card dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            <User className="h-4 w-4 opacity-70" />
                            <span>Thông tin cá nhân</span>
                        </Link>
                        <Link
                            to="/account/password"
                            onClick={() => setOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-ink transition-colors hover:bg-cream-card dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            <KeyRound className="h-4 w-4 opacity-70" />
                            <span>Đổi mật khẩu</span>
                        </Link>
                    </div>

                    <div className="border-t border-black/5 p-1.5 dark:border-white/10">
                        <button
                            type="button"
                            onClick={() => {
                                setOpen(false);
                                onLogout();
                            }}
                            className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/15"
                        >
                            <LogOut className="h-4 w-4" />
                            <span>Đăng xuất</span>
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

const authLinkClass = ({ isActive }) =>
    `inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
        isActive
            ? "bg-ink text-white dark:bg-cream dark:text-ink"
            : "text-ink/80 hover:bg-black/5 hover:text-ink dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
    }`;

// Menu xổ xuống trên màn hình nhỏ (< 768px)
function MobileMenu({ open, items, pathname, user, onClose }) {
    if (!open) return null;
    return (
        <div className="border-t border-black/5 bg-white/95 px-4 py-3 backdrop-blur-md md:hidden dark:border-white/10 dark:bg-slate-950/95">
            <nav aria-label="Điều hướng di động" className="space-y-1">
                <NavLinks items={items} pathname={pathname} mobile onNavigate={onClose} />
                {!user && (
                    <NavLink
                        to="/register"
                        onClick={() => {
                            if (pathname === "/register") scrollPageToTop(true);
                            onClose();
                        }}
                        className={({ isActive }) =>
                            `mt-2 flex items-center gap-2 rounded-xl border border-black/10 px-3.5 py-2.5 text-sm font-medium transition-colors sm:hidden dark:border-white/10 ${
                                isActive
                                    ? "bg-ink text-white dark:bg-cream dark:text-ink"
                                    : "text-ink/85 hover:bg-cream-card dark:text-slate-200 dark:hover:bg-slate-800"
                            }`
                        }
                    >
                        <UserPlus className="h-4 w-4" />
                        <span>Đăng ký tài khoản</span>
                    </NavLink>
                )}
            </nav>
        </div>
    );
}

export default function GuestHeader({ user, theme, onToggleTheme, onLogout }) {
    const { pathname } = useLocation();
    // Lưu pathname lúc mở menu -> đổi route tự động đóng menu mà không cần useEffect
    const [openPath, setOpenPath] = useState(null);
    const mobileOpen = openPath === pathname;
    const navItems = PUBLIC_NAV_ITEMS;

    const closeMobile = () => setOpenPath(null);
    const toggleMobile = () => setOpenPath((prev) => (prev === pathname ? null : pathname));

    const handleLogoClick = () => {
        if (pathname === "/") scrollPageToTop(true);
        closeMobile();
    };

    return (
        <header className="sticky top-0 z-30 border-b border-black/10 bg-cream/85 backdrop-blur-md dark:border-white/10 dark:bg-slate-950/85">
            <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
                {/* Trái: Logo + Tên hệ thống */}
                <div className="flex items-center gap-8">
                    <Link
                        to="/"
                        onClick={handleLogoClick}
                        className="flex shrink-0 items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                    >
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white shadow-xs dark:bg-emerald-500 dark:text-ink">
                            <Building2 className="h-5 w-5" />
                        </span>
                        <span className="text-base font-bold tracking-tight text-ink sm:text-lg dark:text-white">
                            Quản lý nhà trọ
                        </span>
                    </Link>

                    {/* Giữa/sau logo: các mục điều hướng trên desktop (không icon) */}
                    <nav aria-label="Điều hướng chính" className="hidden items-center gap-7 md:flex">
                        <NavLinks items={navItems} pathname={pathname} />
                    </nav>
                </div>

                {/* Phải: Đổi sáng/tối + Đăng nhập (hoặc Avatar) + nút menu mobile */}
                <div className="flex items-center gap-2.5">
                    <ThemeToggle theme={theme} onToggle={onToggleTheme} />

                    {user ? (
                        <AccountDropdown user={user} onLogout={onLogout} />
                    ) : (
                        <div className="flex items-center gap-1">
                            <NavLink
                                to="/login"
                                onClick={() => {
                                    if (pathname === "/login") scrollPageToTop(true);
                                    closeMobile();
                                }}
                                className={authLinkClass}
                            >
                                <LogIn className="h-4 w-4" />
                                <span>Đăng nhập</span>
                            </NavLink>
                            <NavLink
                                to="/register"
                                onClick={() => {
                                    if (pathname === "/register") scrollPageToTop(true);
                                    closeMobile();
                                }}
                                className={({ isActive }) => `${authLinkClass({ isActive })} hidden sm:inline-flex`}
                            >
                                <UserPlus className="h-4 w-4" />
                                <span>Đăng ký</span>
                            </NavLink>
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={toggleMobile}
                        aria-label={mobileOpen ? "Đóng menu điều hướng" : "Mở menu điều hướng"}
                        aria-expanded={mobileOpen}
                        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-black/10 text-ink transition-colors hover:bg-cream-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand md:hidden dark:border-white/15 dark:text-slate-100 dark:hover:bg-slate-800"
                    >
                        {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                    </button>
                </div>
            </div>

            <MobileMenu
                open={mobileOpen}
                items={navItems}
                pathname={pathname}
                user={user}
                onClose={closeMobile}
            />
        </header>
    );
}
