import mongoose from "mongoose";
import { connectDatabase, disconnectDatabase } from "../config/db.js";
import { env } from "../config/env.js";
import { PERMISSION_CATALOG } from "../constants/rbac.js";
import Department from "../models/Department.js";
import Hospital from "../models/Hospital.js";
import Permission from "../models/Permission.js";
import Role from "../models/Role.js";
import User from "../models/User.js";
import { hashPassword } from "../services/authService.js";

async function seedAdmin() {
  if (!env.bootstrapAdminEmail || !env.bootstrapAdminPassword) {
    throw new Error("Set BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD before seeding");
  }

  await connectDatabase();
  await Promise.all([
    Hospital.init(),
    Department.init(),
    Permission.init(),
    Role.init(),
    User.init()
  ]);

  const hospital = await Hospital.findOneAndUpdate(
    { code: env.bootstrapHospitalCode },
    { $setOnInsert: { name: env.bootstrapHospitalName, code: env.bootstrapHospitalCode } },
    { new: true, upsert: true }
  );
  await Department.findOneAndUpdate(
    { hospitalId: hospital._id, code: "ADMIN" },
    { $setOnInsert: { hospitalId: hospital._id, name: "Administration", code: "ADMIN" } },
    { new: true, upsert: true }
  );

  await Permission.bulkWrite(
    PERMISSION_CATALOG.map((permission) => ({
      updateOne: {
        filter: { key: permission.key },
        update: { $setOnInsert: permission },
        upsert: true
      }
    }))
  );
  const permissions = await Permission.find().select("_id");

  let role = await Role.findOne({ hospitalId: hospital._id, slug: "super-admin" });
  if (!role) {
    role = await Role.create({
      hospitalId: hospital._id,
      name: "Super Admin",
      slug: "super-admin",
      description: "Initial hospital administrator with all permissions",
      permissions: permissions.map((permission) => permission._id),
      isSystemAdmin: true
    });
  } else if (role.isSystemAdmin) {
    role.permissions = permissions.map((permission) => permission._id);
    await role.save();
  }

  const existingAdmin = await User.findOne({
    hospitalId: hospital._id,
    email: env.bootstrapAdminEmail
  });
  if (existingAdmin) {
    console.log("Bootstrap administrator already exists; existing credentials were not changed");
    return;
  }

  const department = await Department.findOne({ hospitalId: hospital._id, code: "ADMIN" }).select("_id");
  await User.create({
    hospitalId: hospital._id,
    departmentId: department._id,
    role: role._id,
    firstName: env.bootstrapAdminFirstName,
    lastName: env.bootstrapAdminLastName,
    email: env.bootstrapAdminEmail,
    passwordHash: await hashPassword(env.bootstrapAdminPassword)
  });

  console.log(`Created initial administrator for hospital ${hospital.code}`);
}

seedAdmin()
  .catch((error) => {
    console.error("Administrator bootstrap failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await disconnectDatabase();
    }
  });
