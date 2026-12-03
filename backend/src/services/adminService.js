import { getMonthlyStudentStatisticsCont, getStudentGenderStatisticsCont } from "../controller/studentsController.js";
import {  countAllAdmins, createAdmin, deactivateAdminAccountById,
     deleteAdminById, findAdminByEmail,
     findAdminById, findAdminByIdForPassword,
      getAllAcademicPeriods,
      getAllAdmins, getAllAdminStatistics, 
       getClassSubjects, 
       reactivateAdminById, updateAdminById, 
     updateAdminPassword} from "../models/adminModel.js";
     import {getStudentStatistics} from "../models/studentsModel.js"
     import { getMonthlyRegisteredStudentStatistics_handuller, getRecentRegisteredStudents_handuller, getStudentAgeStatistics_handuller, getStudentGenderStatistics_handuller, getStudentsByClassStatistics_handuller } from "./studentsServices.js";

import bycript from "bcrypt";
import jwt from "jsonwebtoken";
import { countTotalTeachers } from "../models/teacherModel.js";
const createError=(message,statusCode=400)=>{
    const error=new Error(message);
    error.statusCode=statusCode;
    return error
}
export const adminLogin_handuller=async(email,password)=>{
    
        
                    if (!email || typeof email !== "string" || !email.trim()) {
                throw createError("Email address is required.",400);
            }

            const normalizedEmail = email.trim().toLowerCase();

            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

            if (!emailRegex.test(normalizedEmail)) {
                throw createError( "Please enter a valid email address.",400);
            }

                   if (typeof password !== "string" || password.length === 0) {
                          throw createError("Password is required.", 400);
                          }
            

            if (password.length < 8) {
                throw createError( "Password must be at least 8 characters long.",400);
            }

        const admin= await findAdminByEmail(normalizedEmail)
        if(!admin){
            throw createError("invailde email or password",401)
        }
        if (!admin.is_active) {
    throw createError( "Your admin account has been deactivated. Please contact the school administrator.",403);
}
     
        const passwordValid=await bycript.compare(
            password,
            admin.password_hash
        )

console.log("Admin found:", Boolean(admin));
console.log("Password valid:", passwordValid);
        if(!passwordValid){
            throw createError("valide email or password is required")
        }
        const token=jwt.sign(
            {role:admin.role},
            process.env.JWT_SECRET,
            {expiresIn:process.env.JWT_EXPIRES_IN||"1d",
            
                subject:String(admin.id),
                algorithm: "HS256"


            }
        )
        return ({
            admin:{

                id:admin.id,
                full_name:admin.full_name,
                email:admin.email,
                role:admin.role
            },
            token
        })
        
   
}
export const createAdminHandluler = async (full_name, email, password) => {

    if (!email || !password || !full_name) {
        throw createError(400, "All fields are required");
    }

    if (
        typeof password !== "string" ||
        typeof email !== "string" ||
        typeof full_name !== "string"
    ) {
        throw createError(400, "Valid fields are required");
    }

    if (
        !full_name.trim() ||
        !email.trim() ||
        !password.trim()
    ) {
        throw createError(400, "Fields cannot be empty");
    }

    // Normalize email
    const normalizeEmail = email.trim().toLowerCase();

    // Check whether this email already exists
    const existAdmin = await findAdminByEmail(normalizeEmail);

    if (existAdmin) {
        throw createError(
            409,
            "An admin with this email already exists"
        );
    }

    // Hash password
    const password_hash = await bycript.hash(password, 12);

    // Create admin
    const newAdmin = await createAdmin(
        full_name.trim(),
        normalizeEmail,
        password_hash,
        "admin"
    );

    console.log("Admin created successfully");

    return newAdmin;
};
export const getAllAdmin_handuler = async (
    is_active,
    page = 1,
    limit = 20,
    search = "",
    sortBy = "created_at",
    order = "DESC"
) => { 
    // Validate page
    const currentPage = Number(page);

    if (!Number.isInteger(currentPage) || currentPage < 1) {
        throw createError("Invalid page number", 400);
    }

    // Validate limit
    let pageLimit = Number(limit);

    if (!Number.isInteger(pageLimit) || pageLimit < 1) {
        throw createError("Invalid limit", 400);
    }

    // Maximum records per page
    pageLimit = Math.min(pageLimit, 100);

    // Validate active status
    let activeStatus = null;

    if (is_active === "true") {
        activeStatus = true;
    } else if (is_active === "false") {
        activeStatus = false;
    } else if (is_active !== undefined && is_active !== null) {
        throw createError("active status must be true or false", 400);
    }

    // Validate search
    if (typeof search !== "string") {
        throw createError("Search must be a text value", 400);
    }

    search = search.trim();

    // Validate sorting column
    const allowedSortColumns = ["id", "full_name", "created_at"];

    if (!allowedSortColumns.includes(sortBy)) {
        throw createError("Invalid sorting column", 400);
    }

    // Validate sorting direction
    order = order.toUpperCase();

    if (!["ASC", "DESC"].includes(order)) {
        throw createError("Order must be ASC or DESC", 400);
    }

    // Calculate offset
    const offset = (currentPage - 1) * pageLimit;

    // Get admins for the current page
    const admins = await getAllAdmins(
        activeStatus,
        pageLimit,
        offset,
        search,
        sortBy,
        order
    );

    // Count all matching admins
    const totalAdmins = await countAllAdmins(
        activeStatus,
        search
    );

    const totalPages = Math.ceil(totalAdmins / pageLimit);

    // Check if requested page exists
    if (totalAdmins > 0 && currentPage > totalPages) {
        throw createError("Page does not exist", 404);
    }

    return {
        admins,
        totalAdmins,
        currentPage,
        limit: pageLimit,
        totalPages,
        hasNextPage: currentPage < totalPages,
        hasPrevPage: currentPage > 1
    };
};

export const getAdminById_handuller=async(id)=>{
   if(!id||!Number.isInteger(Number(id))||Number(id)<1){
    throw createError("id must be a positive integer",400)
   }
   const admin=await findAdminById(id);
   if(!admin){
    throw createError("admin not found",404)
   }
   return admin

}

export const  updateAdminById_handller=async(id,adminData)=>{
    const adminId=Number(id);
    if(!Number.isInteger(adminId)||adminId<1){
        throw createError("invalide id ",400)
    }
    const {full_name,email}=adminData;
    if((full_name && typeof full_name!=="string")||(email&& typeof email !=="string")){
         throw createError("email and full name must be valide ",400)
    }
    const adminExist=await  findAdminById(adminId);
    if(!adminExist){
        throw createError("admin do not exist",404);

    }
    const normalizeEmail=email.trim().toLowerCase()
    const emailExist = await findAdminByEmail(normalizeEmail);

if (emailExist && emailExist.id !== adminId) {
    throw createError("Email already belongs to another admin", 409);
}
    const updatedAdmin=await updateAdminById(adminId,{
        full_name:full_name.trim(),
        email:normalizeEmail
    })
    return updatedAdmin
}

export const deleteAdminById_handuller=async(id,currentAdminId)=>{
    console.log("checking id if it string",id);
    const adminId=Number(id);
    if(!Number.isInteger(adminId)||adminId<1){
        throw createError("invalid or missing id format",400)
    }
    if(adminId===Number(currentAdminId)){
        throw createError("you are not allowed to delete this account",403)


    }
    const adminExist=await findAdminById(adminId);
    if(!adminExist){
        throw createError("admin does not existt",404)


    }
    const deletedAdmin=await deleteAdminById(adminId)
    return deletedAdmin
}
export const updateAdminPassword_handuller=async(id,
    currentPassword,
    newPassword
)=>{
    const adminId=Number(id)
    if(!Number.isInteger(adminId)||adminId<1){
        throw createError("invalide admin id",400)
    }
     if (
        typeof currentPassword !== "string" ||
        typeof newPassword !== "string" ||
        !currentPassword ||
        !newPassword
    ) {
        throw createError("Current and new passwords are required", 400);
    }
     if (newPassword.length < 8) {
        throw createError("New password must be at least 8 characters", 400);
    }
    const admin=await findAdminByIdForPassword(adminId);
    if(!admin){
        throw createError("admin does not exist",403)
    }
    const passwordMatch=await bycript.compare(
        currentPassword,
        admin.password_hash
    )
    if(!passwordMatch){
         throw createError("Current password is incorrect", 401);

    }
    const newPasswordHash=await bycript.hash(newPassword,12)
    const adminPswUpdated=await updateAdminPassword(adminId,newPasswordHash);
    return adminPswUpdated


}

export const deactivateAdminAccountById_handuller=async(id, currentAdminId)=>{
    const adminId=Number(id)
    if(!Number.isInteger(adminId)||adminId<1){
        throw createError("admin id not valide",400);
    }
    //preventing admin from deactivating their account
    if(adminId===Number(currentAdminId)){
         throw createError(
            "You cannot deactivate your own account",
            403
        );
    }
    const adminExist=await findAdminById(adminId)
    if(!adminExist){
           throw createError(
            "admin not found",
            404
        );
    }
    //preventing  deactivating a super admin account
    if(adminExist.role==="super_admin"){
         throw createError(
            "You cannot deactivate a super admin account",
            403
        );

    }
    const deactivateAdminAccount=await deactivateAdminAccountById(adminId);
    return deactivateAdminAccount
}

export const reactivateAdminById_handuller = async (id) => {
    const adminId = Number(id);

    // Validate admin ID
    if (!Number.isInteger(adminId) || adminId < 1) {
        throw createError("Invalid admin ID", 400);
    }

    // Check whether the admin exists
    const adminExist = await findAdminById(adminId);

    if (!adminExist) {
        throw createError("Admin not found", 404);
    }

    // Prevent activating an account that is already active
    if (adminExist.is_active) {
        throw createError("This admin account is already active", 409);
    }

    // Activate the account
    const activatedAdmin = await reactivateAdminById(adminId);

    return activatedAdmin;
};



export const getAllAdminStatistics_handuller = async () => {

    // Get admin statistics
    const adminStats = await getAllAdminStatistics();

    // Get student statistics
    const studentStats = await getStudentStatistics();

    // Get teacher statistics
    const totalTeachers = await countTotalTeachers();

    return {
        admins: {
            total: Number(adminStats.total_admins),
            active: Number(adminStats.active_admins),
            inactive: Number(adminStats.inactive_admins),
            super_admins: Number(adminStats.super_admins)
        },

        students: {
            total: Number(studentStats.total_students)
        },

        teachers: {
            total: totalTeachers
        }
    };
};

export const getDashboardOverview_handuller = async () => {
    const [
        overview,
        studentsByClass,
        genderStatistics,
        monthlyEnrollment,
        ageStatistics,
        recentStudents
    ] = await Promise.all([
        getAllAdminStatistics_handuller(),
        getStudentsByClassStatistics_handuller(),
        getStudentGenderStatistics_handuller(),
        getMonthlyRegisteredStudentStatistics_handuller(),
        getStudentAgeStatistics_handuller(),
        getRecentRegisteredStudents_handuller()
    ]);

    return {
        overview,
        studentsByClass,
        genderStatistics,
        monthlyEnrollment,
        ageStatistics,
        recentStudents
    };
};


export const resetAdminPassword_handuller = async (
    adminId,
    newPassword
) => {
    // Validate administrator ID
    const id = Number(adminId);

    if (!Number.isInteger(id) || id < 1) {
        throw createError("Invalid admin ID", 400);
    }

    // Validate new password
    if (
        typeof newPassword !== "string" ||
        !newPassword
    ) {
        throw createError("New password is required", 400);
    }

    if (newPassword.length < 8) {
        throw createError(
            "New password must be at least 8 characters",
            400
        );
    }

    // Check whether the administrator exists
    const admin = await findAdminByIdForPassword(id);

    if (!admin) {
        throw createError("Admin does not exist", 404);
    }

    // Hash the new password
    const newPasswordHash = await bycript.hash(newPassword, 12);

    // Update the administrator's password
    const passwordUpdated = await updateAdminPassword(
        id,
        newPasswordHash
    );

    if (!passwordUpdated) {
        throw createError("Password update failed", 500);
    }

    return passwordUpdated;
};

// Get all academic periods
export const getAllAcademicPeriods_handuller = async () => {
    const academicPeriods = await getAllAcademicPeriods();

    return academicPeriods;
};

// Get subjects assigned to a class
export const getClassSubjects_handuller = async (className) => {
    if (!className || typeof className !== "string") {
        throw new Error("Please provide a valid class name");
    }

    const classSubjects = await getClassSubjects(className);

    return classSubjects;
};
