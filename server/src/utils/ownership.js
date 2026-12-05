import Building from "../models/Building.js";
import Room from "../models/Room.js";
import AppError from "./AppError.js";

// Danh sách _id các phòng thuộc dãy trọ của chủ trọ này
export const getOwnerRoomIds = async (ownerId) => {
    const buildingIds = await Building.find({ ownerId }).distinct("_id");
    return Room.find({ buildingId: { $in: buildingIds } }).distinct("_id");
};

// Phòng không tồn tại hoặc không thuộc chủ trọ -> 403
export const assertOwnsRoom = async (roomId, ownerId) => {
    const room = await Room.findById(roomId).select("buildingId");
    const owned = room && (await Building.exists({ _id: room.buildingId, ownerId }));
    if (!owned) throw new AppError("Bạn không có quyền thao tác trên phòng này", 403);
};
