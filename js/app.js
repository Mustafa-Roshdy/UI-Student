require("dotenv").config()

const API_URL = process.env.API_URL;

let courses = [];
let students = [];


// ==========================================
// INITIALIZATION
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    setupNavigation();

    setupForms();

    setupConfirmModal();

    showSkeletons();

    loadData();

});


// ==========================================
// API
// ==========================================

async function apiRequest(endpoint, options = {}) {

    const response = await fetch(
        `${API_URL}${endpoint}`,
        {
            headers: {
                "Content-Type": "application/json",
                ...(options.headers || {})
            },

            ...options
        }
    );


    if (!response.ok) {

        let errorMessage = "Something went wrong";

        try {

            const error = await response.json();

            if (typeof error.detail === "string") {
                errorMessage = error.detail;
            }

        } catch {
            // Ignore invalid JSON
        }

        throw new Error(errorMessage);
    }


    if (response.status === 204) {
        return null;
    }


    return response.json();
}


// ==========================================
// SKELETON LOADING
// ==========================================

function showSkeletons() {

    document.getElementById("dashboard-courses").innerHTML =
        `<div class="skeleton-line" style="width:70%"></div>
         <div class="skeleton-line" style="width:55%"></div>
         <div class="skeleton-line" style="width:60%"></div>`;

    document.getElementById("dashboard-students").innerHTML =
        `<div class="skeleton-line" style="width:65%"></div>
         <div class="skeleton-line" style="width:50%"></div>
         <div class="skeleton-line" style="width:58%"></div>`;

    document.getElementById("courses-container").innerHTML =
        `<div class="skeleton-card"></div>
         <div class="skeleton-card"></div>
         <div class="skeleton-card"></div>`;

    const tbody = document.getElementById("students-table");

    tbody.innerHTML =
        `<tr><td colspan="6"><div class="skeleton-line" style="width:100%"></div></td></tr>
         <tr><td colspan="6"><div class="skeleton-line" style="width:100%"></div></td></tr>
         <tr><td colspan="6"><div class="skeleton-line" style="width:100%"></div></td></tr>`;

}


// ==========================================
// LOAD DATA
// ==========================================

async function loadData() {

    try {

        const [coursesData, studentsData] = await Promise.all([
            apiRequest("/courses/"),
            apiRequest("/students/")
        ]);


        courses = coursesData;
        students = studentsData;


        renderDashboard();

        renderCourses();

        renderStudents();

        populateCourseSelect();


    } catch (error) {

        console.error(error);

        document.getElementById("dashboard-courses").innerHTML = "";
        document.getElementById("dashboard-students").innerHTML = "";
        document.getElementById("courses-container").innerHTML = "";
        document.getElementById("students-table").innerHTML = "";

        showToast(
            "Cannot connect to FastAPI server",
            "error"
        );

    }
}


// ==========================================
// NAVIGATION
// ==========================================

function setupNavigation() {

    document
        .querySelectorAll(".nav-item")
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    showPage(
                        button.dataset.page
                    );

                }
            );

        });

}


function showPage(page) {

    document
        .querySelectorAll(".page")
        .forEach(section => {
            section.classList.remove(
                "active-page"
            );
        });


    const selectedPage =
        document.getElementById(
            `${page}-page`
        );


    if (selectedPage) {

        // restart the entrance animation each time a page is shown
        selectedPage.classList.remove("active-page");
        void selectedPage.offsetWidth;
        selectedPage.classList.add("active-page");
    }


    document
        .querySelectorAll(".nav-item")
        .forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.page === page
            );

        });


    const titles = {

        dashboard: [
            "Overview",
            "Dashboard",
            "Overview of your student management system"
        ],

        courses: [
            "Catalog",
            "Courses",
            "Manage your courses and enrolled students"
        ],

        students: [
            "Roster",
            "Students",
            "Manage students and their courses"
        ]

    };


    document.getElementById(
        "page-eyebrow"
    ).textContent = titles[page][0];


    document.getElementById(
        "page-title"
    ).textContent = titles[page][1];


    document.getElementById(
        "page-description"
    ).textContent = titles[page][2];


    const headerButton =
        document.getElementById(
            "header-add-button"
        );


    if (page === "courses") {

        headerButton.textContent =
            "+ Add Course";

        headerButton.onclick =
            openCourseModal;

    } else if (page === "students") {

        headerButton.textContent =
            "+ Add Student";

        headerButton.onclick =
            openStudentModal;

    } else {

        headerButton.textContent =
            "+ Add Course";

        headerButton.onclick =
            openCourseModal;

    }

}


// ==========================================
// DASHBOARD
// ==========================================

function renderDashboard() {

    document.getElementById(
        "total-courses"
    ).textContent = courses.length;


    document.getElementById(
        "total-students"
    ).textContent = students.length;


    const totalGpa =
        students.reduce(
            (sum, student) =>
                sum + Number(student.gpa || 0),
            0
        );


    const average =
        students.length
            ? totalGpa / students.length
            : 0;


    document.getElementById(
        "average-gpa"
    ).textContent =
        average.toFixed(2);


    renderDashboardCourses();

    renderDashboardStudents();

}


function renderDashboardCourses() {

    const container =
        document.getElementById(
            "dashboard-courses"
        );


    if (!courses.length) {

        container.innerHTML =
            `<div class="empty">
                <span class="empty-icon">▣</span>
                <p>No courses found.</p>
            </div>`;

        return;
    }


    container.innerHTML =
        courses
            .slice(0, 5)
            .map(course => {

                const count =
                    course.students?.length ??
                    students.filter(
                        student =>
                            student.course_id ===
                            course.id
                    ).length;


                return `
                    <div class="course-preview-item">

                        <strong>
                            ${escapeHTML(course.name)}
                        </strong>

                        <span>
                            ${count} student${count !== 1 ? "s" : ""}
                        </span>

                    </div>
                `;

            })
            .join("");

}


function renderDashboardStudents() {

    const container =
        document.getElementById(
            "dashboard-students"
        );


    if (!students.length) {

        container.innerHTML =
            `<div class="empty">
                <span class="empty-icon">♙</span>
                <p>No students found.</p>
            </div>`;

        return;
    }


    container.innerHTML =
        students
            .slice(0, 5)
            .map(student => {

                const course =
                    getCourse(student.course_id);


                return `
                    <div class="course-preview-item">

                        <strong>
                            ${escapeHTML(student.name)}
                        </strong>

                        <span>
                            ${escapeHTML(
                                course?.name || "No course"
                            )}
                        </span>

                    </div>
                `;

            })
            .join("");

}


// ==========================================
// COURSES
// ==========================================

function renderCourses() {

    const container =
        document.getElementById(
            "courses-container"
        );


    if (!courses.length) {

        container.innerHTML =
            `<div class="empty">
                <span class="empty-icon">▣</span>
                <p>No courses found.</p>
            </div>`;

        return;
    }


    container.innerHTML =
        courses
            .map(course => {

                const courseStudents =
                    course.students ??
                    students.filter(
                        student =>
                            student.course_id ===
                            course.id
                    );

                const accent = course.id % 6;


                return `
                    <div class="course-card">

                        <div class="course-card-header">

                            <div class="course-icon course-accent-${accent}">
                                ${getInitial(
                                    course.name
                                )}
                            </div>

                            <button
                                class="course-badge course-badge-button"
                                onclick="openCourseRoster(${course.id})"
                                title="View enrolled students">
                                ${courseStudents.length}
                                students
                            </button>

                        </div>


                        <h3>
                            ${escapeHTML(course.name)}
                        </h3>


                        <p class="student-count">
                            ${courseStudents.length}
                            student${courseStudents.length !== 1 ? "s" : ""}
                            enrolled
                        </p>


                        <div class="course-actions">

                            <button
                                class="small-button roster"
                                onclick="openCourseRoster(${course.id})">
                                View Students
                            </button>

                            <button
                                class="small-button"
                                onclick="editCourse(${course.id})">
                                Edit
                            </button>

                            <button
                                class="small-button delete"
                                onclick="deleteCourse(${course.id})">
                                Delete
                            </button>

                        </div>

                    </div>
                `;

            })
            .join("");

}


// ==========================================
// STUDENTS
// ==========================================

function gpaTier(gpa) {

    if (gpa >= 3.5) {
        return "gpa-high";
    }

    if (gpa >= 2.5) {
        return "gpa-mid";
    }

    return "gpa-low";

}


function renderStudents() {

    const tbody =
        document.getElementById(
            "students-table"
        );


    if (!students.length) {

        tbody.innerHTML =
            `<tr>
                <td colspan="6">
                    <div class="empty">
                        <span class="empty-icon">♙</span>
                        <p>No students found.</p>
                    </div>
                </td>
            </tr>`;

        return;
    }


    tbody.innerHTML =
        students
            .map(student => {

                const course =
                    getCourse(student.course_id);

                const gpa =
                    Number(student.gpa) || 0;

                const tier =
                    gpaTier(gpa);

                const pct =
                    Math.max(0, Math.min(100, (gpa / 4) * 100));


                return `
                    <tr>

                        <td>
                            #${student.id}
                        </td>

                        <td>
                            <div class="student-name">
                                ${escapeHTML(student.name)}
                            </div>
                        </td>

                        <td>
                            <div class="student-email">
                                ${escapeHTML(student.email)}
                            </div>
                        </td>

                        <td>
                            <div class="gpa-cell">
                                <span class="gpa ${tier}">
                                    ${gpa.toFixed(2)}
                                </span>
                                <span class="gpa-track">
                                    <span
                                        class="gpa-fill ${tier}"
                                        data-target="${pct}%">
                                    </span>
                                </span>
                            </div>
                        </td>

                        <td>

                            <span class="course-badge">
                                ${escapeHTML(
                                    course?.name ||
                                    "Unknown"
                                )}
                            </span>

                        </td>

                        <td>

                            <div class="actions">

                                <button
                                    class="small-button"
                                    onclick="editStudent(${student.id})">
                                    Edit
                                </button>

                                <button
                                    class="small-button delete"
                                    onclick="deleteStudent(${student.id})">
                                    Delete
                                </button>

                            </div>

                        </td>

                    </tr>
                `;

            })
            .join("");


    // trigger the gpa bar fill-in animation after paint
    requestAnimationFrame(() => {

        tbody
            .querySelectorAll(".gpa-fill")
            .forEach(el => {
                el.style.width = el.dataset.target;
            });

    });

}


// ==========================================
// COURSE MODAL
// ==========================================

function openCourseModal(course = null) {

    const modal =
        document.getElementById(
            "course-modal"
        );


    const title =
        document.getElementById(
            "course-modal-title"
        );


    const id =
        document.getElementById(
            "course-id"
        );


    const name =
        document.getElementById(
            "course-name"
        );


    if (course) {

        title.textContent =
            "Edit Course";

        id.value =
            course.id;

        name.value =
            course.name;

    } else {

        title.textContent =
            "Add Course";

        id.value = "";

        name.value = "";

    }


    modal.classList.add("show");

    name.focus();

}


function closeCourseModal() {

    document
        .getElementById("course-modal")
        .classList.remove("show");

}


// ==========================================
// CREATE / UPDATE COURSE
// ==========================================

async function saveCourse(event) {

    event.preventDefault();


    const id =
        document.getElementById(
            "course-id"
        ).value;


    const name =
        document.getElementById(
            "course-name"
        ).value.trim();


    if (!name) {
        return;
    }


    try {

        if (id) {

            await apiRequest(
                `/courses/${id}`,
                {
                    method: "PUT",

                    body: JSON.stringify({
                        name
                    })
                }
            );

            showToast(
                "Course updated successfully",
                "success"
            );

        } else {

            await apiRequest(
                "/courses/",
                {
                    method: "POST",

                    body: JSON.stringify({
                        name
                    })
                }
            );

            showToast(
                "Course created successfully",
                "success"
            );

        }


        closeCourseModal();

        await loadData();


    } catch (error) {

        showToast(error.message, "error");

    }

}


// ==========================================
// EDIT COURSE
// ==========================================

function editCourse(id) {

    const course =
        courses.find(
            course =>
                course.id === id
        );


    if (course) {
        openCourseModal(course);
    }

}


// ==========================================
// DELETE COURSE
// ==========================================

async function deleteCourse(id) {

    const course =
        getCourse(id);


    if (!course) {
        return;
    }


    const confirmed =
        await showConfirmModal(
            `Delete "${course.name}"? This will remove the course and unenroll its students.`,
            { title: "Delete course", confirmText: "Delete course" }
        );


    if (!confirmed) {
        return;
    }


    try {

        await apiRequest(
            `/courses/${id}`,
            {
                method: "DELETE"
            }
        );


        showToast(
            "Course deleted successfully",
            "success"
        );


        await loadData();


    } catch (error) {

        showToast(error.message, "error");

    }

}


// ==========================================
// COURSE ROSTER (students enrolled in a course)
// ==========================================

let activeRosterCourseId = null;


function openCourseRoster(courseId) {

    const course =
        getCourse(courseId);


    if (!course) {
        return;
    }


    activeRosterCourseId = courseId;


    document.getElementById(
        "course-roster-title"
    ).textContent = course.name;


    const roster =
        students.filter(
            student =>
                student.course_id === courseId
        );


    document.getElementById(
        "course-roster-subtitle"
    ).textContent =
        `${roster.length} student${roster.length !== 1 ? "s" : ""} enrolled in this course`;


    const addButton =
        document.getElementById(
            "course-roster-add-button"
        );

    addButton.onclick = () => {

        closeCourseRoster();

        openStudentModal();

        // pre-select this course once the select has been populated
        requestAnimationFrame(() => {

            document.getElementById(
                "student-course"
            ).value = courseId;

        });

    };


    renderCourseRoster(roster);


    document
        .getElementById("course-roster-modal")
        .classList.add("show");

}


function closeCourseRoster() {

    document
        .getElementById("course-roster-modal")
        .classList.remove("show");

    activeRosterCourseId = null;

}


function renderCourseRoster(roster) {

    const tbody =
        document.getElementById(
            "course-roster-table"
        );


    if (!roster.length) {

        tbody.innerHTML =
            `<tr>
                <td colspan="5">
                    <div class="empty">
                        <span class="empty-icon">♙</span>
                        <p>No students enrolled yet.</p>
                    </div>
                </td>
            </tr>`;

        return;
    }


    tbody.innerHTML =
        roster
            .map(student => {

                const gpa =
                    Number(student.gpa) || 0;

                const tier =
                    gpaTier(gpa);

                const pct =
                    Math.max(0, Math.min(100, (gpa / 4) * 100));


                return `
                    <tr>

                        <td>
                            #${student.id}
                        </td>

                        <td>
                            <div class="student-name">
                                ${escapeHTML(student.name)}
                            </div>
                        </td>

                        <td>
                            <div class="student-email">
                                ${escapeHTML(student.email)}
                            </div>
                        </td>

                        <td>
                            <div class="gpa-cell">
                                <span class="gpa ${tier}">
                                    ${gpa.toFixed(2)}
                                </span>
                                <span class="gpa-track">
                                    <span
                                        class="gpa-fill ${tier}"
                                        data-target="${pct}%">
                                    </span>
                                </span>
                            </div>
                        </td>

                        <td>

                            <div class="actions">

                                <button
                                    class="small-button"
                                    onclick="closeCourseRoster(); editStudent(${student.id})">
                                    Edit
                                </button>

                                <button
                                    class="small-button delete"
                                    onclick="deleteStudentFromRoster(${student.id})">
                                    Remove
                                </button>

                            </div>

                        </td>

                    </tr>
                `;

            })
            .join("");


    requestAnimationFrame(() => {

        tbody
            .querySelectorAll(".gpa-fill")
            .forEach(el => {
                el.style.width = el.dataset.target;
            });

    });

}


async function deleteStudentFromRoster(id) {

    await deleteStudent(id);

    if (activeRosterCourseId !== null) {

        const roster =
            students.filter(
                student =>
                    student.course_id === activeRosterCourseId
            );

        document.getElementById(
            "course-roster-subtitle"
        ).textContent =
            `${roster.length} student${roster.length !== 1 ? "s" : ""} enrolled in this course`;

        renderCourseRoster(roster);

    }

}


// ==========================================
// STUDENT MODAL
// ==========================================

function openStudentModal(student = null) {

    populateCourseSelect();


    const modal =
        document.getElementById(
            "student-modal"
        );


    const title =
        document.getElementById(
            "student-modal-title"
        );


    if (student) {

        title.textContent =
            "Edit Student";


        document.getElementById(
            "student-id"
        ).value =
            student.id;


        document.getElementById(
            "student-name"
        ).value =
            student.name;


        document.getElementById(
            "student-email"
        ).value =
            student.email;


        document.getElementById(
            "student-gpa"
        ).value =
            student.gpa;


        document.getElementById(
            "student-course"
        ).value =
            student.course_id;

    } else {

        title.textContent =
            "Add Student";


        document.getElementById(
            "student-form"
        ).reset();


        document.getElementById(
            "student-id"
        ).value = "";

    }


    modal.classList.add("show");

}


function closeStudentModal() {

    document
        .getElementById("student-modal")
        .classList.remove("show");

}


// ==========================================
// COURSE SELECT
// ==========================================

function populateCourseSelect() {

    const select =
        document.getElementById(
            "student-course"
        );


    select.innerHTML =
        `<option value="">
            Select course
        </option>`;


    courses.forEach(course => {

        const option =
            document.createElement(
                "option"
            );


        option.value =
            course.id;


        option.textContent =
            course.name;


        select.appendChild(option);

    });

}


// ==========================================
// CREATE / UPDATE STUDENT
// ==========================================

async function saveStudent(event) {

    event.preventDefault();


    const id =
        document.getElementById(
            "student-id"
        ).value;


    const name =
        document.getElementById(
            "student-name"
        ).value.trim();


    const email =
        document.getElementById(
            "student-email"
        ).value.trim();


    const gpa =
        Number(
            document.getElementById(
                "student-gpa"
            ).value
        );


    const courseId =
        Number(
            document.getElementById(
                "student-course"
            ).value
        );


    if (!name || !email || !courseId) {

        showToast(
            "Please fill all required fields",
            "error"
        );

        return;
    }


    if (gpa < 0 || gpa > 4) {

        showToast(
            "GPA must be between 0 and 4",
            "error"
        );

        return;
    }


    const data = {

        name,

        email,

        gpa,

        course_id: courseId

    };


    try {

        if (id) {

            await apiRequest(
                `/students/${id}`,
                {
                    method: "PUT",

                    body: JSON.stringify(data)
                }
            );


            showToast(
                "Student updated successfully",
                "success"
            );

        } else {

            await apiRequest(
                "/students/",
                {
                    method: "POST",

                    body: JSON.stringify(data)
                }
            );


            showToast(
                "Student created successfully",
                "success"
            );

        }


        closeStudentModal();

        await loadData();


    } catch (error) {

        showToast(error.message, "error");

    }

}


// ==========================================
// EDIT STUDENT
// ==========================================

function editStudent(id) {

    const student =
        students.find(
            student =>
                student.id === id
        );


    if (student) {
        openStudentModal(student);
    }

}


// ==========================================
// DELETE STUDENT
// ==========================================

async function deleteStudent(id) {

    const student =
        students.find(
            student =>
                student.id === id
        );


    if (!student) {
        return;
    }


    const confirmed =
        await showConfirmModal(
            `Delete "${student.name}"? This will remove them from the roster.`,
            { title: "Delete student", confirmText: "Delete student" }
        );


    if (!confirmed) {
        return;
    }


    try {

        await apiRequest(
            `/students/${id}`,
            {
                method: "DELETE"
            }
        );


        showToast(
            "Student deleted successfully",
            "success"
        );


        await loadData();


    } catch (error) {

        showToast(error.message, "error");

    }

}


// ==========================================
// CONFIRM MODAL
// ==========================================

let confirmResolve = null;


function showConfirmModal(message, options = {}) {

    const {
        title = "Delete item",
        confirmText = "Delete"
    } = options;


    document.getElementById(
        "confirm-title"
    ).textContent = title;


    document.getElementById(
        "confirm-message"
    ).textContent = message;


    document.getElementById(
        "confirm-confirm-button"
    ).textContent = confirmText;


    document
        .getElementById("confirm-modal")
        .classList.add("show");


    return new Promise(resolve => {
        confirmResolve = resolve;
    });

}


function resolveConfirmModal(result) {

    document
        .getElementById("confirm-modal")
        .classList.remove("show");


    if (confirmResolve) {

        confirmResolve(result);

        confirmResolve = null;

    }

}


function setupConfirmModal() {

    document
        .getElementById("confirm-cancel-button")
        .addEventListener(
            "click",
            () => resolveConfirmModal(false)
        );


    document
        .getElementById("confirm-confirm-button")
        .addEventListener(
            "click",
            () => resolveConfirmModal(true)
        );

}


// ==========================================
// FORMS
// ==========================================

function setupForms() {

    document
        .getElementById("course-form")
        .addEventListener(
            "submit",
            saveCourse
        );


    document
        .getElementById("student-form")
        .addEventListener(
            "submit",
            saveStudent
        );


    document
        .querySelectorAll(".modal")
        .forEach(modal => {

            modal.addEventListener(
                "click",
                event => {

                    if (
                        event.target === modal
                    ) {

                        if (modal.id === "confirm-modal") {
                            resolveConfirmModal(false);
                        } else {
                            modal.classList.remove("show");
                        }

                    }

                }
            );

        });


    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {

            const confirmModal =
                document.getElementById("confirm-modal");

            if (confirmModal.classList.contains("show")) {
                resolveConfirmModal(false);
            }

            document
                .querySelectorAll(".modal.show")
                .forEach(modal => {

                    if (modal.id !== "confirm-modal") {
                        modal.classList.remove("show");
                    }

                });

        }

    });

}


// ==========================================
// HELPERS
// ==========================================

function getCourse(id) {

    return courses.find(
        course =>
            course.id === id
    );

}


function getInitial(text) {

    if (!text) {
        return "?";
    }

    return text
        .trim()
        .charAt(0)
        .toUpperCase();

}


function escapeHTML(value) {

    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");

}


let toastTimeout = null;

function showToast(message, type = "default") {

    const toast =
        document.getElementById(
            "toast"
        );


    toast.textContent =
        message;


    toast.classList.remove(
        "toast-success",
        "toast-error"
    );

    if (type === "success") {
        toast.classList.add("toast-success");
    } else if (type === "error") {
        toast.classList.add("toast-error");
    }


    toast.classList.add(
        "show"
    );


    if (toastTimeout) {
        clearTimeout(toastTimeout);
    }


    toastTimeout = setTimeout(() => {

        toast.classList.remove(
            "show"
        );

    }, 3000);

}