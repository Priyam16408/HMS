import { useMemo, useState } from "react";
import { ErrorMessage, Field, Form, Formik } from "formik";
import * as Yup from "yup";
import { toast } from "react-toastify";
import {
  useCreateRoleMutation,
  useGetPermissionsQuery,
  useGetRolesQuery,
  useUpdateRoleMutation
} from "../../redux/api/hmsApi";
import PageHeader from "../../components/common/PageHeader";
import StatusBadge from "../../components/common/StatusBadge";

const roleSchema = Yup.object({
  name: Yup.string().trim().min(2).required("Role name is required"),
  description: Yup.string().max(300),
  permissions: Yup.array().of(Yup.string()),
  departmentScopedModules: Yup.array().of(Yup.string())
});

function apiError(error, fallback) {
  return error?.data?.error?.message || fallback;
}

export default function RolesPage() {
  const [editingRole, setEditingRole] = useState(null);
  const { data: roleData, isLoading: rolesLoading, error: rolesError } = useGetRolesQuery();
  const { data: permissionData, isLoading: permissionsLoading } = useGetPermissionsQuery();
  const [createRole, { isLoading: isCreating }] = useCreateRoleMutation();
  const [updateRole, { isLoading: isUpdating }] = useUpdateRoleMutation();
  const roles = roleData?.data?.roles || [];
  const permissions = permissionData?.data?.permissions || [];
  const groupedPermissions = useMemo(
    () => permissions.reduce((groups, permission) => {
      (groups[permission.module] ||= []).push(permission);
      return groups;
    }, {}),
    [permissions]
  );

  async function submit(values, helpers) {
    const body = {
      ...values,
      departmentScopedModules: values.departmentScopedModules.filter((module) =>
        permissions.some((permission) => permission.module === module && values.permissions.includes(permission._id))
      )
    };
    try {
      if (editingRole) {
        await updateRole({ roleId: editingRole._id, ...body }).unwrap();
        toast.success("Role updated.");
      } else {
        await createRole(body).unwrap();
        toast.success("Role created.");
      }
      helpers.resetForm();
      setEditingRole(null);
    } catch (error) {
      toast.error(apiError(error, "Unable to save role."));
    } finally {
      helpers.setSubmitting(false);
    }
  }

  async function handleDeactivate(role) {
    if (!window.confirm(`Disable the ${role.name} role?`)) return;
    try {
      await updateRole({ roleId: role._id, isActive: false }).unwrap();
      toast.success("Role disabled.");
    } catch (error) {
      toast.error(apiError(error, "Unable to disable role."));
    }
  }

  const initialValues = editingRole
    ? {
        name: editingRole.name,
        description: editingRole.description || "",
        permissions: editingRole.permissions.map((permission) => permission._id),
        departmentScopedModules: editingRole.departmentScopedModules || []
      }
    : { name: "", description: "", permissions: [], departmentScopedModules: [] };

  return (
    <div>
      <PageHeader eyebrow="Access management" title="Roles & permissions" />

      <section className="content-card mb-4">
        <h2>{editingRole ? `Edit ${editingRole.name}` : "Create a custom role"}</h2>
        {permissionsLoading ? <p className="text-muted">Loading permission catalog...</p> : (
          <Formik
            key={editingRole?._id || "new-role"}
            initialValues={initialValues}
            validationSchema={roleSchema}
            onSubmit={submit}
          >
            {({ isSubmitting, values }) => {
              const selectedModules = new Set(
                permissions.filter((permission) => values.permissions.includes(permission._id)).map((permission) => permission.module)
              );
              return (
                <Form noValidate>
                  <div className="row g-3 mb-4">
                    <div className="col-md-5">
                      <label className="form-label" htmlFor="role-name">Role name</label>
                      <Field id="role-name" name="name" className="form-control" />
                      <ErrorMessage name="name" component="div" className="field-error" />
                    </div>
                    <div className="col-md-7">
                      <label className="form-label" htmlFor="role-description">Description</label>
                      <Field id="role-description" name="description" className="form-control" />
                      <ErrorMessage name="description" component="div" className="field-error" />
                    </div>
                  </div>

                  <h3 className="h6">Permissions</h3>
                  <div className="permission-grid mb-4">
                    {Object.entries(groupedPermissions).map(([module, modulePermissions]) => (
                      <fieldset className="permission-module" key={module}>
                        <legend>{module.replaceAll("-", " ")}</legend>
                        <div className="d-flex flex-wrap gap-3">
                          {modulePermissions.map((permission) => (
                            <label className="form-check" key={permission._id}>
                              <Field className="form-check-input" type="checkbox" name="permissions" value={permission._id} />
                              <span className="form-check-label">{permission.action}</span>
                            </label>
                          ))}
                        </div>
                        <label className="form-check scope-control">
                          <Field
                            className="form-check-input"
                            type="checkbox"
                            name="departmentScopedModules"
                            value={module}
                            disabled={!selectedModules.has(module)}
                          />
                          <span className="form-check-label">Limit to assigned department</span>
                        </label>
                      </fieldset>
                    ))}
                  </div>
                  <ErrorMessage name="permissions" component="div" className="field-error" />
                  <div className="d-flex gap-2">
                    <button className="btn btn-primary" type="submit" disabled={isSubmitting || isCreating || isUpdating}>
                      {isSubmitting || isCreating || isUpdating ? "Saving..." : editingRole ? "Save changes" : "Create role"}
                    </button>
                    {editingRole && (
                      <button className="btn btn-outline-secondary" type="button" onClick={() => setEditingRole(null)}>
                        Cancel
                      </button>
                    )}
                  </div>
                </Form>
              );
            }}
          </Formik>
        )}
      </section>

      <section className="content-card">
        <h2>Hospital roles</h2>
        {rolesError && <div className="alert alert-danger">Unable to load roles. Check your access and try again.</div>}
        {rolesLoading ? <p className="text-muted">Loading roles...</p> : (
          <div className="table-responsive">
            <table className="table align-middle">
              <thead><tr><th>Role</th><th>Permissions</th><th>Access scope</th><th>Status</th><th /></tr></thead>
              <tbody>
                {roles.map((role) => (
                  <tr key={role._id}>
                    <td><strong>{role.name}</strong><div className="small text-muted">{role.description}</div></td>
                    <td>{role.isSystemAdmin ? "All permissions" : `${role.permissions.length} permissions`}</td>
                    <td>{role.departmentScopedModules?.length ? "Department-scoped" : "Hospital-wide"}</td>
                    <td><StatusBadge tone={role.isActive ? "success" : "danger"}>{role.isActive ? "active" : "inactive"}</StatusBadge></td>
                    <td className="text-end">
                      {!role.isSystemAdmin && (
                        <div className="d-inline-flex gap-2">
                          {role.isActive && <button className="btn btn-sm btn-outline-primary" onClick={() => setEditingRole(role)}>Edit</button>}
                          {role.isActive && <button className="btn btn-sm btn-outline-danger" onClick={() => handleDeactivate(role)}>Disable</button>}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {roles.length === 0 && <tr><td colSpan="5" className="text-center text-muted">No roles configured.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
