import { useState } from "react";
import { Button, Form, Table } from "react-bootstrap";
import moment from "moment";
import useFetch from "../../utils/useFetch";
import api, { downloadFile, run } from "../../utils/api";
import { Loadable } from "../common/States";

export default function AddDocs() {
  const docs = useFetch("/api/user/getDocsforuser");
  const [file, setFile] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    const form = e.target;
    const formData = new FormData();
    formData.append("image", file);
    if (await run(api.post("/api/user/adddocs", formData))) {
      form.reset();
      setFile(null);
      docs.reload();
    }
  };

  return (
    <>
      <h1>My documents</h1>
      <p className="text-secondary">Files here are private. A doctor only sees the file you attach to a booking.</p>
      <Form onSubmit={submit} className="d-flex flex-wrap gap-2 mb-4 narrow">
        <Form.Control className="flex-grow-1 w-auto" aria-label="Choose a document" type="file" required accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" onChange={(e) => setFile(e.target.files[0])} />
        <Button type="submit" disabled={!file}>Add document</Button>
      </Form>
      <Loadable {...docs} empty="No documents yet.">
        <Table responsive hover>
          <thead><tr><th>File</th><th>Added</th><th>Action</th></tr></thead>
          <tbody>
            {docs.data?.map((d) => (
              <tr key={d.id}>
                <td>{d.filename}</td>
                <td>{moment(d.uploadedAt).format("D MMM YYYY")}</td>
                <td><Button size="sm" variant="outline-primary" onClick={() => downloadFile(`/api/user/getdocumentdownload?docId=${d.id}`, d.filename)}>Download</Button></td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Loadable>
    </>
  );
}
