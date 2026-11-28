import { useState } from "react";
import api from "../services/api";
import InputField from "./InputField";
import Button from "./Button";

const validate = ({ fullName, phone, message }) => {
  const errors = {};
  if (!fullName.trim()) errors.fullName = "Vui lòng nhập họ tên";
  if (!/^0\d{9}$/.test(phone)) errors.phone = "Số điện thoại gồm 10 số, bắt đầu bằng 0";
  if (!message.trim()) errors.message = "Vui lòng nhập nội dung";
  return errors;
};

const empty = { fullName: "", phone: "", email: "", message: "" };

const ContactForm = ({ roomId = null }) => {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState({ type: "", text: "" });
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    setResult({ type: "", text: "" });
    try {
      await api("/contacts", { method: "POST", body: { ...form, roomId } });
      setForm(empty);
      setResult({ type: "ok", text: "Gửi liên hệ thành công. Chủ trọ sẽ liên lạc với bạn." });
    } catch (err) {
      setResult({ type: "error", text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="max-w-md">
      <InputField label="Họ tên" name="fullName" value={form.fullName} onChange={handleChange} error={errors.fullName} />
      <InputField label="Số điện thoại" name="phone" value={form.phone} onChange={handleChange} error={errors.phone} />
      <InputField label="Email (không bắt buộc)" name="email" type="email" value={form.email} onChange={handleChange} />
      <div className="mb-4">
        <label htmlFor="message" className="mb-1 block text-sm font-medium">Nội dung</label>
        <textarea
          id="message"
          name="message"
          rows="3"
          value={form.message}
          onChange={handleChange}
          className="w-full rounded border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-800"
        />
        {errors.message && <p className="mt-1 text-sm text-red-600">{errors.message}</p>}
      </div>
      {result.text && (
        <p className={`mb-3 text-sm ${result.type === "ok" ? "text-green-600" : "text-red-600"}`}>{result.text}</p>
      )}
      <Button type="submit" disabled={submitting}>{submitting ? "Đang gửi..." : "Gửi liên hệ"}</Button>
    </form>
  );
};

export default ContactForm;