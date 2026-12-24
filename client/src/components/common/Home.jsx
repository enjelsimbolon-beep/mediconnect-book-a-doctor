import { Col, Container, Row } from "react-bootstrap";
import { Link } from "react-router-dom";
import PublicNav from "./PublicNav";
import { getUserData, homePath } from "../../utils/session";

const SLOTS = ["08:00", "08:30", "09:00", "09:30", "10:00", "10:30"];

export default function Home() {
  const user = getUserData();
  return (
    <>
      <PublicNav />
      <Container as="main" className="hero">
        <Row className="align-items-center g-5">
          <Col lg={6}>
            <h1>Book your doctor in a few clicks</h1>
            <p className="lead">
              Find a doctor near you, pick a free time, and send your medical documents before the visit.
            </p>
            <Link to={user ? homePath(user) : "/login"} className="btn btn-warning btn-lg">
              {user ? "Open my dashboard" : "Book your Doctor"}
            </Link>
          </Col>
          <Col lg={6}>
            {/* Booking card illustration */}
            <div className="hero-card" aria-hidden="true">
              <div className="hero-doctor">
                <span className="avatar">S</span>
                <div><b>Dr. Smith</b><br />Family Physician</div>
              </div>
              <div className="hero-slots">
                {SLOTS.map((s, i) => (
                  <span key={s} className={i === 2 ? "picked" : i === 4 || i === 1 ? "taken" : ""}>{s}</span>
                ))}
              </div>
              <div className="hero-done">Scheduled for 09:00</div>
            </div>
          </Col>
        </Row>
      </Container>
      <section className="about">
        <Container>
          <h2>About us</h2>
          <Row className="g-4">
            <Col md={4}>
              <h3>For patients</h3>
              <p>Search by specialty, location and date. You only see times that are really free, and you can move or cancel a visit yourself.</p>
            </Col>
            <Col md={4}>
              <h3>For doctors</h3>
              <p>Set your own hours and days off, review each request, and share visit summaries and prescriptions with your patients.</p>
            </Col>
            <Col md={4}>
              <h3>Verified by our team</h3>
              <p>Every doctor is reviewed by an admin before patients can book. Your medical documents are only open to you and your doctor.</p>
            </Col>
          </Row>
        </Container>
      </section>
    </>
  );
}
