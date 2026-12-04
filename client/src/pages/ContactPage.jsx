import { Link } from "react-router-dom";
import useFetch from "../hooks/useFetch";
import ContactForm from "../components/ContactForm";
import {
    ArrowRightIcon,
    ClockIcon,
    ContactIcon,
    MapPinIcon,
    PhoneIcon,
} from "../components/Icons";

const ContactPage = () => {
    const { data } = useFetch("/buildings/public");
    const buildings = data?.data ?? [];
    const owner = buildings[0]?.ownerId;
    const phoneDigits = owner?.phone ? owner.phone.replace(/\D/g, "") : "";

    return (
        <div className="space-y-8">
            <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-brand dark:text-emerald-400">
                    Liên hệ & Hẹn xem phòng
                </p>
                <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
                    Liên hệ trực tiếp chính chủ
                </h1>
                <p className="mt-1.5 text-sm text-ink/70 dark:text-slate-300">
                    Toàn bộ các dãy trọ đều do chúng tôi trực tiếp quản lý. Bạn có thể gọi điện, nhắn Zalo hoặc để lại SĐT kèm khung giờ tiện nghe máy.
                </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
                <section className="space-y-5 lg:col-span-5">
                    <div className="rounded-3xl bg-[#102e20] p-6 text-white shadow-sm dark:bg-slate-900">
                        <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-emerald-300">
                            <PhoneIcon className="h-5 w-5" />
                        </span>
                        <h2 className="mt-4 text-xl font-bold">Gọi điện hoặc nhắn Zalo</h2>
                        <p className="mt-1 text-sm text-emerald-100/80">
                            Chủ động gọi hoặc nhắn Zalo trực tiếp cho chúng tôi để được gửi định vị và giữ lịch xem phòng miễn phí.
                        </p>

                        <div className="mt-5 space-y-2.5 text-sm">
                            {owner?.name && (
                                <p className="font-semibold text-white">Quản lý trực tiếp: {owner.name}</p>
                            )}
                            {owner?.email && (
                                <p className="text-emerald-100/85">
                                    Email:{" "}
                                    <a href={`mailto:${owner.email}`} className="underline underline-offset-2 hover:text-white">
                                        {owner.email}
                                    </a>
                                </p>
                            )}
                            <p className="flex items-center gap-2 text-emerald-100/85">
                                <ClockIcon className="h-4 w-4 shrink-0 text-emerald-300" />
                                <span>Hỗ trợ xem phòng: 8h00 – 21h00 hàng ngày</span>
                            </p>
                        </div>

                        <div className="mt-6 flex flex-wrap gap-2.5">
                            {owner?.phone && (
                                <a
                                    href={`tel:${owner.phone}`}
                                    className="inline-flex min-h-10 items-center gap-2 rounded-full bg-amber-300 px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-amber-200"
                                >
                                    <PhoneIcon className="h-4 w-4" />
                                    <span className="tabular-nums">Gọi {owner.phone}</span>
                                </a>
                            )}
                            {phoneDigits && (
                                <a
                                    href={`https://zalo.me/${phoneDigits}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex min-h-10 items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/25"
                                >
                                    <span>Nhắn Zalo ngay</span>
                                    <ArrowRightIcon className="h-4 w-4" />
                                </a>
                            )}
                        </div>
                    </div>

                    {buildings.length > 0 && (
                        <div className="rounded-3xl border border-black/10 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-slate-900">
                            <h3 className="text-sm font-bold uppercase tracking-wide text-ink/75 dark:text-slate-300">
                                Hệ thống {buildings.length} dãy trọ của chúng tôi
                            </h3>
                            <ul className="mt-3 space-y-3">
                                {buildings.map((building) => (
                                    <li key={building._id} className="flex items-start justify-between gap-3 border-b border-black/5 pb-3 last:border-b-0 last:pb-0 dark:border-white/10">
                                        <div className="flex items-start gap-2 text-xs">
                                            <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand dark:text-emerald-400" />
                                            <div>
                                                <p className="font-semibold text-ink dark:text-slate-100">{building.name}</p>
                                                <p className="text-ink/70 dark:text-slate-400">{building.address}</p>
                                            </div>
                                        </div>
                                        <Link
                                            to={`/buildings/${building._id}`}
                                            className="shrink-0 text-xs font-semibold text-brand hover:underline dark:text-emerald-400"
                                        >
                                            Xem dãy trọ
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </section>

                <section className="rounded-3xl border border-black/10 bg-white p-6 shadow-xs sm:p-8 lg:col-span-7 dark:border-white/10 dark:bg-slate-900">
                    <div className="mb-5 flex items-start gap-3.5">
                        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand dark:bg-emerald-500/20 dark:text-emerald-300">
                            <ContactIcon className="h-5 w-5" />
                        </span>
                        <div>
                            <h2 className="text-xl font-bold">Để lại thông tin hẹn xem phòng</h2>
                            <p className="mt-1 text-sm text-ink/70 dark:text-slate-300">
                                Điền biểu mẫu dưới đây — chúng tôi sẽ nhận thông báo ngay và liên hệ xác nhận đúng khung giờ bạn chọn.
                            </p>
                        </div>
                    </div>
                    <ContactForm />
                </section>
            </div>
        </div>
    );
};

export default ContactPage;
