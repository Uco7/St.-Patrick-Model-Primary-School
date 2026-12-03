const allowedRoleMidleware=(...allowedRole)=>{
    const roleCheck=(req,res,next)=>{
        if(!req.admin){
            return res.status(401).json({
                status:false,
                message:"authentication is required"
            })
        }
        if(!allowedRole.includes(req.admin.role)){
            return res.status(403).json({
                status:false,
                message:"you are not allowed to access this page",
                role:req.admin.role
            })
        }
        next()
    }
    return roleCheck
}
export default allowedRoleMidleware