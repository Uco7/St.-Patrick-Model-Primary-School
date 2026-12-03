const errorMildleware=(err,req,res,next)=>{
    const statusCode=err.statusCode||500
    console.error(err.message)
    return res.status(statusCode).json({
        status:false,
        message:statusCode===500?"internal server error":err.message
    })
}
export default errorMildleware