import { createAdmin,findAdminByEmail } from "../models/adminModel.js";
import connectDb from "../db/st_db.js";
import createAdmin_model from "../models/adminModel.js";
import bycrypt from 'bcrypt'
import dotenv from "dotenv";
dotenv.config()

export const createSupperAdmin=async()=>{
    const full_name="school admin";

    const password=process.env.ADMIN_PSW.trim().toString();
    const email=process.env.ADMIN_EMAIL.trim().toLowerCase();
    await createAdmin_model()
    
    if(!password||!email){
               throw new Error("ADMIN_EMAIL or ADMIN_PSW is missing from .env");

    }
    const isAdminExist=await findAdminByEmail(email);
    if(isAdminExist){
       console.log("admin already exist");
       return
    }
    const password_hash=await bycrypt.hash(password,12)
    const result=await createAdmin(
        full_name,
        email,
        password_hash,
        "super_admin"
    )
    console.log("admin created successfully",result)
    
 
}
try {
    await createSupperAdmin()
    
} catch (error) {
    console.error("failed to create initial admin",error.message);
    process.exitCode=1
    
}finally{
   await connectDb.end()
}

