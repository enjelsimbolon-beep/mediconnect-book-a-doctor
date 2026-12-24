import { useState } from "react";
import { Alert, Button, Col, Row } from "react-bootstrap";
import { Form, Input, InputNumber, TimePicker } from "antd";
import api, { run } from "../../utils/api";

const must = (label) => [{ required: true, message: `${label} is required` }];

export function DoctorFields() {
  return (
    <>
      <h2>Personal details</h2>
      <Row>
        <Col md={6} xl={4}><Form.Item label="Full Name" name="fullName" rules={must("Full name")}><Input /></Form.Item></Col>
        <Col md={6} xl={4}><Form.Item label="Phone" name="phone" rules={must("Phone")}><Input /></Form.Item></Col>
        <Col md={6} xl={4}><Form.Item label="Email" name="email" rules={[...must("Email"), { type: "email" }]}><Input /></Form.Item></Col>
        <Col md={6} xl={4}><Form.Item label="Address" name="address" rules={must("Address")}><Input placeholder="Clinic address and city" /></Form.Item></Col>
      </Row>
      <h2>Professional details</h2>
      <Row>
        <Col md={6} xl={4}><Form.Item label="Specialization" name="specialization" rules={must("Specialization")}><Input placeholder="Example: Family Physician" /></Form.Item></Col>
        <Col md={6} xl={4}><Form.Item label="Experience (years)" name="experience" rules={must("Experience")}><InputNumber min={0} max={80} className="w-100" /></Form.Item></Col>
        <Col md={6} xl={4}><Form.Item label="Fees (Rp)" name="fees" rules={must("Fees")}><InputNumber min={0} step={10000} className="w-100" /></Form.Item></Col>
        <Col md={6} xl={4}><Form.Item label="Timings" name="timings" rules={must("Timings")}><TimePicker.RangePicker format="HH:mm" minuteStep={30} className="w-100" /></Form.Item></Col>
      </Row>
    </>
  );
}

export const timingsToText = (range) => range.map((t) => t.format("HH:mm"));

export default function ApplyDoctor({ user, refreshUser }) {
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (values) => {
    setBusy(true);
    const doctor = { ...values, timings: timingsToText(values.timings) };
    if (await run(api.post("/api/user/registerdoc", { doctor }))) await refreshUser();
    setBusy(false);
  };

  return (
    <>
      <h1>Apply for doctor</h1>
      {user.doctor?.status === "pending" ? (
        <Alert variant="info">Your application was sent. We will notify you once an admin has reviewed it.</Alert>
      ) : (
        <>
          {user.doctor?.status === "rejected" && <Alert variant="warning">Your last application was rejected. You can correct your details and apply again.</Alert>}
          <Form layout="vertical" onFinish={handleSubmit} initialValues={{ fullName: user.fullName, phone: user.phone, email: user.email }}>
            <DoctorFields />
            <Button type="submit" disabled={busy}>{busy ? "Sending..." : "Submit"}</Button>
          </Form>
        </>
      )}
    </>
  );
}
