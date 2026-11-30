import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiPlus, FiSearch, FiUser } from "react-icons/fi";
import { toast } from "react-toastify";
import PageHeader from "../../components/common/PageHeader";
import { EmptyState, ErrorState, LoadingState } from "../../components/common/FeedbackState";
import PatientForm from "../../components/patients/PatientForm";
import {
  useCreatePatientMutation,
  useDeletePatientMutation,
  useGetDepartmentsQuery,
  useGetMeQuery,
  useGetPatientsQuery
} from "../../redux/api/hmsApi";

const pageSize = 20;

function displayDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat(undefined, { year: "numeric", month: "short", day: "numeric" })
    .format(new Date(value));
}

function apiError(error, fallback) {
  return error?.data?.error?.message || fallback;
}

export default function PatientsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sexAtBirth, setSexAtBirth] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [createdFrom, setCreatedFrom] = useState("");
  const [createdTo, setCreatedTo] = useState("");
  const [showRegistration, setShowRegistration] = useState(false);
  const { data, isLoading, isFetching, error, refetch } = useGetPatientsQuery({
    page,
    limit: pageSize,
    search: debouncedSearch || undefined,
    sexAtBirth: sexAtBirth || undefined,
    bloodGroup: bloodGroup || undefined,
    createdFrom: createdFrom || undefined,
    createdTo: createdTo || undefined
  });
  const [createPatient, { isLoading: isCreating }] = useCreatePatientMutation();
  const [deletePatient] = useDeletePatientMutation();
  const { data: departmentData } = useGetDepartmentsQuery();
  const departments = departmentData?.data?.departments || [];
  const { data: userResponse } = useGetMeQuery();
  const role = userResponse?.data?.user?.role;
  const canCreate = role?.isSystemAdmin ||
    role?.permissions?.some((permission) => permission.module === "patients" && permission.action === "create");
  const canDelete = role?.isSystemAdmin ||
    role?.permissions?.some((permission) => permission.module === "patients" && permission.action === "delete");
  const patients = data?.data || [];
  const meta = data?.meta;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  function resetFilters() {
    setSearch("");
    setDebouncedSearch("");
    setSexAtBirth("");
    setBloodGroup("");
    setCreatedFrom("");
    setCreatedTo("");
    setPage(1);
  }

  async function submitRegistration(values, helpers) {
    try {
      const result = await createPatient(values).unwrap();
      toast.success(`Patient registered. UHID: ${result.data.patient.uhid}`);
      helpers.resetForm();
      setShowRegistration(false);
      setPage(1);
      setDebouncedSearch("");
      setSearch("");
    } catch (requestError) {
      toast.error(apiError(requestError, "Unable to register patient."));
    } finally {
      helpers.setSubmitting(false);
    }
  }

  async function handleDelete(patient) {
    if (!window.confirm(`Archive patient ${patient.uhid}? Their record will be hidden from standard searches.`)) return;
    try {
      await deletePatient(patient._id).unwrap();
      toast.success(`Patient ${patient.uhid} archived.`);
    } catch (requestError) {
      toast.error(apiError(requestError, "Unable to archive patient."));
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Patient services"
        title="Patients"
        description="Search and manage centralized hospital patient records."
        actions={canCreate && (
          <button className="btn btn-primary d-inline-flex align-items-center gap-2" onClick={() => setShowRegistration((value) => !value)}>
            <FiPlus /> {showRegistration ? "Close form" : "Register patient"}
          </button>
        )}
      />

      {showRegistration && (
        <section className="content-card patient-registration-card mb-4">
          <h2>New patient registration</h2>
          <p className="text-muted">A unique UHID is assigned automatically when the record is saved.</p>
          <PatientForm departments={departments} onSubmit={submitRegistration} onCancel={() => setShowRegistration(false)} submitting={isCreating} />
        </section>
      )}

      <section className="content-card">
        <div className="patient-list-toolbar">
          <div className="patient-search">
            <FiSearch aria-hidden="true" />
            <input
              className="form-control"
              aria-label="Search patients"
              placeholder="Search UHID, name, phone or email"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <span className="small text-muted">{meta?.total ?? "—"} records</span>
        </div>

        <div className="patient-filter-grid">
          <label>
            <span>Sex at birth</span>
            <select className="form-select" value={sexAtBirth} onChange={(event) => { setSexAtBirth(event.target.value); setPage(1); }}>
              <option value="">All</option><option value="female">Female</option><option value="male">Male</option>
              <option value="intersex">Intersex</option><option value="unknown">Unknown</option>
            </select>
          </label>
          <label>
            <span>Blood group</span>
            <select className="form-select" value={bloodGroup} onChange={(event) => { setBloodGroup(event.target.value); setPage(1); }}>
              <option value="">All</option>
              {["unknown", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((item) => (
                <option value={item} key={item}>{item === "unknown" ? "Unknown" : item}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Registered from</span>
            <input className="form-control" type="date" value={createdFrom} max={createdTo || undefined}
              onChange={(event) => { setCreatedFrom(event.target.value); setPage(1); }} />
          </label>
          <label>
            <span>Registered to</span>
            <input className="form-control" type="date" value={createdTo} min={createdFrom || undefined}
              onChange={(event) => { setCreatedTo(event.target.value); setPage(1); }} />
          </label>
          <button className="btn btn-link align-self-end text-decoration-none" type="button" onClick={resetFilters}>Clear filters</button>
        </div>

        {error ? (
          <ErrorState
            title={error.status === 403 ? "Patient access not granted" : "Unable to load patients"}
            message={error.status === 403 ? "Ask your administrator for patient read access." : "Check your connection and try again."}
            onRetry={refetch}
          />
        ) : isLoading ? (
          <LoadingState label="Loading patient records..." />
        ) : patients.length === 0 ? (
          <EmptyState
            title="No patients found"
            message={debouncedSearch ? "Try another search or clear the filters." : "Register a patient to get started."}
          />
        ) : (
          <>
            <div className="table-responsive">
              <table className="table patient-table align-middle">
                <thead>
                  <tr><th>Patient</th><th>UHID</th><th>Date of birth</th><th>Contact</th><th>Registered</th><th /></tr>
                </thead>
                <tbody>
                  {patients.map((patient) => (
                    <tr key={patient._id}>
                      <td>
                        <Link className="patient-name-link" to={`/patients/${patient._id}`}>
                          <span className="patient-avatar"><FiUser /></span>
                          <span><strong>{patient.firstName} {patient.lastName}</strong>
                            {patient.preferredName && <small>Preferred: {patient.preferredName}</small>}
                          </span>
                        </Link>
                      </td>
                      <td><span className="uhid-chip">{patient.uhid}</span></td>
                      <td>{displayDate(patient.dateOfBirth)}</td>
                      <td>{patient.phone || patient.email || "—"}</td>
                      <td>{displayDate(patient.createdAt)}</td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-2">
                          <Link className="btn btn-sm btn-outline-primary" to={`/patients/${patient._id}`}>View</Link>
                          {canDelete && <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(patient)}>Archive</button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination-row">
              <span className="text-muted small">{isFetching ? "Updating..." : `${meta?.total || 0} patient records`}</span>
              <div className="d-flex gap-2 align-items-center">
                <button className="btn btn-sm btn-outline-secondary" disabled={page <= 1 || isFetching} onClick={() => setPage((value) => value - 1)}>Previous</button>
                <span className="small">Page {meta?.page || page} of {Math.max(meta?.totalPages || 1, 1)}</span>
                <button className="btn btn-sm btn-outline-secondary" disabled={page >= (meta?.totalPages || 1) || isFetching} onClick={() => setPage((value) => value + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
