import { Link } from "react-router-dom";
import useFetch from "../hooks/useFetch";
import { BuildingIcon, PhoneIcon, ContactIcon, ArrowRightIcon } from "./Icons";

const GuestFooter = () => {
    const { data } = useFetch("/buildings/public");
    const buildings = data?.data ?? [];
    const owner = buildings[0]?.ownerId;
    const phoneDigits = owner?.phone ? owner.phone.replace(/\D/g, "") : "";

    return (
        <footer className="mt-6 w-full border-t border-black/5 bg-[#102e20] text-white dark:border-white/10 dark:bg-slate-900">
            <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:items-center">
                <div className="space-y-3 lg:col-span-5">
                    <div className="flex items-center gap-2.5">
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10 text-emerald-300">
                            <BuildingIcon className="h-5 w-5" />
                        </span>
                        <span className="text-xl font-bold tracking-tight">Quản lý nhà trọ</span>
                    </div>
                    <p className="text-sm leading-relaxed text-emerald-100/80">
                        Xem phòng trống cập nhật trực tiếp, rõ ràng giá thuê, tiền cọc và chi phí điện nước trước khi đến xem thực tế.
                    </p>
                </div>

                <div className="rounded-2xl bg-white/95 p-5 text-ink dark:bg-slate-800 dark:text-slate-100 lg:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-brand dark:text-emerald-400">
                                Hỗ trợ xem phòng
                            </p>
                            <h3 className="mt-1 text-lg font-bold">
                                Cần tư vấn hoặc hẹn giờ xem phòng?
                            </h3>
                            <p className="mt-0.5 text-sm opacity-75">
                                {owner?.name ? `Liên hệ trực tiếp ${owner.name}` : "Gọi điện, nhắn Zalo hoặc gửi lời nhắn cho chủ trọ."}
                                {owner?.email ? ` · ${owner.email}` : ""}
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            {owner?.phone && (
                                <a
                                    href={`tel:${owner.phone}`}
                                    className="inline-flex min-h-10 items-center gap-2 rounded-full bg-amber-200 px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-amber-300"
                                >
                                    <PhoneIcon className="h-4 w-4" />
                                    <span className="tabular-nums">{owner.phone}</span>
                                </a>
                            )}
                            {phoneDigits ? (
                                <a
                                    href={`https://zalo.me/${phoneDigits}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex min-h-10 items-center gap-2 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-hover"
                                >
                                    <span>Nhắn Zalo</span>
                                    <ArrowRightIcon className="h-4 w-4" />
                                </a>
                            ) : (
                                <Link
                                    to="/lien-he"
                                    className="inline-flex min-h-10 items-center gap-2 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-hover"
                                >
                                    <ContactIcon className="h-4 w-4" />
                                    <span>Gửi liên hệ</span>
                                </Link>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="border-t border-white/10">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 text-xs text-emerald-100/75 sm:px-6">
                    <p>© {new Date().getFullYear()} Hệ thống Quản lý Nhà trọ</p>
                    <nav aria-label="Liên kết nhanh" className="flex flex-wrap gap-5">
                        <Link to="/" className="hover:text-white">Trang chủ</Link>
                        <Link to="/rooms" className="hover:text-white">Tìm phòng trống</Link>
                        <Link to="/huong-dan" className="hover:text-white">Cách thuê phòng</Link>
                        <Link to="/lien-he" className="hover:text-white">Liên hệ</Link>
                    </nav>
                </div>
            </div>
        </footer>
    );
};

export default GuestFooter;
