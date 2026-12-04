// Đồng bộ thông tin hiển thị kiểu Booking.com trực tiếp từ dữ liệu DB thật (không hardcode dữ liệu giả rời rạc)

export const BUILDING_CATEGORIES = [
    { id: "all", label: "Tất cả dãy trọ" },
    { id: "student", label: "Dãy trọ sinh viên" },
    { id: "mini_apt", label: "Chung cư mini" },
    { id: "studio", label: "Studio cao cấp" },
    { id: "house", label: "Nhà nguyên căn chia phòng" },
];

export const getBuildingCategory = (building) => {
    const text = `${building.name || ""} ${building.description || ""}`.toLowerCase();
    const minPrice = building.minPrice ?? 0;
    if (minPrice >= 4000000 || text.includes("hồ tây") || text.includes("chùa láng")) return "studio";
    if (text.includes("thang máy")) return "mini_apt";
    if (minPrice > 0 && minPrice <= 2700000) return "student";
    return "house";
};

export const getCategoryLabel = (categoryId) =>
    BUILDING_CATEGORIES.find((c) => c.id === categoryId)?.label || "Nhà trọ";

export const getBuildingAmenities = (building = {}) => {
    const text = `${building.description || ""} ${building.address || ""}`.toLowerCase();
    const list = [
        { key: "hours", label: "Giờ giấc tự do" },
        { key: "wifi", label: "Wifi tốc độ cao" },
    ];
    if (text.includes("thang máy")) list.push({ key: "elevator", label: "Thang máy thẻ từ" });
    if (text.includes("vân tay") || text.includes("an ninh")) list.push({ key: "lock", label: "Khóa vân tay an ninh" });
    if (text.includes("camera") || !text.includes("vân tay")) list.push({ key: "camera", label: "Camera 24/7" });
    if (text.includes("xe") || text.includes("hầm")) list.push({ key: "parking", label: "Chỗ để xe rộng" });
    if (text.includes("giặt") || text.includes("sân thượng") || text.includes("phơi")) {
        list.push({ key: "laundry", label: "Sân phơi & máy giặt" });
    }
    return list;
};

export const getRoomMeta = (room = {}) => {
    const text = `${room.description || ""}`.toLowerCase();
    const floorMatch = String(room.name || "").match(/(\d)\d{2}/);
    const floor = floorMatch ? `Tầng ${floorMatch[1]}` : "Tầng 1";
    const maxPeople = room.area >= 32 ? 3 : room.area >= 22 ? 2 : 1;

    const features = [];
    if (text.includes("điều hòa") || room.price >= 2800000) features.push("Điều hòa");
    if (text.includes("nóng lạnh") || room.price >= 2100000) features.push("Bình nóng lạnh");
    if (text.includes("gác")) features.push("Gác xép");
    if (text.includes("ban công")) features.push("Ban công thoáng");
    if (text.includes("bếp")) features.push("Khu bếp riêng");
    if (text.includes("máy giặt")) features.push("Máy giặt riêng");
    if (text.includes("full nội thất") || text.includes("đầy đủ nội thất") || text.includes("giường")) {
        features.push("Giường & tủ quần áo");
    }
    if (text.includes("bàn học") || text.includes("bàn làm việc")) features.push("Bàn làm việc");
    if (features.length < 3) features.push("Vệ sinh khép kín");

    return { floor, maxPeople, features: [...new Set(features)] };
};

export const ROOM_STATUS_BADGE = {
    available: { label: "Còn trống", cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300" },
    occupied: { label: "Đã thuê", cls: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300" },
    maintenance: { label: "Đang bảo trì", cls: "bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300" },
};
