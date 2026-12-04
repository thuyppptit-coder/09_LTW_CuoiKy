import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "../models/User.js";
import Building from "../models/Building.js";
import Room from "../models/Room.js";
import Contract from "../models/Contract.js";
import Contact from "../models/Contact.js";
import RepairRequest from "../models/RepairRequest.js";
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

const seedDemoData = async ({ owner, tenant1, tenant2 }) => {
    const tenant3 = await getOrCreateUser({
        name: "Người thuê Demo 3",
        email: "tenant3@demo.com",
        password: "123456",
        phone: "0900000004",
        role: "tenant",
    });

    const bA = await Building.findOneAndUpdate(
        { ownerId: owner._id, name: "Dãy trọ A" },
        { $set: { address: "12 Trần Phú, Hà Đông, Hà Nội", electricPrice: 3500, waterPrice: 15000, serviceFee: 100000, description: "Gần trường, có chỗ để xe" } },
        { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    const bB = await Building.findOneAndUpdate(
        { ownerId: owner._id, name: "Dãy trọ B" },
        { $set: { address: "45 Nguyễn Trãi, Thanh Xuân, Hà Nội", electricPrice: 3800, waterPrice: 18000, serviceFee: 150000, description: "Có thang máy" } },
        { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    const roomFixtures = [
        { buildingId: bA._id, name: "A101", price: 2500000, deposit: 2500000, area: 20, description: "Tầng 1, có gác lửng", status: "occupied" },
        { buildingId: bA._id, name: "A102", price: 2800000, deposit: 2800000, area: 25, description: "Tầng 1, có ban công", status: "occupied" },
        { buildingId: bA._id, name: "A103", price: 2200000, deposit: 2200000, area: 18, description: "Tầng 1, phòng nhỏ", status: "available" },
        { buildingId: bA._id, name: "A201", price: 3000000, deposit: 3000000, area: 28, description: "Tầng 2, thoáng mát", status: "available" },
        { buildingId: bA._id, name: "A202", price: 2600000, deposit: 2600000, area: 22, description: "Đang sửa điện", status: "maintenance" },
        { buildingId: bB._id, name: "B101", price: 3500000, deposit: 3500000, area: 30, description: "Đầy đủ nội thất", status: "available" },
        { buildingId: bB._id, name: "B102", price: 3200000, deposit: 3200000, area: 26, description: "Có điều hòa", status: "available" },
    ];
    const createdRooms = await Promise.all(roomFixtures.map(({ buildingId, name, ...values }) =>
        Room.findOneAndUpdate(
            { buildingId, name },
            { $set: values },
            { new: true, upsert: true, setDefaultsOnInsert: true }
        )
    ));
    const rooms = Object.fromEntries(createdRooms.map((room) => [room.name, room]));
    log(`Buildings: 2, Rooms: ${createdRooms.length}`);

    const contractFixtures = [
        { tenantId: tenant1._id, roomId: rooms.A101._id, startDate: new Date("2026-06-01"), endDate: new Date("2027-05-31"), rent: 2500000, deposit: 2500000, status: "active", endedAt: null },
        { tenantId: tenant2._id, roomId: rooms.A102._id, startDate: new Date("2026-06-01"), endDate: new Date("2027-05-31"), rent: 2800000, deposit: 2800000, status: "active", endedAt: null },
        { tenantId: tenant3._id, roomId: rooms.B102._id, startDate: new Date("2026-01-01"), endDate: new Date("2026-05-15"), endedAt: new Date("2026-05-15"), rent: 3200000, deposit: 3200000, status: "ended" },
    ];
    const contracts = await Promise.all(contractFixtures.map(({ roomId, tenantId, ...values }) =>
        Contract.findOneAndUpdate(
            { roomId, tenantId },
            { $set: values, $setOnInsert: { roomId, tenantId } },
            { new: true, upsert: true, setDefaultsOnInsert: true }
        )
    ));
    log(`Contracts: ${contracts.length} (2 active, 1 ended)`);

    const repairFixtures = [
        { tenantId: tenant1._id, roomId: rooms.A101._id, title: "Bóng đèn phòng tắm bị cháy", description: "Cần thay bóng đèn phòng tắm.", status: "new" },
        { tenantId: tenant1._id, roomId: rooms.A101._id, title: "Vòi nước bị rỉ", description: "Vòi lavabo rỉ nước liên tục.", status: "in_progress" },
        { tenantId: tenant2._id, roomId: rooms.A102._id, title: "Điều hòa không mát", description: "Đã vệ sinh nhưng vẫn yếu.", status: "done" },
        { tenantId: tenant2._id, roomId: rooms.A102._id, title: "Khóa cửa bị kẹt", description: "Khó mở cửa chính.", status: "new" },
    ];
    await Promise.all(repairFixtures.map(({ tenantId, roomId, title, ...values }) =>
        RepairRequest.findOneAndUpdate(
            { tenantId, roomId, title },
            { $set: values, $setOnInsert: { tenantId, roomId, title } },
            { new: true, upsert: true, setDefaultsOnInsert: true }
        )
    ));
    log("RepairRequests: 4 (đủ 3 trạng thái)");

    const contactFixtures = [
        { roomId: rooms.A103._id, fullName: "Nguyễn Văn An", phone: "0911111111", email: "an@example.com", message: "Cho mình hỏi phòng A103 còn trống không?", status: "Mới" },
        { roomId: rooms.B101._id, fullName: "Trần Thị Bình", phone: "0922222222", email: "", message: "Mình muốn xem phòng B101 vào cuối tuần.", status: "Mới" },
        { roomId: null, fullName: "Lê Văn Cường", phone: "0933333333", email: "cuong@example.com", message: "Bên mình có phòng cho 2 người không?", status: "Đã liên hệ" },
    ];
    await Promise.all(contactFixtures.map(({ phone, ...values }) =>
        Contact.findOneAndUpdate(
            { phone },
            { $set: values, $setOnInsert: { phone } },
            { new: true, upsert: true, setDefaultsOnInsert: true }
        )
    ));
    log("Contacts: 3");

    await seedInvoices({ tenant1, tenant2 }, { bA, rooms }, { c1: contracts[0], c2: contracts[1] });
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
        { room: rooms.A101, contract: c1, tenant: tenant1, readings: { start: [100, 10], eStep: 60, wStep: 6 } },
        { room: rooms.A102, contract: c2, tenant: tenant2, readings: { start: [50, 5], eStep: 75, wStep: 8 } },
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
            if (plan.room.name === "A102" && month === "2026-09") status = "issued";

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
                dueDate: status === "draft" ? undefined : new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 5)),
                paidAt: status === "paid" ? new Date(`${month}-30`) : undefined,
            });
        });
    }

    await Invoice.bulkWrite(docs.map((document) => ({
        updateOne: {
            filter: { roomId: document.roomId, month: document.month },
            update: { $set: document },
            upsert: true,
        },
    })));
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