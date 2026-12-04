import { Link, useLocation } from "react-router-dom";
import { Building2, Clock, Mail, MapPin, Phone } from "lucide-react";
import useFetch from "../hooks/useFetch";
import { scrollPageToTop } from "../utils/scroll";

const FOOTER_LINKS = [
    { to: "/", label: "Trang chủ" },
    { to: "/rooms", label: "Phòng trống" },
    { to: "/huong-dan", label: "Cách thuê phòng" },
    { to: "/lien-he", label: "Liên hệ" },
];

export default function GuestFooter() {
    const { pathname } = useLocation();
    const { data } = useFetch("/buildings/public");
    const owner = data?.data?.[0]?.ownerId;

    const phone = owner?.phone || "0900 000 001";
    const phoneDigits = phone.replace(/\D/g, "");
    const email = owner?.email || "owner@demo.com";

    const handleSameRouteClick = (to) => {
        if (pathname === to) scrollPageToTop(true);
    };

    return (
        <footer className="mt-10 w-full border-t border-black/10 bg-cream-card text-ink dark:border-white/10 dark:bg-slate-900 dark:text-slate-100">
            <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
                {/* Cột 1: Logo & mô tả ngắn */}
                <div className="space-y-3">
                    <Link
                        to="/"
                        onClick={() => handleSameRouteClick("/")}
                        className="inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                    >
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white shadow-xs dark:bg-emerald-500 dark:text-ink">
                            <Building2 className="h-5 w-5" />
                        </span>
                        <span className="text-lg font-bold tracking-tight">Quản lý nhà trọ</span>
                    </Link>
                    <p className="max-w-xs text-sm leading-relaxed text-ink/65 dark:text-slate-400">
                        Chuỗi nhà trọ chính chủ quanh Hà Nội — cho thuê trực tiếp không qua môi giới, minh bạch giá thuê và chi phí điện nước.
                    </p>
                </div>

                {/* Cột 2: Điều hướng */}
                <div className="space-y-3">
                    <h2 className="text-sm font-bold tracking-wide text-ink dark:text-white">Điều hướng</h2>
                    <nav aria-label="Điều hướng cuối trang" className="flex flex-col gap-2 text-sm text-ink/70 dark:text-slate-400">
                        {FOOTER_LINKS.map(({ to, label }) => (
                            <Link
                                key={to}
                                to={to}
                                onClick={() => handleSameRouteClick(to)}
                                className="w-fit rounded-md transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:hover:text-emerald-400"
                            >
                                {label}
                            </Link>
                        ))}
                    </nav>
                </div>

                {/* Cột 3: Thông tin liên hệ */}
                <div className="space-y-3">
                    <h2 className="text-sm font-bold tracking-wide text-ink dark:text-white">Liên hệ</h2>
                    <ul className="space-y-2.5 text-sm text-ink/70 dark:text-slate-400">
                        <li>
                            <a
                                href={`tel:${phoneDigits}`}
                                className="inline-flex items-center gap-2 rounded-md transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:hover:text-emerald-400"
                            >
                                <Phone className="h-4 w-4 shrink-0 text-brand dark:text-emerald-400" />
                                <span className="tabular-nums">{phone}</span>
                            </a>
                        </li>
                        <li>
                            <a
                                href={`mailto:${email}`}
                                className="inline-flex items-center gap-2 rounded-md transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:hover:text-emerald-400"
                            >
                                <Mail className="h-4 w-4 shrink-0 text-brand dark:text-emerald-400" />
                                <span>{email}</span>
                            </a>
                        </li>
                        <li className="flex items-start gap-2">
                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand dark:text-emerald-400" />
                            <span>12 Trần Phú, Hà Đông & các quận nội thành Hà Nội</span>
                        </li>
                        <li className="flex items-center gap-2">
                            <Clock className="h-4 w-4 shrink-0 text-brand dark:text-emerald-400" />
                            <span>Giờ làm việc: 8:00 – 21:00 (Thứ 2 – CN)</span>
                        </li>
                        <li className="pt-1">
                            <a
                                href={`https://zalo.me/${phoneDigits}`}
                                target="_blank"
                                rel="noreferrer"
                                aria-label="Nhắn Zalo trực tiếp"
                                title="Nhắn Zalo trực tiếp"
                                className="group inline-flex items-center gap-2.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                            >
                                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0068FF] text-[11px] font-extrabold tracking-tight text-white shadow-sm transition-transform group-hover:scale-105 group-hover:bg-[#0058d6]">
                                    Zalo
                                </span>
                                <span className="text-sm font-medium text-ink/80 transition-colors group-hover:text-brand dark:text-slate-300 dark:group-hover:text-emerald-400">
                                    Nhắn Zalo trực tiếp
                                </span>
                            </a>
                        </li>
                    </ul>
                </div>
            </div>

            {/* Hàng bản quyền cuối trang */}
            <div className="border-t border-black/10 dark:border-white/10">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-ink/60 sm:px-6 dark:text-slate-400">
                    <p>© 2026 Quản lý nhà trọ. All rights reserved.</p>
                </div>
            </div>
        </footer>
    );
}
