const FIELDS = [
  ["minPrice", "Giá từ (đ)"],
  ["maxPrice", "Giá đến (đ)"],
  ["minArea", "Diện tích từ (m²)"],
  ["maxArea", "Diện tích đến (m²)"],
];

const RoomFilterBar = ({ filters, onChange }) => (
  <form className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" onSubmit={(e) => e.preventDefault()}>
    {FIELDS.map(([name, label]) => (
      <div key={name}>
        <label htmlFor={name} className="mb-1 block text-sm font-medium">{label}</label>
        <input
          id={name}
          name={name}
          type="number"
          min="0"
          value={filters[name]}
          onChange={(e) => onChange(name, e.target.value)}
          className="w-full rounded border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-800"
        />
      </div>
    ))}
  </form>
);

export default RoomFilterBar;