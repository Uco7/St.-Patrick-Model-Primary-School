
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

import { getAllClasses } from "../../services/admin/classesService";
import { getAllSubjects } from "../../services//admin/subjectsService";


// ======================================
// FETCH ALL SCHOOL CLASSES
// ======================================

export const fetchClasses = createAsyncThunk(
    "schoolResources/fetchClasses",

    async (_, { rejectWithValue }) => {
        try {
            const classes = await getAllClasses();

            return classes;

        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                "Unable to retrieve school classes."
            );
        }
    }
);


// ======================================
// FETCH ALL SCHOOL SUBJECTS
// ======================================

export const fetchSubjects = createAsyncThunk(
    "schoolResources/fetchSubjects",

    async (_, { rejectWithValue }) => {
        try {
            const subjects = await getAllSubjects();

            return subjects;

        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                "Unable to retrieve school subjects."
            );
        }
    }
);


// ======================================
// INITIAL STATE
// ======================================

const initialState = {
    classes: [],
    subjects: [],

    classesLoading: false,
    subjectsLoading: false,

    classesError: null,
    subjectsError: null
};


// ======================================
// SCHOOL RESOURCES SLICE
// ======================================

const schoolResourcesSlice = createSlice({
    name: "schoolResources",

    initialState,

    reducers: {
        clearSchoolResourcesErrors: (state) => {
            state.classesError = null;
            state.subjectsError = null;
        }
    },

    extraReducers: (builder) => {
        builder

            // ======================================
            // FETCH CLASSES
            // ======================================

            .addCase(fetchClasses.pending, (state) => {
                state.classesLoading = true;
                state.classesError = null;
            })

            .addCase(fetchClasses.fulfilled, (state, action) => {
                state.classesLoading = false;
                state.classes = action.payload;
            })

            .addCase(fetchClasses.rejected, (state, action) => {
                state.classesLoading = false;
                state.classesError = action.payload;
            })


            // ======================================
            // FETCH SUBJECTS
            // ======================================

            .addCase(fetchSubjects.pending, (state) => {
                state.subjectsLoading = true;
                state.subjectsError = null;
            })

            .addCase(fetchSubjects.fulfilled, (state, action) => {
                state.subjectsLoading = false;
                state.subjects = action.payload;
            })

            .addCase(fetchSubjects.rejected, (state, action) => {
                state.subjectsLoading = false;
                state.subjectsError = action.payload;
            });
    }
});


export const {
    clearSchoolResourcesErrors
} = schoolResourcesSlice.actions;

export default schoolResourcesSlice.reducer;
