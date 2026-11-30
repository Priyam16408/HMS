import { useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { toast } from "react-toastify";
import {
  useCreateUserMutation,
  useDeactivateUserMutation,
  useGetDepartmentsQuery,
  useGetRolesQuery,
  useGetUsersQuery
} from "../../redux/api/hmsApi";
import PageHeader from "../../components/common/PageHeader";
import StatusBadge from "../../components/common/StatusBadge";

const userSchema = Yup.object({
  firstName: Yup.string().trim().required("First name is required").max(80),
  lastName: Yup.string().trim().required("Last name is required").max(80),
  email: Yup.string().trim().email("Enter a valid email").required("Email is required"),
  phone: Yup.string().max(30),
  password: Yup.string().min(12, "Use at least 12 characters").required("Initial password is required"),
  roleId: Yup.string().required("Select a role"),
  departmentId: Yup.string()
});

function apiError(error, fallback) {
  return error?.data?.error?.message || fallback;
}

export default function UsersPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const { data, isLoading, error } = useGetUsersQuery({ page, limit: 10, search: search || undefined });
  const { data: roleData } = useGetRolesQuery();
  const { data: departmentData } = useGetDepartmentsQuery();
  const [createUser, { isLoading: isCreating }] = useCreateUserMutation();
  const [deactivateUser] = useDeactivateUserMutation();
  const users = data?.data || [];
  const meta = data?.meta;
  const roles = (roleData?.data?.roles || []).filter((role) => role.isActive && !role.isSystemAdmin);
  const departments = departmentData?.data?.departments || [];

  async function submit(values, helpers) {
    try {
      await createUser({
        ...values,
        email: values.email.trim().toLowerCase(),
        departmentId: values.departmentId || null
      }).unwrap();
      toast.success("User created.");
      helpers.resetForm();
      setShowForm(false);
    } catch (requestError) {
      toast.error(apiError(requestError, "Unable to create user."));
    } finally {
      helpers.setSubmitting(false);
    }
  }

  async function handleDeactivate(user) {
    if (!window.confirm(`Deactivate ${user.firstName} ${user.lastName}?`)) return;
    try {
      await deactivateUser(user._id).unwrap();
      toast.success("User deactivated.");
    } catch (requestError) {
      toast.error(apiError(requestError, "Unable to deactivate user."));
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Access management"
        title="Users"
        actions={
          <button className="btn btn-primary" onClick={() => setShowForm((value) => !value)}>
            {showForm ? "Close form" : "Add user"}
          </button>
        }
      />

      {showForm && (
        <section className="content-card mb-4">
          <h2>Create a user</h2>
          <Formik
            initialValues={{ firstName: "", lastName: "", email: "", phone: "", password: "", roleId: "", departmentId: "" }}
            validationSchema={userSchema}
            onSubmit={submit}
          >
            {({ isSubmitting }) => (
              <Form noValidate className="row g-3">
                <div className="col-md-6">
                  <label className="form-label" htmlFor="firstName">First name</label>
                  <Field id="firstName" name="firstName" className="form-control" />
                  <ErrorMessage name="firstName" component="div" className="field-error" />
                </div>
                <div className="col-md-6">
                  <label className="form-label" htmlFor="lastName">Last name</label>
                  <Field id="lastName" name="lastName" className="form-control" />
                  <ErrorMessage name="lastName" component="div" className="field-error" />
                </div>
                <div className="col-md-6">
                  <label className="form-label" htmlFor="user-email">Email</label>
                  <Field id="user-email" name="email" type="email" className="form-control" />
                  <ErrorMessage name="email" component="div" className="field-error" />
                </div>
                <div className="col-md-6">
                  <label className="form-label" htmlFor="phone">Phone</label>
                  <Field id="phone" name="phone" className="form-control" />
                  <ErrorMessage name="phone" component="div" className="field-error" />
                </div>
                <div className="col-md-6">
                  <label className="form-label" htmlFor="initial-password">Initial password</label>
                  <Field id="initial-password" name="password" type="password" autoComplete="new-password" className="form-control" />
                  <ErrorMessage name="password" component="div" className="field-error" />
                </div>
                <div className="col-md-6">
                  <label className="form-label" htmlFor="roleId">Role</label>
                  <Field as="select" id="roleId" name="roleId" className="form-select">
                    <option value="">Select a role</option>
                    {roles.map((role) => <option value={role._id} key={role._id}>{role.name}</option>)}
                  </Field>
                  <ErrorMessage name="roleId" component="div" className="field-error" />
                </div>
                <div className="col-md-6">
                  <label className="form-label" htmlFor="departmentId">Department</label>
                  <Field as="select" id="departmentId" name="departmentId" className="form-select">
                    <option value="">No department</option>
                    {departments.map((department) => (
                      <option value={department._id} key={department._id}>{department.name}</option>
                    ))}
                  </Field>
                </div>
                <div className="col-12">
                  <button className="btn btn-primary" type="submit" disabled={isSubmitting || isCreating}>
                    {isSubmitting || isCreating ? "Creating..." : "Create user"}
                  </button>
                </div>
              </Form>
            )}
          </Formik>
        </section>
      )}

      <section className="content-card">
        <div className="table-toolbar">
          <h2>Hospital accounts</h2>
          <input
            className="form-control table-search"
            aria-label="Search users"
            placeholder="Search name or email"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </div>
        {error && <div className="alert alert-danger">Unable to load users. Check your access and try again.</div>}
        {isLoading ? <p className="text-muted">Loading users...</p> : users.length === 0 ? (
          <p className="empty-state">No users found.</p>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table align-middle">
                <thead><tr><th>Name</th><th>Email</th><th>Department</th><th>Role</th><th>Status</th><th /></tr></thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user._id}>
                      <td>{user.firstName} {user.lastName}</td>
                      <td>{user.email}</td>
                      <td>{user.departmentId?.name || "—"}</td>
                      <td>{user.role?.name || "—"}</td>
                      <td><StatusBadge tone={user.status === "active" ? "success" : "danger"}>{user.status}</StatusBadge></td>
                      <td className="text-end">
                        {user.status === "active" && (
                          <button className="btn btn-sm btn-outline-danger" onClick={() => handleDeactivate(user)}>
                            Deactivate
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination-row">
              <span className="text-muted">{meta?.total || 0} accounts</span>
              <div className="d-flex gap-2">
                <button className="btn btn-sm btn-outline-secondary" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button>
                <span className="small align-self-center">Page {meta?.page || page} of {Math.max(meta?.totalPages || 1, 1)}</span>
                <button className="btn btn-sm btn-outline-secondary" disabled={page >= (meta?.totalPages || 1)} onClick={() => setPage((value) => value + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
