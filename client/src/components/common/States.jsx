import { Alert, Button, Spinner } from "react-bootstrap";

// Shared loading / error / empty states for every list
export function Loadable({ loading, error, data, reload, empty, children }) {
  if (error) {
    return (
      <Alert variant="danger" className="d-flex justify-content-between align-items-center gap-3">
        {error} <Button size="sm" variant="outline-danger" onClick={reload}>Try again</Button>
      </Alert>
    );
  }
  if (loading && !data) return <div className="text-center py-5"><Spinner aria-label="Loading" /></div>;
  if (!data?.length) return <Alert variant="light" className="empty">{empty}</Alert>;
  return children;
}

const LABEL = { approved: "Scheduled" };

export function Status({ value, doctor }) {
  const label = (!doctor && LABEL[value]) || value;
  return <span className={`status status-${value}`}>{label}</span>;
}
