import { createSlice } from "@reduxjs/toolkit";
// const storedUser=localStorage.getItem("adminUser");
// const storedToken=localStorage.getItem("adminToken")
const initialStates={
    user: null,
    isAuthenticated: false,
    isLoading: true
    
};
 const authSlice=createSlice({
    name:'auth',
    initialState: initialStates,
    reducers:{

        loginSuccess:(state,action)=>{
            state.user=action.payload.user;
            // state.token=action.payload.token;
            state.isAuthenticated=true
                state.isLoading = false;

        },
        logout:(state)=>{
            state.user=null;
            // state.token=null;
            state.isAuthenticated=false
            // localStorage.removeItem("adminUser");
            // localStorage.removeItem("adminToken");
                state.isLoading = false;


        },
        authCheckSuccess: (state, action) => {
    state.user = action.payload;
    state.isAuthenticated = true;
    state.isLoading = false;
},

authCheckFailed: (state) => {
    state.user = null;
    state.isAuthenticated = false;
    state.isLoading = false;
}
    }




 })
export const {
    loginSuccess,
    logout,
    authCheckSuccess,
    authCheckFailed
} = authSlice.actions;    
export default authSlice.reducer