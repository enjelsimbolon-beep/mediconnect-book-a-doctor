import { useEffect, useState } from "react";
import { Button, Col, Row, Spinner } from "react-bootstrap";
import { Form, Input, Select } from "antd";
import api, { run } from "../../utils/api";

export const MEDICAL_LABELS = {
  dateOfBirth: "Date of birth", gender: "Gender", bloodType: "Blood type", address: "Address",
  allergies: "Allergies", conditions: "Medical conditions", medications: "Current medications",
  insurance: "Insurance", emergencyContact: "Emergency contact",
};
const choices = (list) => list.map((v) => ({ value: v, label: v || "Not set" }));
const INPUTS = {
  dateOfBirth: <Input type="date" />,
  gender: <Select options={choices(["", "Female", "Male"])} />,
  bloodType: <Select options={choices(["", "A", "B", "AB", "O"])} />,
};

export default function Profile({ user, refreshUser }) {
  const [busy, setBusy] = useState(false);
  // Load the latest data from the server once, so the form never starts from an old browser copy
  const [fresh, setFresh] = useState(null);
  useEffect(() => {
    api.post("/api/user/getuserdata").then(({ data }) => setFresh(data.data)).catch(() => setFresh(user));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async (values) => {
    setBusy(true);
    if (await run(api.post("/api/user/updateprofile", values))) await refreshUser();
    setBusy(false);
  };

  return (
    <>
      <h1>My profile</h1>
      <p className="text-secondary">Doctors you book with can read this before your visit.</p>
      {!fresh ? <div className="text-center py-5"><Spinner aria-label="Loading profile" /></div> : (
      <Form layout="vertical" onFinish={save} initialValues={{ fullName: fresh.fullName, phone: fresh.phone, medical: fresh.medical }}>
        <Row>
          <Col md={6} xl={4}><Form.Item label="Full name" name="fullName" rules={[{ required: true }]}><Input /></Form.Item></Col>
          <Col md={6} xl={4}><Form.Item label="Phone" name="phone" rules={[{ required: true }]}><Input /></Form.Item></Col>
          {Object.entries(MEDICAL_LABELS).map(([key, label]) => (
            <Col md={6} xl={4} key={key}><Form.Item label={label} name={["medical", key]}>{INPUTS[key] || <Input maxLength={500} />}</Form.Item></Col>
          ))}
        </Row>
        <Button type="submit" disabled={busy}>Save profile</Button>
      </Form>
      )}
    </>
  );
}
