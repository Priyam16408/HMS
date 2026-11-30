import Department from "../models/Department.js";
import LoginActivity from "../models/LoginActivity.js";
import Role from "../models/Role.js";
import User from "../models/User.js";
import Patient from "../models/Patient.js";
import { ApiError } from "../utils/ApiError.js";

const DAY_IN_MS = 24 * 60 * 60 * 1000;

function utcDayStart(date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function createDailySeries(start, days, groupedData) {
  const series = Array.from({ length: days }, (_, index) => {
    const date = new Date(start.getTime() + index * DAY_IN_MS);
    return {
      date: date.toISOString().slice(0, 10),
      label: new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" })
        .format(date),
      successfulLogins: 0,
      failedLogins: 0,
      accountsCreated: 0,
      patientsRegistered: 0
    };
  });
  const byDate = new Map(series.map((entry) => [entry.date, entry]));

  for (const entry of groupedData) {
    const point = byDate.get(entry._id.date);
    if (!point) continue;
    if (entry._id.kind === "login") {
      point[entry._id.succeeded ? "successfulLogins" : "failedLogins"] = entry.count;
    } else if (entry._id.kind === "account") {
      point.accountsCreated = entry.count;
    } else {
      point.patientsRegistered = entry.count;
    }
  }
  return series;
}

export async function getDashboardOverview(req) {
  const hospitalId = req.user.hospitalId._id;
  const departmentId = req.permissionScope === "department" ? req.user.departmentId?._id : null;
  if (req.permissionScope === "department" && !departmentId) {
    throw ApiError.forbidden("No department is assigned to this account");
  }

  const accountFilter = { hospitalId };
  if (departmentId) accountFilter.departmentId = departmentId;
  const patientReadPermission = req.user.role.isSystemAdmin ||
    req.user.role.permissions.some((permission) => permission.module === "patients" && permission.action === "read");
  const patientDepartmentScoped = req.user.role.departmentScopedModules.includes("patients");
  const patientDepartmentId = patientDepartmentScoped
    ? req.user.departmentId?._id
    : null;
  const canReadPatients = patientReadPermission && (!patientDepartmentScoped || Boolean(patientDepartmentId));
  const patientFilter = { hospitalId, deletedAt: null };
  if (patientDepartmentId) patientFilter.departmentIds = patientDepartmentId;
  if (patientDepartmentScoped && !patientDepartmentId) patientFilter._id = null;
  const periodStart = utcDayStart(new Date(Date.now() - 6 * DAY_IN_MS));
  const now = new Date();
  const loginMatch = { hospitalId, createdAt: { $gte: periodStart, $lte: now } };
  if (departmentId) loginMatch.departmentId = departmentId;

  const departmentFilter = { hospitalId, isActive: true };
  if (departmentId) departmentFilter._id = departmentId;

  const [
    activeUsers,
    inactiveUsers,
    roleIds,
    departments,
    trend,
    registeredPatients
  ] = await Promise.all([
    User.countDocuments({ ...accountFilter, status: "active" }),
    User.countDocuments({ ...accountFilter, status: "inactive" }),
    departmentId
      ? User.distinct("role", { ...accountFilter, status: "active" })
      : Role.distinct("_id", { hospitalId, isActive: true }),
    Department.countDocuments(departmentFilter),
    Promise.all([
      LoginActivity.aggregate([
        { $match: loginMatch },
        {
          $group: {
            _id: {
              date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" } },
              kind: { $literal: "login" },
              succeeded: "$succeeded"
            },
            count: { $sum: 1 }
          }
        }
      ]),
      User.aggregate([
        { $match: { ...accountFilter, createdAt: { $gte: periodStart, $lte: now } } },
        {
          $group: {
            _id: {
              date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" } },
              kind: { $literal: "account" }
            },
            count: { $sum: 1 }
          }
        }
      ]),
      canReadPatients ? Patient.aggregate([
        { $match: { ...patientFilter, createdAt: { $gte: periodStart, $lte: now } } },
        {
          $group: {
            _id: {
              date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" } },
              kind: { $literal: "patient" }
            },
            count: { $sum: 1 }
          }
        }
      ]) : Promise.resolve([])
    ]),
    canReadPatients ? Patient.countDocuments(patientFilter) : Promise.resolve(null)
  ]);

  const activeRoles = await Role.countDocuments({
    hospitalId,
    isActive: true,
    _id: { $in: roleIds }
  });
  const [loginTrend, accountTrend, patientTrend] = trend;
  const todayKey = utcDayStart(now).toISOString().slice(0, 10);
  const todayActivity = loginTrend
    .filter((entry) => entry._id.date === todayKey)
    .reduce((total, entry) => total + entry.count, 0);

  return {
    generatedAt: now.toISOString(),
    scope: departmentId ? "department" : "hospital",
    metrics: {
      activeUsers,
      inactiveUsers,
      registeredPatients,
      activeRoles,
      departments,
      authenticationEventsToday: todayActivity
    },
    activity: createDailySeries(periodStart, 7, [...loginTrend, ...accountTrend, ...patientTrend])
  };
}

export { createDailySeries, utcDayStart };
