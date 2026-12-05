import mongoose from "mongoose";
import Building from "../models/Building.js";
import Contact from "../models/Contact.js";
import Room from "../models/Room.js";
import { isValidEmail, isValidPhone, normalizePhone } from "../utils/validators.js";

const CONTACT_STATUSES = ["Mới", "Đã liên hệ", "Đã hẹn xem", "Đã chốt", "Không thuê"];

export const createContact = async (req, res, next) => {
  try {
    const { roomId, fullName, email = "", message } = req.body;
    const phone = normalizePhone(req.body.phone);
    const isText = (value) => typeof value === "string" && value.trim() !== "";
    if (!isText(fullName) || !isText(phone) || !isText(message)) {
      return res.status(400).json({ message: "Vui lòng nhập đầy đủ họ tên, số điện thoại và nội dung" });
    }
    if (!isValidPhone(phone)) {
      return res.status(400).json({ message: "Số điện thoại phải gồm 10 số, bắt đầu bằng 0 và không được lặp cùng một số" });
    }
    if (typeof email !== "string" || (email.trim() !== "" && !isValidEmail(email.trim()))) {
      return res.status(400).json({ message: "Email không đúng định dạng" });
    }
    if (roomId && (!mongoose.isValidObjectId(roomId) || !(await Room.exists({ _id: roomId })))) {
      return res.status(400).json({ message: "Phòng liên hệ không hợp lệ" });
    }

    const contact = await Contact.create({
      roomId: roomId || null,
      fullName: fullName.trim(),
      phone,
      email: email.trim(),
      message: message.trim(),
    });
    res.status(201).json({ message: "Gửi liên hệ thành công", data: contact });
  } catch (err) {
    next(err);
  }
};

const ownerContactFilter = async (ownerId) => {
  const buildingIds = await Building.find({ ownerId }).distinct("_id");
  const roomIds = await Room.find({ buildingId: { $in: buildingIds } }).distinct("_id");
  return { $or: [{ roomId: { $in: roomIds } }, { roomId: null }] };
};

export const getContacts = async (req, res, next) => {
  try {
    const filter = await ownerContactFilter(req.user._id);
    if (req.query.status && !CONTACT_STATUSES.includes(req.query.status)) {
      return res.status(400).json({ message: "Trạng thái liên hệ không hợp lệ" });
    }
    if (CONTACT_STATUSES.includes(req.query.status)) filter.status = req.query.status;
    const contacts = await Contact.find(filter)
      .populate("roomId", "name price")
      .sort({ createdAt: -1 });
    res.json({ data: contacts });
  } catch (err) {
    next(err);
  }
};

export const updateContactStatus = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Mã liên hệ không hợp lệ" });
    }
    const { status } = req.body;
    if (!CONTACT_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Trạng thái liên hệ không hợp lệ" });
    }
    const filter = await ownerContactFilter(req.user._id);
    const contact = await Contact.findOneAndUpdate(
      { _id: req.params.id, ...filter },
      { status },
      { new: true, runValidators: true }
    ).populate("roomId", "name price");
    if (!contact) {
      return res.status(404).json({ message: "Không tìm thấy liên hệ" });
    }
    res.json({ message: "Cập nhật trạng thái thành công", data: contact });
  } catch (err) {
    next(err);
  }
};

export const deleteContact = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Mã liên hệ không hợp lệ" });
    }
    const filter = await ownerContactFilter(req.user._id);
    const contact = await Contact.findOneAndDelete({ _id: req.params.id, ...filter });
    if (!contact) return res.status(404).json({ message: "Không tìm thấy liên hệ" });
    res.json({ message: "Đã xóa liên hệ", data: contact });
  } catch (err) {
    next(err);
  }
};
