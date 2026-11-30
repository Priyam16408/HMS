import { useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FiArrowLeft, FiEdit2, FiPhone, FiMail, FiMapPin, FiAlertTriangle, FiDownload, FiFileText } from "react-icons/fi";
import { toast } from "react-toastify";
import PageHeader from "../../components/common/PageHeader";
import StatusBadge from "../../components/common/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../../components/common/FeedbackState";
import PatientForm from "../../components/patients/PatientForm";
import {
  useGetMeQuery,
  useGetPatientQuery,
  useGetPatientDocumentsQuery,
  useGetPatientVisitsQuery,
  useUploadPatientDocumentMutation,
  useDeletePatientDocumentMutation,
  useUpdatePatientMutation
} from "../../redux/api/hmsApi";

function displayDate(value) {
  if (!value) return "Not recorded";
  return new Intl.DateTimeFormat(undefined, { year: "numeric", month: "long", day: "numeric" })
    .format(new Date(value));
}

function apiError(error) {
  return error?.data?.error?.message || "Unable to update patient information.";
}

export default function PatientProfilePage() {
  const { patientId } = useParams();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const { data, isLoading, error, refetch } = useGetPatientQuery(patientId);
  const { data: visitData, isLoading: visitsLoading, error: visitsError } = useGetPatientVisitsQuery({
    patientId,
    page: 1,
    limit: 10
  });
  const { data: documentData, isLoading: documentsLoading, error: documentsError } = useGetPatientDocumentsQuery(patientId);
  const { data: userResponse } = useGetMeQuery();
  const [updatePatient, { isLoading: isUpdating }] = useUpdatePatientMutation();
  const [uploadDocument, { isLoading: isUploading }] = useUploadPatientDocumentMutation();
  const [deleteDocument] = useDeletePatientDocumentMutation();
  const fileInput = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const patient = data?.data?.patient;
  const role = userResponse?.data?.user?.role;
  const canUpdate = role?.isSystemAdmin ||
    role?.permissions?.some((permission) => permission.module === "patients" && permission.action === "update");
  const visits = visitData?.data || [];
  const documents = documentData?.data?.documents || [];
  const apiBase = import.meta.env.VITE_API_URL || "http://localhost:5000";

  async function submitUpdate(values, helpers) {
    try {
      await updatePatient({ patientId, ...values }).unwrap();
      toast.success("Patient record updated.");
      setEditing(false);
    } catch (requestError) {
      toast.error(apiError(requestError));
    } finally {
      helpers.setSubmitting(false);
    }
  }

  async function submitDocument(event) {
    event.preventDefault();
    if (!selectedFile) return;
    const formData = new FormData();
    formData.append("file", selectedFile);
    try {
      await uploadDocument({ patientId, formData }).unwrap();
      toast.success("Patient document uploaded.");
      setSelectedFile(null);
      if (fileInput.current) fileInput.current.value = "";
    } catch (requestError) {
      toast.error(requestError?.data?.error?.message || "Unable to upload patient document.");
    }
  }

  async function handleDeleteDocument(document) {
    if (!window.confirm(`Archive document "${document.originalName}"?`)) return;
    try {
      await deleteDocument({ patientId, documentId: document._id }).unwrap();
      toast.success("Patient document archived.");
    } catch (requestError) {
      toast.error(requestError?.data?.error?.message || "Unable to archive document.");
    }
  }

  if (isLoading) return <LoadingState label="Loading patient record..." />;
  if (error || !patient) {
    return (
      <ErrorState
        title={error?.status === 403 ? "Patient access not granted" : "Patient record unavailable"}
        message="The record may not exist, or you may not have access to view it."
        onRetry={refetch}
      />
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Patient profile"
        title={`${patient.firstName} ${patient.lastName}`}
        description={patient.preferredName ? `Preferred name: ${patient.preferredName}` : undefined}
        actions={
          <div className="d-flex gap-2">
            <Link to="/patients" className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"><FiArrowLeft /> Patient list</Link>
            {canUpdate && (
              <button className="btn btn-primary d-inline-flex align-items-center gap-2" onClick={() => setEditing((value) => !value)}>
                <FiEdit2 /> {editing ? "Close edit" : "Edit record"}
              </button>
            )}
          </div>
        }
      />

      <div className="patient-profile-identity content-card">
        <div>
          <span className="eyebrow">Unique health identifier</span>
          <strong className="profile-uhid">{patient.uhid}</strong>
        </div>
        <StatusBadge tone="success">Active record</StatusBadge>
        <div className="profile-quick-contact">
          {patient.phone && <span><FiPhone /> {patient.phone}</span>}
          {patient.email && <span><FiMail /> {patient.email}</span>}
          {(patient.address?.city || patient.address?.state) && (
            <span><FiMapPin /> {[patient.address.city, patient.address.state].filter(Boolean).join(", ")}</span>
          )}
        </div>
      </div>

      {editing && (
        <section className="content-card mb-4">
          <h2>Edit patient information</h2>
          <PatientForm patient={patient} onSubmit={submitUpdate} onCancel={() => setEditing(false)} submitting={isUpdating} />
        </section>
      )}

      <div className="patient-profile-grid">
        <section className="content-card">
          <h2>Demographics</h2>
          <dl className="detail-list">
            <div><dt>Date of birth</dt><dd>{displayDate(patient.dateOfBirth)}</dd></div>
            <div><dt>Sex at birth</dt><dd className="text-capitalize">{patient.sexAtBirth}</dd></div>
            <div><dt>Gender identity</dt><dd>{patient.genderIdentity || "Not recorded"}</dd></div>
            <div><dt>Blood group</dt><dd>{patient.bloodGroup === "unknown" ? "Not recorded" : patient.bloodGroup}</dd></div>
            <div><dt>Alternate phone</dt><dd>{patient.alternatePhone || "Not recorded"}</dd></div>
            <div><dt>Registered</dt><dd>{displayDate(patient.createdAt)}</dd></div>
          </dl>
        </section>

        <section className={`content-card ${patient.allergies.length ? "allergy-card" : ""}`}>
          <div className="section-heading">
            <div className="d-flex align-items-center gap-2">
              {patient.allergies.length > 0 && <FiAlertTriangle className="text-danger" />}
              <h2>Allergies</h2>
            </div>
            {patient.allergies.length > 0 && <StatusBadge tone="danger">{patient.allergies.length} recorded</StatusBadge>}
          </div>
          {patient.allergies.length ? (
            <ul className="clinical-list">
              {patient.allergies.map((allergy, index) => (
                <li key={`${allergy.substance}-${index}`}>
                  <strong>{allergy.substance}</strong>
                  <span>{allergy.reaction || "Reaction not recorded"} · {allergy.severity} severity</span>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No known allergies recorded" />}
        </section>

        <section className="content-card">
          <h2>Emergency contacts</h2>
          {patient.emergencyContacts.length ? (
            <ul className="clinical-list">
              {patient.emergencyContacts.map((contact, index) => (
                <li key={`${contact.phone}-${index}`}>
                  <strong>{contact.name}</strong>
                  <span>{[contact.relationship, contact.phone, contact.email].filter(Boolean).join(" · ")}</span>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No emergency contacts recorded" />}
        </section>

        <section className="content-card">
          <h2>Medical history</h2>
          {patient.medicalHistory.length ? (
            <ul className="clinical-list">
              {patient.medicalHistory.map((item, index) => (
                <li key={`${item.condition}-${index}`}>
                  <strong>{item.condition}</strong>
                  <span>{item.notes || "No additional notes"}</span>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No medical history recorded" />}
        </section>

        <section className="content-card patient-documents-card">
          <div className="section-heading">
            <div><h2>Patient documents</h2><p>Private, access-controlled files</p></div>
          </div>
          {canUpdate && (
            <form className="document-upload-form" onSubmit={submitDocument}>
              <label className="form-label" htmlFor="patient-document">Upload PDF, JPEG or PNG (max 10 MB)</label>
              <div className="d-flex flex-wrap gap-2">
                <input
                  ref={fileInput}
                  id="patient-document"
                  className="form-control"
                  type="file"
                  accept="application/pdf,image/jpeg,image/png"
                  onChange={(event) => setSelectedFile(event.target.files?.[0] || null)}
                />
                <button className="btn btn-primary" type="submit" disabled={!selectedFile || isUploading}>
                  {isUploading ? "Uploading..." : "Upload"}
                </button>
              </div>
              <p className="small text-muted mb-0 mt-2">Files are validated by content signature and are not publicly served.</p>
            </form>
          )}
          {documentsError ? (
            <ErrorState title="Documents unavailable" message="Patient demographics remain available." />
          ) : documentsLoading ? (
            <LoadingState label="Loading documents..." />
          ) : documents.length ? (
            <ul className="document-list">
              {documents.map((document) => (
                <li key={document._id}>
                  <span className="document-icon"><FiFileText /></span>
                  <span className="document-info">
                    <strong>{document.originalName}</strong>
                    <small>{(document.size / 1024).toFixed(0)} KB · {displayDate(document.createdAt)}</small>
                  </span>
                  <a
                    className="btn btn-sm btn-outline-primary"
                    href={`${apiBase}/api/patients/${patientId}/documents/${document._id}/download`}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Download ${document.originalName}`}
                  >
                    <FiDownload />
                  </a>
                  {canUpdate && (
                    <button className="btn btn-sm btn-outline-danger" onClick={() => handleDeleteDocument(document)}>
                      Archive
                    </button>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No documents attached" message="Patient documents can be uploaded here." />
          )}
        </section>

        <section className="content-card visit-history-card">
          <div className="section-heading">
            <div><h2>Visit history</h2><p>Linked clinical encounters for this patient</p></div>
            <span className="text-muted small">{visitData?.meta?.total || 0} visits</span>
          </div>
          {visitsError ? (
            <ErrorState title="Visit history unavailable" message="Patient demographics remain available." />
          ) : visitsLoading ? (
            <LoadingState label="Loading visits..." />
          ) : visits.length ? (
            <div className="table-responsive mt-3">
              <table className="table align-middle">
                <thead><tr><th>Date</th><th>Type</th><th>Department</th><th>Status</th></tr></thead>
                <tbody>{visits.map((visit) => (
                  <tr key={visit._id}>
                    <td>{displayDate(visit.startedAt)}</td>
                    <td className="text-uppercase">{visit.visitType}</td>
                    <td>{visit.departmentId?.name || "—"}</td>
                    <td><StatusBadge tone={visit.status === "completed" ? "success" : "neutral"}>{visit.status}</StatusBadge></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="No visits recorded yet" message="Appointments and encounters will appear here as clinical modules are added." />
          )}
        </section>
      </div>
    </div>
  );
}
