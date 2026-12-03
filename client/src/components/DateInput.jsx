import { useEffect, useState } from 'react';

// "2026-06-30" -> "30/06/2026"
export const formatDate = (iso) => {
  if (!iso) return '';
  const [y, m, d] = String(iso).slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
};

// "30/06/2026" -> "2026-06-30" (null nếu không phải ngày có thật)
const toIso = (text) => {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!match) return null;
  const [, d, m, y] = match;
  const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
  const valid =
    date.getUTCFullYear() === Number(y) &&
    date.getUTCMonth() === Number(m) - 1 &&
    date.getUTCDate() === Number(d);
  return valid ? `${y}-${m}-${d}` : null;
};

// Tự chèn dấu "/" khi gõ: 30062026 -> 30/06/2026
const mask = (raw) => {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
};

export default function DateInput({ id, value, onChange, className }) {
  const [text, setText] = useState(formatDate(value));

  // Đồng bộ khi form bị reset từ bên ngoài
  useEffect(() => {
    if (value !== toIso(text)) setText(formatDate(value));
  }, [value]);

  const handleChange = (e) => {
    const next = mask(e.target.value);
    setText(next);
    onChange(toIso(next) || '');
  };

  return (
    <input
      id={id}
      type="text"
      inputMode="numeric"
      placeholder="dd/mm/yyyy"
      maxLength={10}
      className={className}
      value={text}
      onChange={handleChange}
    />
  );
}