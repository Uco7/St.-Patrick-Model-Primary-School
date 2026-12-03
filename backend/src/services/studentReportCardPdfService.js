
import PDFDocument from "pdfkit";



export const generateStudentReportCardPdf = (reportCard, res) => {
    const pdf = new PDFDocument({
        size: "A4",
        margin: 40
    });

    const pageWidth = 515;
    const pageBottom = 790;

    const colors = {
        primary: "#17365D",
        secondary: "#DCE6F1",
        light: "#F3F6FA",
        text: "#263445",
        muted: "#64748B",
        border: "#D5DDE8",
        white: "#FFFFFF"
    };

    res.setHeader("Content-Type", "application/pdf");

    res.setHeader(
        "Content-Disposition",
        `attachment; filename="${reportCard.student.admission_number}-report-card.pdf"`
    );

    pdf.pipe(res);

    // Helper: draw a section heading
    const drawSectionTitle = (title) => {
        pdf
            .font("Helvetica-Bold")
            .fontSize(11)
            .fillColor(colors.primary)
            .text(title.toUpperCase(), 40, pdf.y);

        pdf.moveDown(0.6);
    };

    // Helper: check whether enough space remains
    const ensureSpace = (height) => {
        if (pdf.y + height > pageBottom) {
            pdf.addPage();
        }
    };

    // SCHOOL HEADER
    pdf
        .roundedRect(40, 40, pageWidth, 75, 8)
        .fill(colors.primary);

    pdf
        .font("Helvetica-Bold")
        .fontSize(19)
        .fillColor(colors.white)
        .text(
            "ST. PATRICK MODEL PRIMARY SCHOOL",
            50,
            57,
            {
                width: 495,
                align: "center"
            }
        );

    pdf
        .font("Helvetica")
        .fontSize(12)
        .fillColor(colors.white)
        .text(
            "STUDENT REPORT CARD",
            50,
            87,
            {
                width: 495,
                align: "center"
            }
        );

    pdf.y = 130;

    // STUDENT INFORMATION
    drawSectionTitle("Student Information");

    const infoY = pdf.y;

    pdf
        .roundedRect(40, infoY, pageWidth, 85, 6)
        .fillAndStroke(colors.light, colors.border);

    const firstSubject = reportCard.subjects[0];

    const studentInfo = [
        {
            label: "Student Name",
            value: reportCard.student.full_name,
            x: 55,
            y: infoY + 15
        },
        {
            label: "Admission Number",
            value: reportCard.student.admission_number,
            x: 300,
            y: infoY + 15
        },
        {
            label: "Gender",
            value: reportCard.student.gender,
            x: 55,
            y: infoY + 48
        },
        {
            label: "Class",
            value: reportCard.student.class_name,
            x: 300,
            y: infoY + 48
        },
        {
            label: "Academic Year",
            value: firstSubject?.academic_year || "Not available",
            x: 55,
            y: infoY + 72
        },
        {
            label: "Term",
            value: firstSubject?.term || "Not available",
            x: 300,
            y: infoY + 72
        }
    ];

    studentInfo.forEach((item) => {
        pdf
            .font("Helvetica-Bold")
            .fontSize(8)
            .fillColor(colors.muted)
            .text(item.label, item.x, item.y, {
                width: 110
            });

        pdf
            .font("Helvetica")
            .fontSize(9)
            .fillColor(colors.text)
            .text(item.value || "Not available", item.x + 105, item.y, {
                width: 125
            });
    });

    pdf.y = infoY + 105;

    // SUBJECT RESULTS
    drawSectionTitle("Subject Results");

    const columns = [
        { title: "Subject", x: 45, width: 190, align: "left" },
        { title: "CA", x: 235, width: 50, align: "center" },
        { title: "Exam", x: 285, width: 55, align: "center" },
        { title: "Total", x: 340, width: 55, align: "center" },
        { title: "Grade", x: 395, width: 55, align: "center" },
        { title: "Remark", x: 450, width: 100, align: "left" }
    ];

    const drawTableHeader = () => {
        const headerY = pdf.y;

        pdf
            .rect(40, headerY, pageWidth, 25)
            .fill(colors.primary);

        columns.forEach((column) => {
            pdf
                .font("Helvetica-Bold")
                .fontSize(9)
                .fillColor(colors.white)
                .text(
                    column.title,
                    column.x,
                    headerY + 8,
                    {
                        width: column.width,
                        align: column.align
                    }
                );
        });

        pdf.y = headerY + 25;
    };

    drawTableHeader();

    if (reportCard.subjects.length === 0) {
        pdf
            .font("Helvetica")
            .fontSize(9)
            .fillColor(colors.muted)
            .text("No published subject results available.", 45, pdf.y + 10);

        pdf.y += 35;
    }

    reportCard.subjects.forEach((subject, index) => {
        ensureSpace(35);

        // Repeat the table heading on a new page
        if (pdf.y === 40) {
            drawTableHeader();
        }

        const rowY = pdf.y;
        const rowHeight = 25;

        if (index % 2 === 0) {
            pdf
                .rect(40, rowY, pageWidth, rowHeight)
                .fill(colors.light);
        }

        const values = [
            subject.subject_name,
            subject.ca_score,
            subject.exam_score,
            subject.total_score,
            subject.grade,
            subject.remark
        ];

        columns.forEach((column, columnIndex) => {
            pdf
                .font(columnIndex === 0 ? "Helvetica-Bold" : "Helvetica")
                .fontSize(8)
                .fillColor(colors.text)
                .text(
                    String(values[columnIndex] ?? "-"),
                    column.x,
                    rowY + 8,
                    {
                        width: column.width,
                        align: column.align,
                        lineBreak: false,
                        ellipsis: true
                    }
                );
        });

        pdf.y = rowY + rowHeight;

        pdf
            .moveTo(40, pdf.y)
            .lineTo(555, pdf.y)
            .strokeColor(colors.border)
            .stroke();
    });

    pdf.y += 20;

    // ACADEMIC SUMMARY
    ensureSpace(115);

    drawSectionTitle("Academic Summary");

    const summaryY = pdf.y;

    pdf
        .roundedRect(40, summaryY, pageWidth, 85, 6)
        .fillAndStroke(colors.light, colors.border);

    const summaryItems = [
        {
            label: "Total Subjects",
            value: reportCard.summary.total_subjects,
            x: 55,
            y: summaryY + 15
        },
        {
            label: "Total Score",
            value: reportCard.summary.total_obtained,
            x: 300,
            y: summaryY + 15
        },
        {
            label: "Maximum Score",
            value: reportCard.summary.maximum_possible,
            x: 55,
            y: summaryY + 35
        },
        {
            label: "Average Score",
            value: reportCard.summary.average_score ?? "Pending",
            x: 300,
            y: summaryY + 35
        },
        {
            label: "Overall Grade",
            value: reportCard.summary.overall_grade ?? "Pending",
            x: 55,
            y: summaryY + 55
        },
        {
            label: "Class Position",
            value: reportCard.summary.position_description,
            x: 300,
            y: summaryY + 55
        }
    ];

    summaryItems.forEach((item) => {
        pdf
            .font("Helvetica-Bold")
            .fontSize(8)
            .fillColor(colors.muted)
            .text(item.label, item.x, item.y, {
                width: 100
            });

        pdf
            .font("Helvetica")
            .fontSize(8)
            .fillColor(colors.text)
            .text(String(item.value ?? "Pending"), item.x + 100, item.y, {
                width: 135,
                ellipsis: true
            });
    });

    pdf.y = summaryY + 100;

    // OVERALL REMARK
    ensureSpace(45);

    pdf
        .font("Helvetica-Bold")
        .fontSize(9)
        .fillColor(colors.primary)
        .text("Overall Remark:", 40, pdf.y);

    pdf
        .font("Helvetica")
        .fontSize(9)
        .fillColor(colors.text)
        .text(
            reportCard.summary.overall_remark || "Pending",
            130,
            pdf.y,
            { width: 420 }
        );

    pdf.moveDown(2);

    // ATTENDANCE
    ensureSpace(100);

    drawSectionTitle("Attendance Summary");

    const attendanceY = pdf.y;

    pdf
        .roundedRect(40, attendanceY, pageWidth, 65, 6)
        .fillAndStroke(colors.light, colors.border);

    const attendanceItems = [
        {
            label: "School Days",
            value: reportCard.attendance.total_school_days,
            x: 55
        },
        {
            label: "Present",
            value: reportCard.attendance.days_present,
            x: 175
        },
        {
            label: "Absent",
            value: reportCard.attendance.days_absent,
            x: 285
        },
        {
            label: "Late",
            value: reportCard.attendance.days_late,
            x: 390
        },
        {
            label: "Attendance",
            value: `${reportCard.attendance.attendance_percentage}%`,
            x: 475
        }
    ];

    attendanceItems.forEach((item) => {
        pdf
            .font("Helvetica-Bold")
            .fontSize(8)
            .fillColor(colors.muted)
            .text(item.label, item.x, attendanceY + 15, {
                width: 75,
                align: "center"
            });

        pdf
            .font("Helvetica-Bold")
            .fontSize(11)
            .fillColor(colors.primary)
            .text(String(item.value ?? 0), item.x, attendanceY + 35, {
                width: 75,
                align: "center"
            });
    });

    pdf.y = attendanceY + 85;

    // TEACHER'S COMMENT
    ensureSpace(100);

    drawSectionTitle("Teacher's Comment");

    const commentY = pdf.y;

    pdf
        .roundedRect(40, commentY, pageWidth, 55, 6)
        .fillAndStroke(colors.light, colors.border);

    pdf
        .font("Helvetica")
        .fontSize(9)
        .fillColor(colors.text)
        .text(
            reportCard.teacher_comment?.teacher_comment ||
            "No teacher comment available.",
            55,
            commentY + 15,
            {
                width: 485,
                height: 35
            }
        );

    pdf.y = commentY + 75;

    // SIGNATURES
    ensureSpace(65);

    pdf
        .font("Helvetica")
        .fontSize(9)
        .fillColor(colors.text)
        .text(
            "Class Teacher's Signature: ____________________",
            40,
            pdf.y
        );

    pdf.text(
        "Head Teacher's Signature: ____________________",
        320,
        pdf.y
    );

    pdf.end();
}; 

