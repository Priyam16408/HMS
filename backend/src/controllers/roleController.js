import {
  createRole,
  listDepartments,
  listPermissions,
  listRoles,
  updateRole
} from "../services/roleService.js";

export async function getRoles(req, res) {
  const roles = await listRoles(req);
  res.status(200).json({ success: true, data: { roles } });
}

export async function getPermissions(req, res) {
  const permissions = await listPermissions();
  res.status(200).json({ success: true, data: { permissions } });
}

export async function postRole(req, res) {
  const role = await createRole(req, req.validated.body);
  res.status(201).json({ success: true, data: { role } });
}

export async function patchRole(req, res) {
  const role = await updateRole(req, req.params.roleId, req.validated.body);
  res.status(200).json({ success: true, data: { role } });
}

export async function getDepartments(req, res) {
  const departments = await listDepartments(req);
  res.status(200).json({ success: true, data: { departments } });
}
