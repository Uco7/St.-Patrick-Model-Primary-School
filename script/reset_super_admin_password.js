
import dotenv from "dotenv";

dotenv.config({ path: "../.env" });

const { default: connectDb } = await import("../src/db/st_db.js");

import bcrypt from "bcrypt";


const resetSuperAdminPassword = async () => {
    const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
    const password = process.env.ADMIN_PSW;

    if (!email || !password) {
        throw new Error("ADMIN_EMAIL or ADMIN_PSW is missing");
    }

    const password_hash = await bcrypt.hash(password, 12);

    const query = `
        UPDATE admin
        SET password_hash = $1
        WHERE email = $2
        AND role = 'super_admin'
        RETURNING id, full_name, email, role
    `;

    const result = await connectDb.query(query, [
        password_hash,
        email
    ]);

    if (result.rowCount === 0) {
        throw new Error("Super admin account was not found");
    }

    console.log("Super admin password updated successfully");
    console.log(result.rows[0]);
};

try {
    await resetSuperAdminPassword();
} catch (error) {
    console.error("Password reset failed:", error.message);
} finally {
    await connectDb.end();
}