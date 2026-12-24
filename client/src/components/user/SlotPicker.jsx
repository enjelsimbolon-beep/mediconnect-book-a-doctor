import { DatePicker } from "antd";
import { Spinner } from "react-bootstrap";
import dayjs from "dayjs";
import useFetch from "../../utils/useFetch";

// Pick a date, then a time that is really free (live data from the server)
function Slots({ doctorId, date, time, onTime }) {
  const slots = useFetch(`/api/user/getslots?doctorId=${doctorId}&date=${date}`);
  if (slots.error) return <p className="text-danger">{slots.error}</p>;
  if (slots.loading) return <Spinner size="sm" aria-label="Loading times" />;
  if (!slots.data.length) return <p className="text-secondary mb-0">No free times on this day. Please pick another date.</p>;
  return (
    <div className="slots" role="group" aria-label="Free times">
      {slots.data.map((s) => (
        <button type="button" key={s} aria-pressed={s === time} onClick={() => onTime(s)}>{s}</button>
      ))}
    </div>
  );
}

export default function SlotPicker({ doctorId, workDays, value, onChange }) {
  const { date, time } = value;
  return (
    <>
      <label className="form-label" htmlFor="visit-date">Date</label>
      <DatePicker
        id="visit-date" className="w-100 mb-3" inputReadOnly value={date ? dayjs(date) : null}
        getPopupContainer={(el) => el.parentElement}
        onChange={(d) => onChange({ date: d?.format("YYYY-MM-DD") || "", time: "" })}
        disabledDate={(d) => d.isBefore(dayjs(), "day") || d.isAfter(dayjs().add(90, "day")) || (workDays && !workDays.includes(d.day()))}
      />
      {date && (
        <>
          <div className="form-label">Time</div>
          <Slots doctorId={doctorId} date={date} time={time} onTime={(t) => onChange({ date, time: t })} />
        </>
      )}
    </>
  );
}
