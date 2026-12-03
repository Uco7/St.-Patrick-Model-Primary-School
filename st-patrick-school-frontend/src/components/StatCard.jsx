import { Icon } from "lucide-react"

const StatCard=({title,value,icon:Icon})=>{
    return (
        <div className="stat-card">
            <div className="stat-card-icon">
                <Icon size={20}/>
                
            </div>
            <div className="stat-card-info">
                <p>{title}</p>
                <h2>{value}</h2>

            </div>

        </div>
    )
}
export default StatCard