import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "../models/User.js";
import Building from "../models/Building.js";
import Room from "../models/Room.js";
import Contract from "../models/Contract.js";
import Contact from "../models/Contact.js";
import RepairRequest from "../models/RepairRequest.js";
import { BUILDING_IMAGES, ROOM_IMAGES } from "./defaultImages.js";
import { access } from "node:fs/promises";

dotenv.config();

const getOrCreateUser = async (values) => {
    let user = await User.findOne({ email: values.email });
    if (!user) user = await User.create(values);
    return user;
};

const seedUsers = async () => {
    const [owner, tenant1, tenant2] = await Promise.all([
        getOrCreateUser({ name: "Chủ trọ", email: "owner@demo.com", password: "123456", phone: "0900000001", role: "owner" }),
        getOrCreateUser({ name: "Người thuê Demo 1", email: "tenant1@demo.com", password: "123456", phone: "0900000002", role: "tenant" }),
        getOrCreateUser({ name: "Người thuê Demo 2", email: "tenant2@demo.com", password: "123456", phone: "0900000003", role: "tenant" }),
    ]);
    if (owner.name === "Chủ trọ Demo") {
        owner.name = "Chủ trọ";
        await owner.save();
    }
    console.log("Đã seed users");
    return { owner, tenant1, tenant2 };
};

const log = (msg) => console.log(`  ${msg}`);

const BUILDING_FIXTURES = [
    {
        key: "haDong",
        legacyName: "Dãy trọ A",
        name: "Dãy trọ Hà Đông",
        address: "12 Trần Phú, Hà Đông, Hà Nội",
        electricPrice: 3500,
        waterPrice: 15000,
        serviceFee: 100000,
        description: "Gần ĐH Kiến trúc & HV Bưu chính, có bãi để xe rộng, khóa vân tay an ninh.",
    },
    {
        key: "thanhXuan",
        legacyName: "Dãy trọ B",
        name: "Dãy trọ Thanh Xuân",
        address: "45 Nguyễn Trãi, Thanh Xuân, Hà Nội",
        electricPrice: 3800,
        waterPrice: 18000,
        serviceFee: 150000,
        description: "Có thang máy, sân thượng giặt phơi rộng, gần ĐH Tự nhiên & Royal City.",
    },
    {
        key: "hoangQuocViet",
        name: "Dãy trọ Hoàng Quốc Việt",
        address: "Ngõ 106 Hoàng Quốc Việt, Cầu Giấy, Hà Nội",
        electricPrice: 3600,
        waterPrice: 18000,
        serviceFee: 120000,
        description: "Ngõ rộng gần ĐH Điện lực & HV Kỹ thuật Quân sự, nhà xe tầng 1, camera 24/7.",
    },
    {
        key: "myDinh",
        name: "Dãy trọ Mỹ Đình",
        address: "54 Lê Đức Thọ, Nam Từ Liêm, Hà Nội",
        electricPrice: 3600,
        waterPrice: 17000,
        serviceFee: 120000,
        description: "Gần SVĐ Mỹ Đình, ĐH Thương mại & CĐ FPT, thang máy, để xe rộng, giờ giấc tự do.",
    },
    {
        key: "dongDa",
        name: "Dãy trọ Đống Đa",
        address: "29 Chùa Láng, Đống Đa, Hà Nội",
        electricPrice: 3900,
        waterPrice: 20000,
        serviceFee: 150000,
        description: "Trung tâm Chùa Láng gần ĐH Ngoại thương & HV Ngoại giao, thang máy thẻ từ, vệ sinh hàng tuần.",
    },
    {
        key: "bachKhoa",
        name: "Dãy trọ Bách Khoa",
        address: "18 Tạ Quang Bửu, Hai Bà Trưng, Hà Nội",
        electricPrice: 3700,
        waterPrice: 18000,
        serviceFee: 100000,
        description: "Cách ĐH Bách khoa – Kinh tế Quốc dân – Xây dựng chỉ vài phút đi bộ, khu sinh viên sầm uất.",
    },
    {
        key: "hoangMai",
        name: "Dãy trọ Hoàng Mai",
        address: "88 Tân Mai, Hoàng Mai, Hà Nội",
        electricPrice: 3500,
        waterPrice: 15000,
        serviceFee: 80000,
        description: "Khu dân cư yên tĩnh gần hồ Đền Lừ, giá bình dân, giờ giấc tự do, để xe miễn phí.",
    },
    {
        key: "tayHo",
        name: "Dãy trọ Tây Hồ",
        address: "62 Lạc Long Quân, Tây Hồ, Hà Nội",
        electricPrice: 4000,
        waterPrice: 20000,
        serviceFee: 180000,
        description: "Gần Hồ Tây không khí trong lành, tòa nhà mới có thang máy, hầm xe và máy giặt chung sân thượng.",
    },
    {
        key: "longBien",
        name: "Dãy trọ Long Biên",
        address: "115 Nguyễn Văn Cừ, Long Biên, Hà Nội",
        electricPrice: 3400,
        waterPrice: 15000,
        serviceFee: 80000,
        description: "Ngay đầu cầu Chương Dương đi sang phố cổ chỉ 10 phút, gần Aeon Mall, đường rộng thoáng, giá mềm.",
    },
];

const seedDemoData = async ({ owner, tenant1, tenant2 }) => {
    const tenant3 = await getOrCreateUser({
        name: "Người thuê Demo 3",
        email: "tenant3@demo.com",
        password: "123456",
        phone: "0900000004",
        role: "tenant",
    });

    const buildings = {};
    for (const { key, legacyName, ...values } of BUILDING_FIXTURES) {
        const nameFilter = legacyName ? { $in: [values.name, legacyName] } : values.name;
        buildings[key] = await Building.findOneAndUpdate(
            { ownerId: owner._id, name: nameFilter },
            { $set: { ...values, ownerId: owner._id, images: BUILDING_IMAGES[values.name] } },
            { new: true, upsert: true, setDefaultsOnInsert: true }
        );
    }

    const roomFixtures = [
        // 1. Dãy trọ Hà Đông (6 phòng)
        { buildingId: buildings.haDong._id, legacyName: "A101", name: "HD101", price: 2500000, deposit: 2500000, area: 20, description: "Tầng 1, có gác lửng, góc bàn học cạnh cửa sổ sáng", status: "occupied" },
        { buildingId: buildings.haDong._id, legacyName: "A102", name: "HD102", price: 2800000, deposit: 2800000, area: 25, description: "Tầng 1, cửa kính lớn thoáng sáng, góc thư giãn nhiều cây xanh", status: "occupied" },
        { buildingId: buildings.haDong._id, legacyName: "A103", name: "HD103", price: 2200000, deposit: 2200000, area: 18, description: "Tầng 1, phòng nhỏ gọn khép kín, phù hợp sinh viên ở 1 người", status: "available" },
        { buildingId: buildings.haDong._id, legacyName: "A201", name: "HD201", price: 3000000, deposit: 3000000, area: 28, description: "Tầng 2, phòng rộng sàn gỗ có khu bếp riêng", status: "available" },
        { buildingId: buildings.haDong._id, legacyName: "A202", name: "HD202", price: 2600000, deposit: 2600000, area: 22, description: "Tầng 2, đang bảo trì hệ thống điện", status: "maintenance" },
        { buildingId: buildings.haDong._id, legacyName: "A301", name: "HD301", price: 3100000, deposit: 3100000, area: 26, description: "Tầng 3, nhiều ánh sáng tự nhiên, có ban công thoáng mát", status: "available" },

        // 2. Dãy trọ Thanh Xuân (3 phòng)
        { buildingId: buildings.thanhXuan._id, legacyName: "B101", name: "TX101", price: 3500000, deposit: 3500000, area: 30, description: "Tầng 1, đầy đủ nội thất, khu bếp hiện đại", status: "available" },
        { buildingId: buildings.thanhXuan._id, legacyName: "B102", name: "TX102", price: 3200000, deposit: 3200000, area: 26, description: "Tầng 1, studio vách kính rộng, phòng tắm vách kính", status: "available" },
        { buildingId: buildings.thanhXuan._id, name: "TX201", price: 3800000, deposit: 3800000, area: 32, description: "Tầng 2, studio cao cấp có ban công riêng & máy giặt", status: "available" },

        // 3. Dãy trọ Hoàng Quốc Việt (2 phòng)
        { buildingId: buildings.hoangQuocViet._id, name: "HQV101", price: 3300000, deposit: 3300000, area: 24, description: "Tầng 1, gác xép gỗ thông thoáng, sẵn điều hòa & nóng lạnh", status: "available" },
        { buildingId: buildings.hoangQuocViet._id, name: "HQV201", price: 3900000, deposit: 3900000, area: 30, description: "Tầng 2, full nội thất hiện đại, cửa sổ lớn đón nắng", status: "available" },

        // 4. Dãy trọ Mỹ Đình (2 phòng)
        { buildingId: buildings.myDinh._id, name: "MD101", price: 3000000, deposit: 3000000, area: 23, description: "Tầng 1, phòng mới sơn sửa sạch sẽ, sẵn giường tủ & điều hòa", status: "available" },
        { buildingId: buildings.myDinh._id, name: "MD201", price: 3600000, deposit: 3600000, area: 29, description: "Tầng 2, có ban công phơi đồ thoáng gió, ở được 2 người", status: "available" },

        // 5. Dãy trọ Đống Đa (2 phòng)
        { buildingId: buildings.dongDa._id, name: "DD201", price: 4200000, deposit: 4200000, area: 27, description: "Tầng 2, studio tối giản, sẵn giường tủ, bàn làm việc & bếp từ", status: "available" },
        { buildingId: buildings.dongDa._id, name: "DD301", price: 4800000, deposit: 4800000, area: 34, description: "Tầng 3, căn hộ 1N1K rộng rãi, full nội thất dọn vào ở ngay", status: "available" },

        // 6. Dãy trọ Bách Khoa (2 phòng)
        { buildingId: buildings.bachKhoa._id, name: "BK101", price: 2600000, deposit: 2600000, area: 20, description: "Tầng 1, phòng sinh viên gọn gàng khép kín, có bàn học & giá sách", status: "available" },
        { buildingId: buildings.bachKhoa._id, name: "BK201", price: 3200000, deposit: 3200000, area: 25, description: "Tầng 2, có cửa sổ thoáng, sẵn điều hòa, tủ lạnh mini & bếp điện", status: "available" },

        // 7. Dãy trọ Hoàng Mai (2 phòng)
        { buildingId: buildings.hoangMai._id, name: "HM101", price: 2100000, deposit: 2100000, area: 18, description: "Tầng 1, phòng giá mềm sạch sẽ khép kín, có kệ bếp nhỏ", status: "available" },
        { buildingId: buildings.hoangMai._id, name: "HM201", price: 2500000, deposit: 2500000, area: 23, description: "Tầng 2, có gác xép và cửa sổ sáng, phù hợp 2 bạn ở ghép", status: "available" },

        // 8. Dãy trọ Tây Hồ (2 phòng)
        { buildingId: buildings.tayHo._id, name: "TH201", price: 4500000, deposit: 4500000, area: 32, description: "Tầng 2, studio phong cách Nhật – gỗ ấm, ban công trồng cây thoáng mát", status: "available" },
        { buildingId: buildings.tayHo._id, name: "TH301", price: 5200000, deposit: 5200000, area: 38, description: "Tầng 3, căn hộ dịch vụ cao cấp nhiều ánh sáng, có máy giặt riêng", status: "available" },

        // 9. Dãy trọ Long Biên (2 phòng)
        { buildingId: buildings.longBien._id, name: "LB101", price: 2200000, deposit: 2200000, area: 21, description: "Tầng 1, phòng rộng rãi yên tĩnh, có chỗ phơi đồ riêng", status: "available" },
        { buildingId: buildings.longBien._id, name: "LB201", price: 2700000, deposit: 2700000, area: 26, description: "Tầng 2, ban công thoáng view xanh, sẵn điều hòa & tủ quần áo", status: "available" },
    ];

    const createdRooms = await Promise.all(
        roomFixtures.map(({ buildingId, legacyName, name, ...values }) => {
            const nameFilter = legacyName ? { $in: [name, legacyName] } : name;
            return Room.findOneAndUpdate(
                { buildingId, name: nameFilter },
                { $set: { ...values, buildingId, name, images: ROOM_IMAGES[name] } },
                { new: true, upsert: true, setDefaultsOnInsert: true }
            );
        })
    );
    const rooms = Object.fromEntries(createdRooms.map((room) => [room.name, room]));
    log(`Buildings: ${BUILDING_FIXTURES.length}, Rooms: ${createdRooms.length}`);

    const contractFixtures = [
        { tenantId: tenant1._id, roomId: rooms.HD101._id, startDate: new Date("2026-06-01"), endDate: new Date("2027-05-31"), rent: 2500000, deposit: 2500000, status: "active", endedAt: null },
        { tenantId: tenant2._id, roomId: rooms.HD102._id, startDate: new Date("2026-06-01"), endDate: new Date("2027-05-31"), rent: 2800000, deposit: 2800000, status: "active", endedAt: null },
        { tenantId: tenant3._id, roomId: rooms.TX102._id, startDate: new Date("2026-01-01"), endDate: new Date("2026-05-15"), endedAt: new Date("2026-05-15"), rent: 3200000, deposit: 3200000, status: "ended" },
    ];
    const contracts = await Promise.all(
        contractFixtures.map(({ roomId, tenantId, ...values }) =>
            Contract.findOneAndUpdate(
                { roomId, tenantId },
                { $set: values, $setOnInsert: { roomId, tenantId } },
                { new: true, upsert: true, setDefaultsOnInsert: true }
            )
        )
    );
    log(`Contracts: ${contracts.length} (2 active, 1 ended)`);

    const repairFixtures = [
        { tenantId: tenant1._id, roomId: rooms.HD101._id, title: "Bóng đèn phòng tắm bị cháy", description: "Cần thay bóng đèn phòng tắm.", status: "new" },
        { tenantId: tenant1._id, roomId: rooms.HD101._id, title: "Vòi nước bị rỉ", description: "Vòi lavabo rỉ nước liên tục.", status: "in_progress" },
        { tenantId: tenant2._id, roomId: rooms.HD102._id, title: "Điều hòa không mát", description: "Đã vệ sinh nhưng vẫn yếu.", status: "done" },
        { tenantId: tenant2._id, roomId: rooms.HD102._id, title: "Khóa cửa bị kẹt", description: "Khó mở cửa chính.", status: "new" },
    ];
    await Promise.all(
        repairFixtures.map(({ tenantId, roomId, title, ...values }) =>
            RepairRequest.findOneAndUpdate(
                { tenantId, roomId, title },
                { $set: values, $setOnInsert: { tenantId, roomId, title } },
                { new: true, upsert: true, setDefaultsOnInsert: true }
            )
        )
    );
    log("RepairRequests: 4 (đủ 3 trạng thái)");

    const contactFixtures = [
        { roomId: rooms.HD103._id, fullName: "Nguyễn Văn An", phone: "0911111111", email: "an@example.com", message: "Cho mình hỏi phòng HD103 ở Hà Đông còn trống không?", status: "Mới" },
        { roomId: rooms.TX101._id, fullName: "Trần Thị Bình", phone: "0922222222", email: "", message: "Mình muốn xem phòng TX101 ở Thanh Xuân vào cuối tuần.", status: "Mới" },
        { roomId: null, fullName: "Lê Văn Cường", phone: "0933333333", email: "cuong@example.com", message: "Bên mình có phòng khu Hoàng Quốc Việt hoặc Mỹ Đình cho 2 người không?", status: "Đã liên hệ" },
    ];
    await Promise.all(
        contactFixtures.map(({ phone, ...values }) =>
            Contact.findOneAndUpdate(
                { phone },
                { $set: values, $setOnInsert: { phone } },
                { new: true, upsert: true, setDefaultsOnInsert: true }
            )
        )
    );
    log("Contacts: 3");

    await seedInvoices({ tenant1, tenant2 }, { bA: buildings.haDong, rooms }, { c1: contracts[0], c2: contracts[1] });
};

const seedInvoices = async ({ tenant1, tenant2 }, { bA, rooms }, { c1, c2 }) => {
    const invoiceUrl = new URL("../models/Invoice.js", import.meta.url);
    try {
        await access(invoiceUrl);
    } catch (error) {
        if (error.code === "ENOENT") {
            log("Bỏ qua Invoice: chưa có models/Invoice.js (sẽ seed sau khi ghép nhánh của C)");
            return;
        }
        throw error;
    }

    const { default: Invoice } = await import(invoiceUrl.href);
    const months = ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"];
    const plans = [
        { room: rooms.HD101, contract: c1, tenant: tenant1, readings: { start: [100, 10], eStep: 60, wStep: 6 } },
        { room: rooms.HD102, contract: c2, tenant: tenant2, readings: { start: [50, 5], eStep: 75, wStep: 8 } },
    ];
    const docs = [];

    for (const plan of plans) {
        months.forEach((month, index) => {
            const [eOld, wOld] = plan.readings.start;
            const electricOld = eOld + plan.readings.eStep * index;
            const waterOld = wOld + plan.readings.wStep * index;
            const electricNew = electricOld + plan.readings.eStep;
            const waterNew = waterOld + plan.readings.wStep;
            let status = "paid";
            if (month === "2026-10") status = "issued";
            if (month === "2026-11") status = "draft";
            if (plan.room.name === "HD102" && month === "2026-09") status = "issued";

            const electricFee = (electricNew - electricOld) * bA.electricPrice;
            const waterFee = (waterNew - waterOld) * bA.waterPrice;
            docs.push({
                roomId: plan.room._id,
                contractId: plan.contract._id,
                tenantId: plan.tenant._id,
                month,
                electricOld,
                electricNew,
                waterOld,
                waterNew,
                electricPrice: bA.electricPrice,
                waterPrice: bA.waterPrice,
                roomFee: plan.contract.rent,
                electricFee,
                waterFee,
                serviceFee: bA.serviceFee,
                total: plan.contract.rent + electricFee + waterFee + bA.serviceFee,
                status,
                issuedAt: status === "draft" ? undefined : new Date(`${month}-28`),
                // Hạn trả = ngày phát hành + 7 ngày
                dueDate: status === "draft" ? undefined : new Date(new Date(`${month}-28`).getTime() + 7 * 24 * 60 * 60 * 1000),
                paidAt: status === "paid" ? new Date(`${month}-30`) : undefined,
            });
        });
    }

    await Invoice.bulkWrite(
        docs.map((document) => ({
            updateOne: {
                filter: { roomId: document.roomId, month: document.month },
                update: { $set: document },
                upsert: true,
            },
        }))
    );
    log(`Invoices: ${docs.length} (6 tháng x 2 phòng: paid, issued, draft)`);
};

const run = async () => {
    await mongoose.connect(process.env.MONGO_URI);
    const seededUsers = await seedUsers();
    await seedDemoData(seededUsers);

    await mongoose.disconnect();
};

run().catch((err) => {
    console.error(err);
    process.exit(1);
});
