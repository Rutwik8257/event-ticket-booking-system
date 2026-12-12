import { Search } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";

import type {
    EventFilters as Filters,
} from "../../types";

interface Props {
  onSearch: (filters: Filters) => void;
  loading: boolean;
}

const initialValues = {
  name: "",
  venue: "",
  category: "",
  startDate: "",
  endDate: "",
  minPrice: "",
  maxPrice: "",
};

export default function EventFilters({
  onSearch,
  loading,
}: Props) {
  const [values, setValues] = useState(initialValues);

  function update(key: keyof typeof values, value: string) {
    setValues((previous) => ({ ...previous, [key]: value }));
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const filters: Filters = {};

    if (values.name.trim()) filters.name = values.name.trim();
    if (values.venue.trim()) filters.venue = values.venue.trim();

    if (values.category.trim()) {
      filters.category = values.category.trim();
    }

    if (values.startDate) {
      filters.startDate = new Date(
        `${values.startDate}T00:00:00`
      ).toISOString();
    }

    if (values.endDate) {
      filters.endDate = new Date(
        `${values.endDate}T23:59:59.999`
      ).toISOString();
    }

    if (values.minPrice !== "") {
      filters.minPrice = Math.round(Number(values.minPrice) * 100);
    }

    if (values.maxPrice !== "") {
      filters.maxPrice = Math.round(Number(values.maxPrice) * 100);
    }

    onSearch(filters);
  }

  return (
    <form onSubmit={handleSubmit} className="panel space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {(["name", "venue", "category"] as const).map((key) => (
          <label key={key}>
            <span className="field-label capitalize">{key}</span>
            <input
              className="input-field"
              placeholder={`Search by ${key}`}
              value={values[key]}
              onChange={(e) => update(key, e.target.value)}
            />
          </label>
        ))}

        <label>
          <span className="field-label">From date</span>
          <input
            className="input-field"
            type="date"
            value={values.startDate}
            onChange={(e) => update("startDate", e.target.value)}
          />
        </label>

        <label>
          <span className="field-label">To date</span>
          <input
            className="input-field"
            type="date"
            min={values.startDate || undefined}
            value={values.endDate}
            onChange={(e) => update("endDate", e.target.value)}
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label>
            <span className="field-label">Min price (₹)</span>
            <input
              className="input-field"
              type="number"
              min="0"
              step="0.01"
              value={values.minPrice}
              onChange={(e) => update("minPrice", e.target.value)}
            />
          </label>

          <label>
            <span className="field-label">Max price (₹)</span>
            <input
              className="input-field"
              type="number"
              min={values.minPrice || "0"}
              step="0.01"
              value={values.maxPrice}
              onChange={(e) => update("maxPrice", e.target.value)}
            />
          </label>
        </div>
      </div>

      <div className="flex gap-3">
        <button className="btn-primary" disabled={loading}>
          <Search size={16} />
          Search events
        </button>

        <button
          type="button"
          className="btn-secondary"
          disabled={loading}
          onClick={() => {
            setValues(initialValues);
            onSearch({});
          }}
        >
          Reset
        </button>
      </div>
    </form>
  );
}