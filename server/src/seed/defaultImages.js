import Building from "../models/Building.js";
import Room from "../models/Room.js";

// Toàn bộ 66 ảnh riêng biệt (0 trùng lặp), dùng f_auto,q_auto:good,w_900 để Cloudinary tự trả WebP/AVIF siêu nhẹ
const CLOUD_IMAGES = {
    // 1. Dãy trọ Hà Đông (3 ảnh riêng)
    dayAExterior: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796406764/quan-ly-nha-tro/seed/day_a_exterior.jpg",
    dayAParking: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796406765/quan-ly-nha-tro/seed/day_a_parking.jpg",
    dayAHallway: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796406766/quan-ly-nha-tro/seed/day_a_hallway.jpg",

    // 2. Dãy trọ Thanh Xuân (3 ảnh riêng)
    dayBExterior: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796406768/quan-ly-nha-tro/seed/day_b_exterior.jpg",
    dayBElevator: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796406769/quan-ly-nha-tro/seed/day_b_elevator.jpg",
    dayBRooftop: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796406770/quan-ly-nha-tro/seed/day_b_rooftop.jpg",

    // 3. Dãy trọ Hoàng Quốc Việt (2 ảnh riêng)
    hqvExterior: "https://res.cloudinary.com/mvlptqhe/image/upload/c_fill,g_auto,ar_4:3,w_900,f_auto,q_auto:good/v1796410339/quan-ly-nha-tro/seed/hqvExterior.jpg",
    hqvCourtyard: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410339/quan-ly-nha-tro/seed/hqvCourtyard.jpg",

    // 4. Dãy trọ Mỹ Đình (2 ảnh riêng)
    mdExterior: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410339/quan-ly-nha-tro/seed/mdExterior.jpg",
    mdLobby: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410339/quan-ly-nha-tro/seed/mdLobby.jpg",

    // 5. Dãy trọ Đống Đa (2 ảnh riêng)
    ddExterior: "https://res.cloudinary.com/mvlptqhe/image/upload/c_fill,g_auto,ar_4:3,w_900,f_auto,q_auto:good/v1796410340/quan-ly-nha-tro/seed/ddExterior.jpg",
    ddFacade: "https://res.cloudinary.com/mvlptqhe/image/upload/c_fill,g_auto,ar_4:3,w_900,f_auto,q_auto:good/v1796410340/quan-ly-nha-tro/seed/ddFacade.jpg",

    // 6. Dãy trọ Bách Khoa (2 ảnh riêng)
    bkExterior: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410341/quan-ly-nha-tro/seed/bkExterior.jpg",
    bkCourtyard: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410341/quan-ly-nha-tro/seed/bkCourtyard.jpg",

    // 7. Dãy trọ Hoàng Mai (2 ảnh riêng)
    hmExterior: "https://res.cloudinary.com/mvlptqhe/image/upload/c_fill,g_auto,ar_4:3,w_900,f_auto,q_auto:good/v1796410540/quan-ly-nha-tro/seed/hmExterior.jpg",
    hmEntrance: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410540/quan-ly-nha-tro/seed/hmEntrance.jpg",

    // 8. Dãy trọ Tây Hồ (2 ảnh riêng)
    thExterior: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410539/quan-ly-nha-tro/seed/thExterior.jpg",
    thBalcony: "https://res.cloudinary.com/mvlptqhe/image/upload/c_fill,g_auto,ar_4:3,w_900,f_auto,q_auto:good/v1796410342/quan-ly-nha-tro/seed/thBalcony.jpg",

    // 9. Dãy trọ Long Biên (2 ảnh riêng)
    lbExterior: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410343/quan-ly-nha-tro/seed/lbExterior.jpg",
    lbGarden: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410539/quan-ly-nha-tro/seed/lbGarden.jpg",

    // Phòng Dãy trọ Hà Đông
    hd101Main: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796406771/quan-ly-nha-tro/seed/a101_main.jpg",
    hd101Desk: "https://res.cloudinary.com/mvlptqhe/image/upload/c_fill,g_auto,ar_4:3,w_900,f_auto,q_auto:good/v1796407674/quan-ly-nha-tro/seed/a101_desk.jpg",
    hd102Main: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796407676/quan-ly-nha-tro/seed/a102_main.jpg",
    hd102Lounge: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796407803/quan-ly-nha-tro/seed/a102_balcony.jpg",
    hd103Main: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796406772/quan-ly-nha-tro/seed/a103_main.jpg",
    hd103Bath: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796406773/quan-ly-nha-tro/seed/a103_bath.jpg",
    hd201Main: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796407681/quan-ly-nha-tro/seed/a201_main.jpg",
    hd201Kitchen: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796406774/quan-ly-nha-tro/seed/a201_kitchen.jpg",
    hd202Main: "https://res.cloudinary.com/mvlptqhe/image/upload/c_fill,g_auto,ar_4:3,w_900,f_auto,q_auto:good/v1796407806/quan-ly-nha-tro/seed/a202_main.jpg",
    hd202Bath: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796407809/quan-ly-nha-tro/seed/a202_bath.jpg",
    hd301Corner: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796407690/quan-ly-nha-tro/seed/a301_corner.jpg",
    hd301Main: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796407687/quan-ly-nha-tro/seed/a301_main.jpg",

    // Phòng Dãy trọ Thanh Xuân
    tx101Main: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796406775/quan-ly-nha-tro/seed/b101_main.jpg",
    tx101Kitchen: "https://res.cloudinary.com/mvlptqhe/image/upload/c_fill,g_auto,ar_4:3,w_900,f_auto,q_auto:good/v1796407812/quan-ly-nha-tro/seed/b101_kitchen.jpg",
    tx102Main: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796407814/quan-ly-nha-tro/seed/b102_main.jpg",
    tx102Bath: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796407695/quan-ly-nha-tro/seed/b102_bath.jpg",
    tx201Main: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410343/quan-ly-nha-tro/seed/tx201Main.jpg",
    tx201Bath: "https://res.cloudinary.com/mvlptqhe/image/upload/c_fill,g_auto,ar_4:3,w_900,f_auto,q_auto:good/v1796410343/quan-ly-nha-tro/seed/tx201Bath.jpg",

    // Phòng Dãy trọ Hoàng Quốc Việt
    hqv101Main: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410343/quan-ly-nha-tro/seed/hqv101Main.jpg",
    hqv101Desk: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410343/quan-ly-nha-tro/seed/hqv101Desk.jpg",
    hqv201Main: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410345/quan-ly-nha-tro/seed/hqv201Main.jpg",
    hqv201Kitchen: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410540/quan-ly-nha-tro/seed/hqv201Kitchen.jpg",

    // Phòng Dãy trọ Mỹ Đình
    md101Main: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410345/quan-ly-nha-tro/seed/md101Main.jpg",
    md101Bath: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410345/quan-ly-nha-tro/seed/md101Bath.jpg",
    md201Main: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410345/quan-ly-nha-tro/seed/md201Main.jpg",
    md201Lounge: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410345/quan-ly-nha-tro/seed/md201Lounge.jpg",

    // Phòng Dãy trọ Đống Đa
    dd201Main: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410347/quan-ly-nha-tro/seed/dd201Main.jpg",
    dd201Kitchen: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410347/quan-ly-nha-tro/seed/dd201Kitchen.jpg",
    dd301Main: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410347/quan-ly-nha-tro/seed/dd301Main.jpg",
    dd301Bath: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410347/quan-ly-nha-tro/seed/dd301Bath.jpg",

    // Phòng Dãy trọ Bách Khoa
    bk101Main: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410539/quan-ly-nha-tro/seed/bk101Main.jpg",
    bk101Corner: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410347/quan-ly-nha-tro/seed/bk101Corner.jpg",
    bk201Main: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410349/quan-ly-nha-tro/seed/bk201Main.jpg",
    bk201Kitchen: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410540/quan-ly-nha-tro/seed/bk201Kitchen.jpg",

    // Phòng Dãy trọ Hoàng Mai
    hm101Main: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410350/quan-ly-nha-tro/seed/hm101Main.jpg",
    hm101Bath: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410350/quan-ly-nha-tro/seed/hm101Bath.jpg",
    hm201Main: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410349/quan-ly-nha-tro/seed/hm201Main.jpg",
    hm201Lounge: "https://res.cloudinary.com/mvlptqhe/image/upload/c_fill,g_auto,ar_4:3,w_900,f_auto,q_auto:good/v1796410350/quan-ly-nha-tro/seed/hm201Lounge.jpg",

    // Phòng Dãy trọ Tây Hồ
    th201Main: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410351/quan-ly-nha-tro/seed/th201Main.jpg",
    th201Corner: "https://res.cloudinary.com/mvlptqhe/image/upload/c_fill,g_auto,ar_4:3,w_900,f_auto,q_auto:good/v1796410352/quan-ly-nha-tro/seed/th201Corner.jpg",
    th301Main: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410351/quan-ly-nha-tro/seed/th301Main.jpg",
    th301Kitchen: "https://res.cloudinary.com/mvlptqhe/image/upload/c_fill,g_auto,ar_4:3,w_900,f_auto,q_auto:good/v1796410351/quan-ly-nha-tro/seed/th301Kitchen.jpg",

    // Phòng Dãy trọ Long Biên
    lb101Main: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410351/quan-ly-nha-tro/seed/lb101Main.jpg",
    lb101Bath: "https://res.cloudinary.com/mvlptqhe/image/upload/c_fill,g_auto,ar_4:3,w_900,f_auto,q_auto:good/v1796410539/quan-ly-nha-tro/seed/lb101Bath.jpg",
    lb201Main: "https://res.cloudinary.com/mvlptqhe/image/upload/f_auto,q_auto:good,w_900/v1796410353/quan-ly-nha-tro/seed/lb201Main.jpg",
    lb201Lounge: "https://res.cloudinary.com/mvlptqhe/image/upload/c_fill,g_auto,ar_4:3,w_900,f_auto,q_auto:good/v1796410353/quan-ly-nha-tro/seed/lb201Lounge.jpg",
};

export const BUILDING_IMAGES = {
    "Dãy trọ Hà Đông": [CLOUD_IMAGES.dayAExterior, CLOUD_IMAGES.dayAParking, CLOUD_IMAGES.dayAHallway],
    "Dãy trọ Thanh Xuân": [CLOUD_IMAGES.dayBExterior, CLOUD_IMAGES.dayBElevator, CLOUD_IMAGES.dayBRooftop],
    "Dãy trọ Hoàng Quốc Việt": [CLOUD_IMAGES.hqvExterior, CLOUD_IMAGES.hqvCourtyard],
    "Dãy trọ Mỹ Đình": [CLOUD_IMAGES.mdExterior, CLOUD_IMAGES.mdLobby],
    "Dãy trọ Đống Đa": [CLOUD_IMAGES.ddExterior, CLOUD_IMAGES.ddFacade],
    "Dãy trọ Bách Khoa": [CLOUD_IMAGES.bkExterior, CLOUD_IMAGES.bkCourtyard],
    "Dãy trọ Hoàng Mai": [CLOUD_IMAGES.hmExterior, CLOUD_IMAGES.hmEntrance],
    "Dãy trọ Tây Hồ": [CLOUD_IMAGES.thExterior, CLOUD_IMAGES.thBalcony],
    "Dãy trọ Long Biên": [CLOUD_IMAGES.lbExterior, CLOUD_IMAGES.lbGarden],
};

export const ROOM_IMAGES = {
    HD101: [CLOUD_IMAGES.hd101Main, CLOUD_IMAGES.hd101Desk],
    HD102: [CLOUD_IMAGES.hd102Main, CLOUD_IMAGES.hd102Lounge],
    HD103: [CLOUD_IMAGES.hd103Main, CLOUD_IMAGES.hd103Bath],
    HD201: [CLOUD_IMAGES.hd201Main, CLOUD_IMAGES.hd201Kitchen],
    HD202: [CLOUD_IMAGES.hd202Main, CLOUD_IMAGES.hd202Bath],
    HD301: [CLOUD_IMAGES.hd301Corner, CLOUD_IMAGES.hd301Main],
    TX101: [CLOUD_IMAGES.tx101Main, CLOUD_IMAGES.tx101Kitchen],
    TX102: [CLOUD_IMAGES.tx102Main, CLOUD_IMAGES.tx102Bath],
    TX201: [CLOUD_IMAGES.tx201Main, CLOUD_IMAGES.tx201Bath],
    HQV101: [CLOUD_IMAGES.hqv101Main, CLOUD_IMAGES.hqv101Desk],
    HQV201: [CLOUD_IMAGES.hqv201Main, CLOUD_IMAGES.hqv201Kitchen],
    MD101: [CLOUD_IMAGES.md101Main, CLOUD_IMAGES.md101Bath],
    MD201: [CLOUD_IMAGES.md201Main, CLOUD_IMAGES.md201Lounge],
    DD201: [CLOUD_IMAGES.dd201Main, CLOUD_IMAGES.dd201Kitchen],
    DD301: [CLOUD_IMAGES.dd301Main, CLOUD_IMAGES.dd301Bath],
    BK101: [CLOUD_IMAGES.bk101Main, CLOUD_IMAGES.bk101Corner],
    BK201: [CLOUD_IMAGES.bk201Main, CLOUD_IMAGES.bk201Kitchen],
    HM101: [CLOUD_IMAGES.hm101Main, CLOUD_IMAGES.hm101Bath],
    HM201: [CLOUD_IMAGES.hm201Main, CLOUD_IMAGES.hm201Lounge],
    TH201: [CLOUD_IMAGES.th201Main, CLOUD_IMAGES.th201Corner],
    TH301: [CLOUD_IMAGES.th301Main, CLOUD_IMAGES.th301Kitchen],
    LB101: [CLOUD_IMAGES.lb101Main, CLOUD_IMAGES.lb101Bath],
    LB201: [CLOUD_IMAGES.lb201Main, CLOUD_IMAGES.lb201Lounge],
};

const EMPTY_IMAGES_FILTER = {
    $or: [{ images: { $exists: false } }, { images: { $size: 0 } }],
};

// Tự bổ sung ảnh mẫu cho dãy trọ / phòng chưa có ảnh (không ghi đè ảnh chủ trọ đã tự tải lên)
export const ensureDefaultImages = async () => {
    await Promise.all([
        ...Object.entries(BUILDING_IMAGES).map(([name, images]) =>
            Building.updateMany({ name, ...EMPTY_IMAGES_FILTER }, { $set: { images } })
        ),
        ...Object.entries(ROOM_IMAGES).map(([name, images]) =>
            Room.updateMany({ name, ...EMPTY_IMAGES_FILTER }, { $set: { images } })
        ),
    ]);
};
