import { createSlice,createAsyncThunk } from "@reduxjs/toolkit";
import { getAdminStatistics } from "../../services/admin/adminService";
// import { getSchoolAttendanceSummary } from "../../services/attendanceService";
import { getDailyAttendanceSummary } from "../../services/admin/attendanceService";
export const fetchAdminStatistics=createAsyncThunk(
    "adminDashboard/fetchAdminStatistics",
    async(_,{rejectWithValue})=>{
        try {
            const responsse=await getAdminStatistics();
            return responsse
            
        } catch (error) {
            return rejectWithValue(error.response?.data?.message||"Unable to load dashbord statictistics")
            
        }
    }
)

// Fetch today's school-wide attendance summary
// export const fetchSchoolAttendanceSummary = createAsyncThunk(
//     "adminDashboard/fetchSchoolAttendanceSummary",
//     async (_, { rejectWithValue }) => {
//         try {
//             // Get today's date in Nigeria
//             const today = new Intl.DateTimeFormat("en-CA", {
//                 timeZone: "Africa/Lagos"
//             }).format(new Date());

//             const response = await getSchoolAttendanceSummary(today);

//             return response;
//         } catch (error) {
//             return rejectWithValue(
//                 error.response?.data?.message ||
//                 "Unable to load today's attendance summary"
//             );
//         }
//     }
// );
export const fetchDailyAttendanceSummary = createAsyncThunk(
    "adminDashboard/fetchDailyAttendanceSummary",
    async (attendanceDate, { rejectWithValue }) => {
        try {
            const response = await getDailyAttendanceSummary(attendanceDate);
            return response;
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                "Unable to load today's attendance summary"
            );
        }
    }
);

const initialState={
    statistics:null,
    loading:false,
    error:null,
     // Today's school attendance
    attendanceSummary: null,
    attendanceLoading: false,
    attendanceError: null
}
const adminDashboardSlice=createSlice({
    name:"adminDashboard",
    initialState:initialState,
    reducers:{

    },
    extraReducers:(builder)=>{
        builder.addCase(fetchAdminStatistics.pending,(state)=>{state.loading=true
            state.error=null
        });
        builder.addCase(fetchAdminStatistics.fulfilled,(state,action)=>{
            state.statistics=action.payload;
            state.loading=false;
            state.error=null
        });
        builder.addCase(fetchAdminStatistics.rejected,(state,action)=>{
            state.error=action.payload;
            state.loading=false
        });

        // Today's school attendance summary
        // builder.addCase(fetchSchoolAttendanceSummary.pending, (state) => {
        //     state.attendanceLoading = true;
        //     state.attendanceError = null;
        // });

        // builder.addCase(fetchSchoolAttendanceSummary.fulfilled, (state, action) => {
        //     state.attendanceSummary = action.payload;
        //     state.attendanceLoading = false;
        //     state.attendanceError = null;
        // });

        // builder.addCase(fetchSchoolAttendanceSummary.rejected, (state, action) => {
        //     state.attendanceLoading = false;
        //     state.attendanceError = action.payload;
        // });
                builder.addCase(fetchDailyAttendanceSummary.pending, (state) => {
            state.attendanceLoading = true;
            state.attendanceError = null;
        });

        builder.addCase(fetchDailyAttendanceSummary.fulfilled, (state, action) => {
            state.attendanceSummary = action.payload;
            state.attendanceLoading = false;
            state.attendanceError = null;
        });

        builder.addCase(fetchDailyAttendanceSummary.rejected, (state, action) => {
            state.attendanceLoading = false;
            state.attendanceError = action.payload;
        });


    }

})
export default adminDashboardSlice.reducer;