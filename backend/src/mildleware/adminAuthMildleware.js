// import jwt from "jsonwebtoken"
// import { findAdminById } from "../models/adminModel.js"
// const adminAuthMildleware=async(req,res,next)=>{
//     try {
//         const authHeaders=req.headers.authorization
//         if(!authHeaders||!authHeaders.startsWith("Bearer")){
//             return res.status(404).json({
//                 status:false,
//                 message:"Access denialed, no auth token"
//             })
//         }
//         const token=authHeaders.split(" ")[1]
//         const decoded=await jwt.verify(
//             token,
//             process.env.JWT_SECRET,
//             { algorithms: ["HS256"] }
//         )
//         if(!decoded){
//            return res.status(401).json({
//                 status:false,
//                 message:"invalide or expired token"
//             })
//         }
//           // Check the admin against the database
//         const admin = await findAdminById(decoded.sub);

//         if (!admin || !admin.is_active) {
//             return res.status(401).json({
//                 status: false,
//                 message: "Admin account is inactive or does not exist"
//             });
//         }
//         req.admin={
//             id:decoded.sub,
//             role:decoded.role
//         }
//         next()
        
//     } catch (error) {
//         res.status(401).json({
//             status:false,
//             message:"Invalid or expired token"
//         })
        
//     }


// }
// export default adminAuthMildleware



import jwt from "jsonwebtoken";
import { findAdminById } from "../models/adminModel.js";

const adminAuthMildleware = async (req, res, next) => {
    try {
        // Retrieve JWT from HttpOnly cookie
        const token = req.cookies?.adminToken;
        

        if (!token) {
            return res.status(401).json({
                status: false,
                message: "Access denied. Authentication required."
            });
        }

        let decoded;

        try {
            decoded = jwt.verify(
                token,
                process.env.JWT_SECRET,
                { algorithms: ["HS256"] }
            );
        } catch (error) {
            return res.status(401).json({
                status: false,
                message: "Invalid or expired token."
            });
        }

        // Check administrator against database
        const admin = await findAdminById(decoded.sub);

        if (!admin || !admin.is_active) {
            return res.status(401).json({
                status: false,
                message: "Admin account is inactive or does not exist."
            });
        }

        req.admin = {
            id: admin.id,
            role: admin.role
        };

        next();

    } catch (error) {
        next(error);
    }
};

export default adminAuthMildleware;