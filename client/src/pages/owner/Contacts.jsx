import useFetch from "../../hooks/useFetch";
import Badge from "../../components/Badge";

const Contacts = () => {
  const { data, loading, error } = useFetch("/contacts");
  const contacts = data?.data ?? [];

  if (loading) return <p>Đang tải...</p>;
  if (error) return <p className="text-red-600">{error}</p>;
  if (contacts.length === 0) return <p className="text-gray-500">Chưa có liên hệ nào.</p>;

  return (
    <ul className="space-y-3">
      {contacts.map((c) => (
        <li key={c._id} className="rounded border border-gray-200 p-3 dark:border-gray-700">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium">{c.fullName} · {c.phone}</p>
            <Badge color={c.status === "Mới" ? "blue" : "gray"}>{c.status}</Badge>
          </div>
          {c.email && <p className="text-sm text-gray-500">{c.email}</p>}
          {c.roomId && <p className="text-sm">Quan tâm phòng: {c.roomId.name}</p>}
          <p className="mt-1 text-sm">{c.message}</p>
          <p className="mt-1 text-xs text-gray-500">{new Date(c.createdAt).toLocaleString("vi-VN")}</p>
        </li>
      ))}
    </ul>
  );
};

export default Contacts;