import dotenv from "dotenv";
import {Pool} from "pg";
dotenv.config();
const connectDb=new Pool({
    connectionString:process.env.DB_URL,
    ssl:{
        rejectUnauthorized:true
    } 
})
connectDb.query("SELECT NOW()")
.then((result)=>
    {console.log("db return a current db  time server",result.rows[0]
        
    )})
.catch((error)=>console.error("error connecting db",error))
export default connectDb