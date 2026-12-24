import { useState } from "react";
import { Button } from "react-bootstrap";
import { Checkbox, DatePicker, Form, Tag } from "antd";
import dayjs from "dayjs";
import useFetch from "../../utils/useFetch";
import api, { run } from "../../utils/api";
import { DAYS } from "../../utils/format";
import { Loadable } from "../common/States";
import { DoctorFields, timingsToText } from "../user/ApplyDoctor";

// Days off: each picked date is added to the list at once and can be removed with ×
function DaysOff({ value = [], onChange }) {
  const add = (day) => {
    const date = day?.format("YYYY-MM-DD");
    if (date && !value.includes(date)) onChange([...value, date].sort());
  };
  return (
    <>
      <DatePicker
        id="daysOff" className="w-100 narrow" placeholder="Add a day off" value={null} onChange={add}
        disabledDate={(x) => x.isBefore(dayjs(), "day") || value.includes(x.format("YYYY-MM-DD"))}
      />
      <div className="d-flex flex-wrap gap-2 mt-2" aria-live="polite">
        {value.length === 0 && <span className="text-secondary">No days off</span>}
        {value.map((date) => (
          <Tag
            key={date} closable closeIcon={<span aria-label={`Remove ${date}`}>×</span>}
            onClose={(e) => { e.preventDefault(); onChange(value.filter((x) => x !== date)); }}
          >
            {dayjs(date).format("ddd, D MMM YYYY")}
          </Tag>
        ))}
      </div>
    </>
  );
}

// Doctor manages profile, working hours, working days and days off
export default function DoctorProfile({ refreshUser }) {
  const profile = useFetch("/api/doctor/profile");
  const [busy, setBusy] = useState(false);
  const d = profile.data;

  const save = async (values) => {
    setBusy(true);
    const body = {
      ...values,
      timings: timingsToText(values.timings),
      daysOff: values.daysOff || [],
    };
    if (await run(api.post("/api/doctor/updateprofile", body), "Profile updated")) refreshUser();
    setBusy(false);
  };

  return (
    <>
      <h1>Schedule and profile</h1>
      <Loadable {...profile} data={d && [d]} empty="Profile not found">
        {d && (
          <Form
            layout="vertical" onFinish={save}
            initialValues={{
              ...d,
              timings: d.timings.map((t) => dayjs(`2000-01-01T${t}`)),
              daysOff: d.daysOff,
            }}
          >
            <DoctorFields />
            <Form.Item label="Working days" name="workDays" rules={[{ required: true, message: "Choose at least one day" }]}>
              <Checkbox.Group options={DAYS.map((label, value) => ({ label, value }))} />
            </Form.Item>
            <Form.Item label="Days off" name="daysOff" extra="Patients cannot book on these dates. Appointments already made stay in place.">
              <DaysOff />
            </Form.Item>
            <Button type="submit" disabled={busy}>Save changes</Button>
          </Form>
        )}
      </Loadable>
    </>
  );
}
