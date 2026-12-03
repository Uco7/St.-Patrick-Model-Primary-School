export const calculateGrade = (total_score) => {
    if (total_score >= 80) {
        return {
            grade: "A",
            remark: "Excellent"
        };
    }

    if (total_score >= 70) {
        return {
            grade: "B",
            remark: "Very Good"
        };
    }

    if (total_score >= 60) {
        return {
            grade: "C",
            remark: "Good"
        };
    }

    if (total_score >= 50) {
        return {
            grade: "D",
            remark: "Pass"
        };
    }

    return {
        grade: "F",
        remark: "Fail"
    };
};

export const formatClassPosition = (position, totalStudents) => {
    let suffix = "th";

    if (position % 100 < 11 || position % 100 > 13) {
        if (position % 10 === 1) suffix = "st";
        else if (position % 10 === 2) suffix = "nd";
        else if (position % 10 === 3) suffix = "rd";
    }

    return `${position}${suffix} Position out of ${totalStudents} Students`;
};