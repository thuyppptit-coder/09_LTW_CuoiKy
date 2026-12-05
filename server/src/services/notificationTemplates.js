const formatVnd = (amount) =>
  `${new Intl.NumberFormat("vi-VN").format(Number(amount || 0))}đ`;

const formatDateVn = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
};

const formatMonthLabel = (month) => {
  if (!month || typeof month !== "string") return "";
  const [y, m] = month.split("-");
  return m && y ? `tháng ${Number(m)}/${y}` : month;
};

export const NOTIFICATION_CONFIG = {
  // === HÓA ĐƠN ===
  invoice_issued: {
    category: "invoice",
    severity: "important",
    defaultLink: "/tenant/invoices?status=issued",
    render: (d = {}) => ({
      title: `Hóa đơn ${formatMonthLabel(d.month) || "mới"} đã được phát hành`,
      body: `Tổng tiền ${formatVnd(d.total)}${d.roomName ? ` (Phòng ${d.roomName})` : ""}${d.dueDate ? ` · Hạn thanh toán: ${formatDateVn(d.dueDate)}` : ""}.`,
    }),
  },
  invoice_due_soon: {
    category: "invoice",
    severity: "important",
    defaultLink: "/tenant/invoices?status=issued",
    render: (d = {}) => ({
      title: `Sắp đến hạn thanh toán hóa đơn ${formatMonthLabel(d.month)}`,
      body: `Còn ${d.daysLeft ?? 3} ngày đến hạn (${formatDateVn(d.dueDate)}). Số tiền cần thanh toán: ${formatVnd(d.total)}.`,
    }),
  },
  invoice_overdue: {
    category: "invoice",
    severity: "urgent",
    defaultLink: "/tenant/invoices?status=issued",
    render: (d = {}) => ({
      title: `Hóa đơn ${formatMonthLabel(d.month)} đã quá hạn thanh toán`,
      body: `Đã quá hạn ${d.overdueDays ?? 1} ngày (hạn ${formatDateVn(d.dueDate)}). Số tiền: ${formatVnd(d.total)}. Vui lòng thanh toán sớm.`,
    }),
  },
  invoice_paid: {
    category: "invoice",
    severity: "normal",
    defaultLink: "/tenant/invoices",
    render: (d = {}) => ({
      title: `Đã xác nhận thanh toán hóa đơn ${formatMonthLabel(d.month)}`,
      body: `Chủ trọ đã xác nhận nhận đủ ${formatVnd(d.total)}${d.roomName ? ` cho phòng ${d.roomName}` : ""}.`,
    }),
  },
  invoice_updated: {
    category: "invoice",
    severity: "important",
    defaultLink: "/tenant/invoices",
    render: (d = {}) => ({
      title: `Hóa đơn ${formatMonthLabel(d.month)} đã được cập nhật`,
      body: d.changeSummary
        ? `${d.changeSummary}${d.total !== undefined ? ` (Tổng mới: ${formatVnd(d.total)})` : ""}.`
        : `Chủ trọ vừa chỉnh sửa hóa đơn${d.total !== undefined ? `, tổng mới ${formatVnd(d.total)}` : ""}.`,
    }),
  },

  // === SỬA CHỮA ===
  repair_received: {
    category: "repair",
    severity: "normal",
    defaultLink: "/tenant/repairs",
    render: (d = {}) => ({
      title: "Chủ trọ đã tiếp nhận yêu cầu sửa chữa",
      body: `Yêu cầu "${d.title || "sự cố"}"${d.roomName ? ` (Phòng ${d.roomName})` : ""} đã được ghi nhận.`,
    }),
  },
  repair_in_progress: {
    category: "repair",
    severity: "normal",
    defaultLink: "/tenant/repairs",
    render: (d = {}) => ({
      title: "Yêu cầu sửa chữa đang được xử lý",
      body: `Sự cố "${d.title || "sự cố"}"${d.roomName ? ` (Phòng ${d.roomName})` : ""} đã chuyển sang trạng thái Đang sửa.`,
    }),
  },
  repair_completed: {
    category: "repair",
    severity: "normal",
    defaultLink: "/tenant/repairs",
    render: (d = {}) => ({
      title: "Yêu cầu sửa chữa đã hoàn thành",
      body: `Sự cố "${d.title || "sự cố"}" đã xử lý xong. Vui lòng kiểm tra lại tình trạng thực tế tại phòng.`,
    }),
  },
  repair_rejected: {
    category: "repair",
    severity: "important",
    defaultLink: "/tenant/repairs",
    render: (d = {}) => ({
      title: "Yêu cầu sửa chữa không được chấp nhận",
      body: `Yêu cầu "${d.title || "sự cố"}" bị từ chối${d.reason ? `. Lý do: ${d.reason}` : "."}`,
    }),
  },
  repair_comment: {
    category: "repair",
    severity: "normal",
    defaultLink: "/tenant/repairs",
    render: (d = {}) => ({
      title: "Chủ trọ phản hồi yêu cầu sửa chữa",
      body: `${d.comment || `Có phản hồi mới cho "${d.title || "yêu cầu sửa chữa"}"`}${d.scheduledDate ? ` · Lịch hẹn: ${formatDateVn(d.scheduledDate)}` : ""}.`,
    }),
  },

  // === HỢP ĐỒNG ===
  contract_created: {
    category: "contract",
    severity: "important",
    defaultLink: "/tenant",
    render: (d = {}) => ({
      title: `Hợp đồng thuê phòng ${d.roomName || ""} đã được tạo`,
      body: `Hiệu lực từ ${formatDateVn(d.startDate)} đến ${formatDateVn(d.endDate)} · Tiền thuê ${formatVnd(d.rent)}/tháng.`,
    }),
  },
  nonrenewal_acknowledged: {
    category: "contract",
    severity: "important",
    defaultLink: "/tenant",
    render: (d = {}) => ({
      title: d.autoAcknowledged
        ? "Yêu cầu không gia hạn đã được tự động xác nhận"
        : "Chủ trọ đã xác nhận yêu cầu không gia hạn",
      body: `Phòng ${d.roomName || ""}: hợp đồng vẫn có hiệu lực đến hết ngày ${formatDateVn(d.endDate)}.`,
    }),
  },
  contract_expiring: {
    category: "contract",
    severity: "important",
    defaultLink: "/tenant",
    render: (d = {}) => {
      const days = Number(d.daysLeft || 0);
      const windowHint =
        days === 60 || days === 30
          ? ` Nếu không muốn gia hạn, vui lòng gửi yêu cầu trong cửa sổ ${d.noticeWindow || "từ 60 đến 30 ngày trước hạn"}.`
          : " Nếu không có yêu cầu không gia hạn, hợp đồng sẽ tự động gia hạn khi hết hạn.";
      return {
        title: `Hợp đồng phòng ${d.roomName || ""} còn ${days} ngày đến hạn`,
        body: `Ngày hết hạn: ${formatDateVn(d.endDate)}.${windowHint}`,
      };
    },
  },
  contract_renewed: {
    category: "contract",
    severity: "important",
    defaultLink: "/tenant",
    render: (d = {}) => ({
      title: `Hợp đồng phòng ${d.roomName || ""} đã được tự động gia hạn`,
      body: `Gia hạn thêm ${d.renewalPeriodMonths || 3} tháng đến ngày ${formatDateVn(d.newEndDate)} với giá thuê và tiền cọc giữ nguyên.`,
    }),
  },
  contract_expired: {
    category: "contract",
    severity: "urgent",
    defaultLink: "/tenant",
    render: (d = {}) => ({
      title: `Hợp đồng phòng ${d.roomName || ""} đã hết hạn`,
      body:
        Number(d.unpaidInvoicesCount || 0) > 0
          ? `Hợp đồng đã kết thúc. Bạn còn ${d.unpaidInvoicesCount} hóa đơn chưa thanh toán (tổng ${formatVnd(d.unpaidInvoicesTotal)}), vui lòng đối soát khi trả phòng.`
          : "Hợp đồng đã hết hạn và kết thúc.",
    }),
  },
  contract_terms_changed: {
    category: "contract",
    severity: "important",
    defaultLink: "/tenant",
    render: (d = {}) => {
      const parts = [];
      if (d.oldRent !== undefined && d.newRent !== undefined) {
        parts.push(`Giá thuê: ${formatVnd(d.oldRent)} → ${formatVnd(d.newRent)}`);
      }
      if (d.oldDeposit !== undefined && d.newDeposit !== undefined) {
        parts.push(`Tiền cọc: ${formatVnd(d.oldDeposit)} → ${formatVnd(d.newDeposit)}`);
      }
      const effective = d.effectiveFrom ? ` (áp dụng từ ${formatMonthLabel(d.effectiveFrom)})` : "";
      return {
        title: `Điều khoản hợp đồng phòng ${d.roomName || ""} có thay đổi`,
        body: `${parts.join("; ") || "Chủ trọ đã cập nhật điều khoản hợp đồng"}${effective}.`,
      };
    },
  },

  // === HỆ THỐNG ===
  announcement: {
    category: "system",
    severity: "normal",
    defaultLink: "/tenant/notifications",
    render: (d = {}) => ({
      title: d.title || "Thông báo từ chủ trọ",
      body: d.content || d.body || "Bạn có thông báo mới từ ban quản lý nhà trọ.",
    }),
  },

  // === SỰ KIỆN PHÍA CHỦ TRỌ (tương thích tính năng không gia hạn) ===
  non_renewal_requested: {
    category: "contract",
    severity: "important",
    defaultLink: "/owner/contracts",
    render: (d = {}) => ({
      title: `Yêu cầu không gia hạn phòng ${d.roomName || ""}`,
      body:
        Number(d.unpaidInvoicesCount || 0) > 0
          ? `${d.tenantName || "Người thuê"} (phòng ${d.roomName || ""}) không gia hạn. Còn ${d.unpaidInvoicesCount} hóa đơn chưa thanh toán, tổng ${formatVnd(d.unpaidInvoicesTotal)}.`
          : `${d.tenantName || "Người thuê"} (phòng ${d.roomName || ""}) không gia hạn. Không có hóa đơn chưa thanh toán.`,
    }),
  },
  non_renewal_withdrawn: {
    category: "contract",
    severity: "normal",
    defaultLink: "/owner/contracts",
    render: (d = {}) => ({
      title: `Người thuê rút yêu cầu không gia hạn phòng ${d.roomName || ""}`,
      body:
        Number(d.unpaidInvoicesCount || 0) > 0
          ? `${d.tenantName || "Người thuê"} (phòng ${d.roomName || ""}) đã rút lại yêu cầu không gia hạn. Còn ${d.unpaidInvoicesCount} hóa đơn chưa thanh toán, tổng ${formatVnd(d.unpaidInvoicesTotal)}.`
          : `${d.tenantName || "Người thuê"} (phòng ${d.roomName || ""}) đã rút lại yêu cầu không gia hạn.`,
    }),
  },
  non_renewal_auto_acknowledged: {
    category: "contract",
    severity: "important",
    defaultLink: "/owner/contracts",
    render: (d = {}) => ({
      title: `Tự động xác nhận không gia hạn phòng ${d.roomName || ""}`,
      body: `Yêu cầu không gia hạn phòng ${d.roomName || ""} đã tự động xác nhận do tới ngưỡng trước hạn ${d.autoAckDays || 7} ngày.`,
    }),
  },
  contract_expired_with_debt: {
    category: "contract",
    severity: "urgent",
    defaultLink: "/owner/contracts",
    render: (d = {}) => ({
      title: `Hợp đồng phòng ${d.roomName || ""} hết hạn còn nợ`,
      body: `Còn ${d.unpaidInvoicesCount || 0} hóa đơn chưa thanh toán (tổng ${formatVnd(d.unpaidInvoicesTotal)}) cần đối soát lúc trả phòng.`,
    }),
  },
};

export const renderNotificationContent = (doc) => {
  const cfg = NOTIFICATION_CONFIG[doc.type];
  if (cfg) {
    const rendered = cfg.render(doc.data || {});
    return {
      title: rendered.title,
      body: rendered.body,
    };
  }
  return {
    title: "Thông báo mới",
    body: doc.message || "",
  };
};
