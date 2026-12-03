import Contact from "../models/Contact.js";

export const createContact = async (req, res, next) => {
  try {
    const { roomId, fullName, phone, email, message } = req.body;
    if (!fullName || !phone || !message) {
      return res.status(400).json({ message: "Vui lòng nhập đầy đủ họ tên, số điện thoại và nội dung" });
    }
    const contact = await Contact.create({ roomId: roomId || null, fullName, phone, email, message });
    res.status(201).json({ message: "Gửi liên hệ thành công", data: contact });
  } catch (err) {
    next(err);
  }
};

export const getContacts = async (req, res, next) => {
  try {
    const contacts = await Contact.find()
      .populate("roomId", "name price")
      .sort({ createdAt: -1 });
    res.json({ data: contacts });
  } catch (err) {
    next(err);
  }
};

export const updateContactStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!["Mới", "Đã liên hệ"].includes(status)) {
      return res.status(400).json({ message: "Trạng thái liên hệ không hợp lệ" });
    }
    const contact = await Contact.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).populate("roomId", "name price");
    if (!contact) {
      return res.status(404).json({ message: "Không tìm thấy liên hệ" });
    }
    res.json({ message: "Cập nhật trạng thái thành công", data: contact });
  } catch (err) {
    next(err);
  }
};