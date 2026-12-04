import { Link } from "react-router-dom";
import heroImage from "../assets/hero.png";
import { ArrowRightIcon, CheckIcon } from "../components/Icons";

const STEPS = [
    {
        num: "01",
        title: "Chọn phòng phù hợp",
        desc: "Lọc phòng đang trống theo khu vực, dãy trọ, khoảng giá và diện tích phù hợp nhu cầu của bạn.",
    },
    {
        num: "02",
        title: "Xem rõ chi phí",
        desc: "Kiểm tra ảnh, tiền phòng hàng tháng, tiền cọc, đơn giá điện nước và phí dịch vụ trước khi quyết định.",
    },
    {
        num: "03",
        title: "Chọn giờ & gửi liên hệ",
        desc: "Gọi hoặc nhắn Zalo trực tiếp cho chủ trọ, hoặc để lại SĐT kèm khung giờ tiện nghe máy ở trang Liên hệ.",
    },
    {
        num: "04",
        title: "Xác nhận và đi xem",
        desc: "Chủ trọ kiểm tra tình trạng phòng còn trống, xác nhận lịch hẹn và gửi địa chỉ cụ thể để bạn tới xem.",
    },
    {
        num: "05",
        title: "Rõ rồi mới ký thuê",
        desc: "Đối chiếu tình trạng phòng, tiền cọc, chỉ số điện nước ban đầu và ký hợp đồng minh bạch.",
    },
];

const CHECK_POINTS = [
    "Tìm phòng miễn phí",
    "Xác nhận trước khi đi",
    "Minh bạch giá & tiền cọc",
];

const HowToRentPage = () => (
    <div className="space-y-12">
        <section className="rounded-3xl border border-black/5 bg-gradient-to-br from-white via-cream to-brand-soft/75 p-6 shadow-xs sm:p-10 dark:border-white/10 dark:from-slate-900 dark:via-slate-950 dark:to-emerald-950/35">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
                <div className="space-y-5 lg:col-span-7">
                    <p className="text-xs font-semibold uppercase tracking-wider text-brand dark:text-emerald-400">
                        Cách thuê phòng
                    </p>
                    <h2 className="text-4xl font-extrabold tracking-tight text-ink sm:text-5xl dark:text-white">
                        Thuê phòng dễ dàng chỉ qua vài bước.
                    </h2>
                    <p className="max-w-xl text-base leading-relaxed text-ink/75 dark:text-slate-300">
                        Năm bước rõ ràng để bạn chủ động từ lúc tìm phòng trống, kiểm tra chi phí đến lúc hẹn xem và ký hợp đồng.
                    </p>
                    <ul className="flex flex-wrap gap-3">
                        {CHECK_POINTS.map((point) => (
                            <li
                                key={point}
                                className="inline-flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-xs font-semibold text-ink shadow-xs dark:bg-slate-900 dark:text-slate-200"
                            >
                                <CheckIcon className="h-4 w-4 text-brand dark:text-emerald-400" />
                                <span>{point}</span>
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="lg:col-span-5">
                    <div className="overflow-hidden rounded-3xl border border-black/10 bg-[#102e20] text-white shadow-md dark:border-white/10 dark:bg-slate-900">
                        <img
                            src={heroImage}
                            alt="Minh họa xem phòng"
                            className="h-44 w-full object-cover opacity-90"
                        />
                        <div className="space-y-4 p-6">
                            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                                Trước khi bạn đi
                            </p>
                            <p className="text-sm leading-relaxed text-emerald-100/85">
                                Hệ thống giúp bạn kiểm tra trước 3 thông tin quan trọng để không mất công di chuyển:
                            </p>
                            <ul className="space-y-1.5 text-sm font-medium text-white">
                                <li>• Tình trạng phòng còn trống thực tế</li>
                                <li>• Giá thuê, tiền cọc, điện nước hàng tháng</li>
                                <li>• Thời gian hẹn xem & địa chỉ dãy trọ</li>
                            </ul>
                            <Link
                                to="/rooms"
                                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-full bg-amber-300 px-5 py-2 text-sm font-bold text-ink transition-colors hover:bg-amber-200"
                            >
                                <span>Xem phòng đang trống</span>
                                <ArrowRightIcon className="h-4 w-4" />
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <section className="space-y-6">
            <div>
                <h3 className="text-2xl font-bold tracking-tight sm:text-3xl">
                    5 bước để bạn luôn chủ động.
                </h3>
                <p className="mt-1.5 text-sm text-ink/70 dark:text-slate-300">
                    Mỗi bước tập trung vào một thông tin cần kiểm tra rõ trước khi chuyển vào ở.
                </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {STEPS.map((step) => (
                    <article
                        key={step.num}
                        className="flex flex-col rounded-3xl border border-black/10 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-slate-900"
                    >
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand-soft text-sm font-bold text-brand tabular-nums dark:bg-emerald-500/20 dark:text-emerald-300">
                            {step.num}
                        </span>
                        <h4 className="mt-4 text-base font-bold text-ink dark:text-slate-100">
                            {step.title}
                        </h4>
                        <p className="mt-2 text-xs leading-relaxed text-ink/70 dark:text-slate-400">
                            {step.desc}
                        </p>
                    </article>
                ))}
            </div>
        </section>
    </div>
);

export default HowToRentPage;
