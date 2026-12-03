import connectDb from "../db/st_db.js";
const createAdmin_model= async()=>{
    const adminAccountStatusQuery=`
    ALTER TABLE admin
    ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE
    
    `
    const adminModel_query=`
    CREATE TABLE IF NOT EXISTS admin(
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(300) NOT NULL,
    email VARCHAR(300) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role VARCHAR(30) NOT NULL DEFAULT 'admin'
    CHECK(role IN('admin', 'super_admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP 
    )
    `; 
    try {
        await connectDb.query(adminAccountStatusQuery);
        await connectDb.query(adminModel_query);
        console.log("admin table created sucessfuly")
       
    } catch (error) {
        console.error("error creating admin model",error.message)
        throw error
        
    } 

}


export const findAdminByEmail=async(email)=>{
    const query=`
      SELECT  id,full_name,password_hash,email,role,is_active
      FROM admin
      WHERE email=$1
    `;
    const result=await connectDb.query(query,[email])
    return result.rows[0]??null
}
export const createAdmin=async(
    full_name,email,password_hash,role='admin'
)=>{
    const query=`
     INSERT INTO admin(
     full_name,email,password_hash,role
     
     )
    VALUES($1,$2,$3,$4)
    RETURNING full_name,email,role,created_at
    `;
    const values=[full_name,email,password_hash,role];
    const result=await connectDb.query(query,values)
    return result.rows[0]??null;
    

}
export const getAllAdmins=async(is_active = null,
    limit=20,
    offset=0,
    search="",
      sortBy = "created_at",
    order = "DESC"//sorting data
)=>{
   // Allowed columns for sorting
    const allowedSortColumns = {
        id: "id",
        full_name: "full_name",
        created_at: "created_at"
    };

    // Validate sorting column
    const sortColumn = allowedSortColumns[sortBy];

    if (!sortColumn) {
        throw new Error("Invalid sorting column");
    }

    // Validate sorting direction
    const sortOrder = order === "ASC" ? "ASC" : "DESC";

    const query = `
        SELECT id, full_name, email, role, is_active, created_at
        FROM admin
        WHERE ($1::BOOLEAN IS NULL OR is_active = $1)
        AND (
            full_name ILIKE $2
            OR email ILIKE $2
        )
        ORDER BY ${sortColumn} ${sortOrder}
        LIMIT $3::INTEGER
        OFFSET $4::INTEGER
    `;
   
    const allAdmin = await connectDb.query(query, [
        is_active,
        `%${search}%`,
        limit,
        offset
    ]);

    return allAdmin.rows;

}
export const countAllAdmins = async (
    is_active = null,
    search = ""
) => {
    const query = `
        SELECT COUNT(*) AS total
        FROM admin
        WHERE ($1::BOOLEAN IS NULL OR is_active = $1)
        AND (
            full_name ILIKE $2
            OR email ILIKE $2
        )
    `;

    const result = await connectDb.query(query, [
        is_active,
        `%${search}%`
    ]);

    return Number(result.rows[0].total);
};
export const findAdminById=async(id)=>{
    const query=`
      SELECT id,role,full_name,email,is_active,created_at
      FROM admin
      WHERE id=$1
    `;
    const result=await connectDb.query(query,[id]);
    return result.rows[0]??null;
}

export const updateAdminById=async(id,adminData)=>{
    const {full_name,email}=adminData
    const query=`
       UPDATE admin
       SET full_name=$1,
       email=$2
       WHERE id=$3
       RETURNING id,role,full_name,email,is_active,created_at
    `;
    const result=await connectDb.query(query,[full_name,email,id]);
    return result.rows[0]??null

}
export const deleteAdminById = async (id) => {
    const query = `
        DELETE FROM admin
        WHERE id = $1
        RETURNING id, full_name, email, role,is_active
    `;

    const result = await connectDb.query(query, [id]);

    return result.rows[0] ?? null;
};
export const findAdminByIdForPassword = async (id) => {
    const query = `
        SELECT id, password_hash
        FROM admin
        WHERE id = $1
    `;

    const result = await connectDb.query(query, [id]);
    return result.rows[0] ?? null;
};
export const updateAdminPassword=async(id,password_hash)=>{
    const query=`
      UPDATE admin
      SET password_hash=$1
      WHERE id=$2
       RETURNING id, full_name, email, role
    `;
    const result=await connectDb.query(query,[password_hash,id]);
    return result.rows[0]??null
}
export const deactivateAdminAccountById=async(id)=>{
    const query=`
    UPDATE admin
    SET is_active=FALSE
    WHERE id=$1
    RETURNING id, full_name, email, role, is_active
    `;

    const result = await connectDb.query(query, [id]);

    return result.rows[0] ?? null;

}
export const reactivateAdminById = async (id) => {
    const query = `
        UPDATE admin
        SET is_active = TRUE
        WHERE id = $1
        RETURNING id, full_name, email, role, is_active
    `;

    const result = await connectDb.query(query, [id]);

    return result.rows[0] ?? null;
};
export const getAllAdminStatistics=async()=>{
    const query=`
    SELECT 
    COUNT(*)AS total_admins,
    COUNT(*)FILTER(WHERE is_active=TRUE)AS active_admins,
    COUNT(*)FILTER(WHERE is_active=FALSE)AS inactive_admins,
    COUNT(*)FILTER(WHERE role='super_admin')AS super_admins
    FROM admin

    
    `;
    const result=await connectDb.query(query);
    return result.rows[0]??null
}

// Get all academic periods
export const getAllAcademicPeriods = async () => {
    const query = `
        SELECT
            id,
            academic_year,
            term,
            is_active,
            start_date,
            end_date
        FROM academic_periods
        ORDER BY id DESC
    `;

    const result = await connectDb.query(query);

    return result.rows;
};

// Get subjects assigned to a particular class
export const getClassSubjects = async (className) => {
    const query = `
        SELECT
            class_subjects.id AS class_subject_id,
            class_subjects.class_name,
            subjects.id AS subject_id,
            subjects.subject_name,
            class_subjects.teacher_id
        FROM class_subjects
        JOIN subjects
            ON class_subjects.subject_id = subjects.id
        WHERE class_subjects.class_name = $1
        ORDER BY subjects.id ASC
    `;

    const result = await connectDb.query(query, [className]);

    return result.rows;
};

export default createAdmin_model


