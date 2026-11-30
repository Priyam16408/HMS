import { createUser, deactivateUser, getUser, listUsers, updateUser } from "../services/userService.js";

export async function getUsers(req, res) {
  const result = await listUsers(req, req.validated.query);
  res.status(200).json({ success: true, data: result.data, meta: result.meta });
}

export async function getUserById(req, res) {
  const user = await getUser(req, req.params.userId);
  res.status(200).json({ success: true, data: { user } });
}

export async function postUser(req, res) {
  const user = await createUser(req, req.validated.body);
  res.status(201).json({ success: true, data: { user } });
}

export async function patchUser(req, res) {
  const user = await updateUser(req, req.params.userId, req.validated.body);
  res.status(200).json({ success: true, data: { user } });
}

export async function deleteUser(req, res) {
  const user = await deactivateUser(req, req.params.userId);
  res.status(200).json({ success: true, data: { user } });
}
