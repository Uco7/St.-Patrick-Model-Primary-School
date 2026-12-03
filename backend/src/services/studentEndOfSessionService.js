
import createError from "http-errors";

import {
    getStudentEndOfSessionResultsModel
} from "../models/student_resultsModel.js";

import {
    calculateGrade
} from "../utils/resultGrading.js";

import {
    getStudentPromotionHistoryModel
} from "../models/studentPromotionsModel.js";


export const getStudentEndOfSessionSummary_handuller = async (
    student_id,
    academic_year
) => {

    // ======================================
    // VALIDATION
    // ======================================

    if (!student_id || !academic_year) {
        throw createError(
            400,
            "Student ID and academic year are required"
        );
    }

    // ======================================
    // FETCH STUDENT RESULTS
    // ======================================

    const results = await getStudentEndOfSessionResultsModel(
        student_id,
        academic_year
    );

    if (!results || results.length === 0) {
        throw createError(
            404,
            "No academic subjects found for this student and academic year"
        );
    }

    // ======================================
    // REQUIRED ACADEMIC TERMS
    // ======================================

    const requiredTerms = [
        "First Term",
        "Second Term",
        "Third Term"
    ];

    // ======================================
    // GROUP RESULTS BY SUBJECT
    // ======================================

    const subjectMap = new Map();

    for (const result of results) {

        if (!subjectMap.has(result.subject_id)) {

            subjectMap.set(result.subject_id, {
                subject_id: result.subject_id,
                subject_name: result.subject_name,
                term_results: []
            });

        }

        subjectMap.get(result.subject_id).term_results.push({
            academic_period_id: result.academic_period_id,
            term: result.term,
            result_class: result.result_class,

            total_score:
                result.total_score === null ||
                result.total_score === undefined
                    ? null
                    : Number(result.total_score)
        });

    }

    // ======================================
    // STUDENT INFORMATION
    // ======================================

    const student = {
        id: results[0].student_id,
        full_name: results[0].full_name,
        admission_number: results[0].admission_number,
        gender: results[0].gender,
        class_name: results[0].class_name
    };

    // ======================================
    // PROMOTION HISTORY
    // ======================================

    const promotion_history =
        await getStudentPromotionHistoryModel(student_id);

    // ======================================
    // CALCULATE SUBJECT ANNUAL AVERAGES
    // ======================================

    const subjects = [];

    for (const subject of subjectMap.values()) {

        // Find each required term's result.
        const term_results = requiredTerms.map((term) => {

            const existingResult = subject.term_results.find(
                (result) => result.term === term
            );

            return existingResult || {
                academic_period_id: null,
                term,
                result_class: null,
                total_score: null
            };

        });

        // Identify terms without published scores.
        const missing_terms = term_results
            .filter((result) => result.total_score === null)
            .map((result) => result.term);

        // Check whether all three terms are complete.
        const is_complete = missing_terms.length === 0;

        let annual_average = null;
        let grade = null;

        // Calculate annual average only when all terms are complete.
        if (is_complete) {

            const totalScore = term_results.reduce(
                (total, result) => total + result.total_score,
                0
            );

            annual_average = Number(
                (totalScore / requiredTerms.length).toFixed(2)
            );

            grade = calculateGrade(annual_average);

        }

        subjects.push({
            subject_id: subject.subject_id,
            subject_name: subject.subject_name,

            terms_completed:
                requiredTerms.length - missing_terms.length,

            total_terms: requiredTerms.length,

            is_complete,

            missing_terms,

            term_results,

            annual_average,

            grade
        });

    }

    // ======================================
    // CALCULATE OVERALL AVERAGE
    // ======================================

    const completedSubjects = subjects.filter(
        (subject) => subject.is_complete
    );

    const allSubjectsComplete =
        completedSubjects.length === subjects.length;

    let overall_average = null;
    let overall_grade = null;

    if (allSubjectsComplete && subjects.length > 0) {

        const totalAnnualAverage = subjects.reduce(
            (total, subject) => total + subject.annual_average,
            0
        );

        overall_average = Number(
            (totalAnnualAverage / subjects.length).toFixed(2)
        );

        overall_grade = calculateGrade(overall_average);

    }

    // ======================================
    // RETURN SESSION SUMMARY
    // ======================================

    return {

        student,

        academic_year,

        promotion_history,

        total_subjects: subjects.length,

        completed_subjects: completedSubjects.length,

        incomplete_subjects:
            subjects.length - completedSubjects.length,

        session_complete: allSubjectsComplete,

        overall_average,

        overall_grade,

        subjects

    };

};
