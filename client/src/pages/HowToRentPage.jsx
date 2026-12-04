import { Link } from "react-router-dom";
import {
    ArrowRight,
    BadgeCheck,
    CreditCard,
    FileText,
    IdCard,
    ReceiptText,
    ShieldCheck,
} from "lucide-react";
import heroImage from "../assets/hero.jpg";

// Cấu hình điều kiện thuê phòng (chỉ cần sửa ở đây)
const RENT_CONFIG = {
    depositNote: "cố định theo từng phòng",
    contractNote: "linh hoạt ngắn hoặc dài hạn theo thỏa thuận",
};

const COMMITMENTS = [
    { icon: ShieldCheck, text: "Thuê trực tiếp chính chủ." },
    { icon: BadgeCheck, text: "Không phí môi giới." },
    { icon: ReceiptText, text: "Giá và tiền cọc minh bạch." },
];

const PREPARE_ITEMS = [
    { icon: IdCard, text: "CCCD của bạn để đối chiếu làm hợp đồng." },
    { icon: CreditCard, text: `Tiền cọc ${RENT_CONFIG.depositNote}.` },
    { icon: FileText, text: `Hợp đồng ${RENT_CONFIG.contractNote}.` },
];

const STEPS = [
    {
        num: "01",
        title: "Chọn phòng",
        renderDesc: () =>
            "Lọc phòng trống theo khu vực, dãy trọ, khoảng giá và diện tích. Xem rõ ảnh, giá thuê, tiền cọc, đơn giá điện nước và phí dịch vụ trước khi quyết định.",
    },
    {
        num: "02",
        title: "Liên hệ & đi xem",
        renderDesc: () => (
            <>
                Gọi hoặc nhắn Zalo, hoặc để lại SĐT kèm khung giờ tiện nghe máy ở trang{" "}
                <Link
                    to="/lien-he"
                    className="font-semibold text-brand underline underline-offset-2 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:text-emerald-400"
                >
                    Liên hệ
                </Link>
                . Chúng tôi xác nhận lịch hẹn và gửi địa chỉ để bạn tới xem phòng miễn phí.
            </>
        ),
    },
    {
        num: "03",
        title: "Ký hợp đồng",
        renderDesc: () =>
            "Đối chiếu tình trạng phòng, tiền cọc và chỉ số điện nước ban đầu, rồi ký hợp đồng trực tiếp chính chủ, không qua môi giới.",
    },
];

const HowToRentPage = () => (
    <div className="scroll-mt-20 space-y-10 pt-2">
        {/* 1. Hero gọn */}
        <section className="rounded-3xl border border-black/10 bg-white p-6 shadow-xs sm:p-10 dark:border-white/10 dark:bg-slate-900">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
                <div className="space-y-5 lg:col-span-7">
                    <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-5xl dark:text-white">
                        Thuê phòng dễ dàng chỉ qua 3 bước.
                    </h1>
                    <p className="max-w-xl text-base leading-relaxed text-ink/75 dark:text-slate-300">
                        Từ lúc tìm phòng trống đến lúc ký hợp đồng, bạn luôn biết rõ giá, tiền cọc và chi phí hàng tháng.
                    </p>
                    <div className="pt-1">
                        <Link
                            to="/rooms"
                            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-amber-300 px-6 py-2.5 text-sm font-bold text-ink shadow-xs transition-colors hover:bg-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 dark:focus-visible:ring-emerald-400"
                        >
                            <span>Xem phòng đang trống</span>
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                    </div>
                </div>

                <div className="hidden lg:col-span-5 lg:block">
                    <img
                        src={heroImage}
                        alt="Không gian phòng trọ sạch đẹp, nhiều ánh sáng"
                        decoding="async"
                        className="h-60 w-full rounded-2xl object-cover shadow-xs"
                    />
                </div>
            </div>
        </section>

        {/* 2. Ba bước rõ ràng */}
        <section aria-labelledby="steps-heading" className="space-y-5">
            <h2 id="steps-heading" className="text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-white">
                Quy trình 3 bước đơn giản
            </h2>

            <ol className="grid gap-4 md:grid-cols-3 md:gap-5">
                {STEPS.map((step, index) => (
                    <li key={step.num} className="relative flex">
                        <article className="flex h-full w-full flex-col rounded-3xl border border-black/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-slate-900">
                            <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft text-sm font-bold text-brand tabular-nums dark:bg-emerald-500/20 dark:text-emerald-300">
                                {step.num}
                            </span>
                            <h3 className="mt-4 text-lg font-bold text-ink dark:text-slate-100">
                                {step.title}
                            </h3>
                            <p className="mt-2 text-sm leading-relaxed text-ink/75 dark:text-slate-300">
                                {step.renderDesc()}
                            </p>
                        </article>

                        {index < STEPS.length - 1 && (
                            <span
                                aria-hidden="true"
                                className="pointer-events-none absolute top-1/2 -right-3.5 z-10 hidden h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-black/10 bg-cream text-brand md:flex dark:border-white/15 dark:bg-slate-950 dark:text-emerald-400"
                            >
                                <ArrowRight className="h-3.5 w-3.5" />
                            </span>
                        )}
                    </li>
                ))}
            </ol>
        </section>

        {/* 3. Dải cam kết (nói 1 lần duy nhất) */}
        <section
            aria-label="Cam kết thuê phòng"
            className="rounded-2xl bg-brand-soft/65 px-5 py-4 dark:bg-emerald-950/35"
        >
            <ul className="grid gap-3 sm:grid-cols-3">
                {COMMITMENTS.map(({ icon: Icon, text }) => (
                    <li
                        key={text}
                        className="flex items-center justify-center gap-2.5 text-sm font-semibold text-brand dark:text-emerald-300"
                    >
                        <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                        <span>{text}</span>
                    </li>
                ))}
            </ul>
        </section>

        {/* 4. Cần chuẩn bị gì? */}
        <section
            aria-labelledby="prepare-heading"
            className="rounded-3xl border border-black/10 bg-white p-6 shadow-xs sm:p-7 dark:border-white/10 dark:bg-slate-900"
        >
            <h2 id="prepare-heading" className="text-xl font-bold tracking-tight text-ink dark:text-white">
                Cần chuẩn bị gì khi đi ký hợp đồng?
            </h2>
            <ul className="mt-4 grid gap-3.5 sm:grid-cols-3">
                {PREPARE_ITEMS.map(({ icon: Icon, text }) => (
                    <li
                        key={text}
                        className="flex h-full items-center gap-3 rounded-2xl bg-cream-card/75 p-4 text-sm leading-relaxed font-medium text-ink dark:bg-slate-800/70 dark:text-slate-200"
                    >
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-brand shadow-xs dark:bg-slate-900 dark:text-emerald-400">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span>{text}</span>
                    </li>
                ))}
            </ul>
        </section>

        {/* 5. CTA cuối trang */}
        <section className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-black/10 bg-cream-card/70 px-6 py-8 text-center dark:border-white/10 dark:bg-slate-900/70">
            <Link
                to="/rooms"
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-amber-300 px-6 py-2.5 text-sm font-bold text-ink shadow-xs transition-colors hover:bg-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 dark:focus-visible:ring-emerald-400"
            >
                <span>Xem phòng đang trống</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <p className="text-sm text-ink/75 dark:text-slate-300">
                Cần tư vấn?{" "}
                <Link
                    to="/lien-he"
                    className="font-semibold text-brand underline underline-offset-4 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:text-emerald-400"
                >
                    Liên hệ ngay
                </Link>
                .
            </p>
        </section>
    </div>
);

export default HowToRentPage;
