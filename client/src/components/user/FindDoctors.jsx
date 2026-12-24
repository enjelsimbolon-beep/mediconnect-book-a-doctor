import { useEffect, useState } from "react";
import { Form } from "react-bootstrap";
import { DatePicker, Select } from "antd";
import dayjs from "dayjs";
import useFetch from "../../utils/useFetch";
import { Loadable } from "../common/States";
import DoctorList from "./DoctorList";

const EMPTY = { search: "", location: "", specialization: "", date: "" };

// Doctor search: name/specialty, location and a date that still has free slots
export default function FindDoctors({ onBooked }) {
  const [filter, setFilter] = useState(EMPTY);
  const [query, setQuery] = useState("");
  const set = (key) => (value) => setFilter((f) => ({ ...f, [key]: value || "" }));

  // Wait until the user stops typing before searching
  useEffect(() => {
    const timer = setTimeout(() => setQuery(new URLSearchParams(filter).toString()), 300);
    return () => clearTimeout(timer);
  }, [filter]);

  const doctors = useFetch(`/api/user/getalldoctorsu?${query}`);
  const filtered = Object.values(filter).some(Boolean);

  return (
    <>
      <h1>Find a doctor</h1>
      <div className="filters">
        <Form.Control aria-label="Search by name or specialty" placeholder="Name or specialty" value={filter.search} onChange={(e) => set("search")(e.target.value)} />
        <Form.Control aria-label="Location" placeholder="Location" value={filter.location} onChange={(e) => set("location")(e.target.value)} />
        <Select
          aria-label="Specialization" placeholder="All specializations" allowClear
          value={filter.specialization || undefined} onChange={set("specialization")}
          options={(doctors.body?.specializations || []).map((s) => ({ value: s, label: s }))}
        />
        <DatePicker
          aria-label="Available on" placeholder="Available on" inputReadOnly
          value={filter.date ? dayjs(filter.date) : null}
          onChange={(d) => set("date")(d?.format("YYYY-MM-DD"))}
          disabledDate={(d) => d.isBefore(dayjs(), "day") || d.isAfter(dayjs().add(90, "day"))}
        />
      </div>
      <Loadable {...doctors} empty={filtered ? "No doctor matches these filters. Try another date or location." : "No doctors are available yet."}>
        <div className="doctor-grid">
          {doctors.data?.map((d) => <DoctorList key={d._id} doctor={d} initialDate={filter.date} onBooked={onBooked} />)}
        </div>
      </Loadable>
    </>
  );
}
