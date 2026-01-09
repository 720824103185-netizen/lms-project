

// Stores the currently logged-in user's phone number
let currentUserPhone = "";

// Stores the currently logged-in user's role
let currentUserRole = "";


/* ==================================================
   UI HELPER FUNCTIONS (LOGIN / REGISTER TOGGLE)
   ================================================== */

/**
 * Show Login form and hide Register form
 */
function showLogin() {
  document.getElementById("loginBox").style.display = "block";
  document.getElementById("registerBox").style.display = "none";
}

/**
 * Show Register form and hide Login form
 */
function showRegister() {
  document.getElementById("registerBox").style.display = "block";
  document.getElementById("loginBox").style.display = "none";
}


/* ==================================================
   PASSWORD VISIBILITY TOGGLE (EYE ICON)
   ================================================== */

/**
 * Toggle password visibility
 * @param {string} inputId - password input field id
 * @param {HTMLElement} icon - eye icon element
 */
function togglePassword(inputId, icon) {
  let input = document.getElementById(inputId);

  if (input.type === "password") {
    input.type = "text";
    icon.textContent = "🙈";
  } else {
    input.type = "password";
    icon.textContent = "👁";
  }
}


/* ==================================================
   REGISTER FUNCTION (BACKEND CONNECTED)
   ================================================== */

/**
 * Register a new user (student / teacher)
 */
function register() {
  let name = document.getElementById("regName").value;
  let phone = document.getElementById("regPhone").value;
  let password = document.getElementById("regPassword").value;
  let role = document.getElementById("regRole").value;

  // Validation
  if (!name || !phone || !password) {
    alert("Please fill all fields");
    return;
  }

  fetch("/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: name,
      phone: phone,
      password: password,
      role: role
    })
  })
  .then(res => res.json())
  .then(data => {
    if (data.status === "success") {
      alert("Registered successfully");
      showLogin();
    } else {
      alert(data.message);
    }
  });
}


/* ==================================================
   LOGIN FUNCTION (REAL AUTHENTICATION)
   ================================================== */

/**
 * Login user using phone + password
 */
function login() {
  let phone = document.getElementById("loginPhone").value;
  let password = document.getElementById("loginPassword").value;

  if (!phone || !password) {
    alert("Enter phone and password");
    return;
  }

  fetch("/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone, password })
  })
  .then(res => res.json())
  .then(data => {
    if (data.status === "success") {

      // Save session info
      currentUserPhone = phone;
      currentUserRole = data.role;

      // Hide login card
      document.querySelector(".card").style.display = "none";

      // Teacher dashboard
      if (data.role === "teacher") {
        document.getElementById("teacherWelcome").innerText =
          "Welcome " + data.name;
        document.getElementById("teacherDashboard").style.display = "block";

        loadCoursesForTeacher();
      }

      // Student dashboard
      else {
        document.getElementById("studentWelcome").innerText =
          "Welcome " + data.name;
        document.getElementById("studentDashboard").style.display = "block";

        loadCoursesForStudent();
        loadMyCourses();
      }

    } else {
      alert(data.message);
    }
  });
}


/* ==================================================
   LOGOUT
   ================================================== */

/**
 * Logout user (simple SPA reload)
 */
function logout() {
  location.reload();
}


/* ==================================================
   TEACHER: COURSE MANAGEMENT
   ================================================== */

/**
 * Add a new course (Teacher only)
 */
function addCourse() {
  let course = document.getElementById("courseName").value;

  if (!course) {
    alert("Enter course name");
    return;
  }

  fetch("/add-course", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ course })
  })
  .then(() => {
    document.getElementById("courseName").value = "";
    loadCoursesForTeacher();
  });
}


/**
 * Load all courses for teacher
 * - Shows list
 * - Populates upload dropdown
 */
function loadCoursesForTeacher() {
  fetch("/get-courses")
    .then(res => res.json())
    .then(courses => {

      let list = document.getElementById("courseList");
      let dropdown = document.getElementById("uploadCourse");

      list.innerHTML = "";
      dropdown.innerHTML = "";

      courses.forEach(course => {
        // Course list
        let li = document.createElement("li");
        li.textContent = course;
        list.appendChild(li);

        // Upload dropdown
        let opt = document.createElement("option");
        opt.value = course;
        opt.textContent = course;
        dropdown.appendChild(opt);
      });
    });
}


/* ==================================================
   TEACHER: FILE UPLOAD WITH NOTE
   ================================================== */

/**
 * Upload course material with note
 */
function uploadFile() {
  let course = document.getElementById("uploadCourse").value;
  let file = document.getElementById("courseFile").files[0];
  let note = document.getElementById("fileNote").value;

  if (!course || !file) {
    alert("Select course and file");
    return;
  }

  let formData = new FormData();
  formData.append("course", course);
  formData.append("file", file);
  formData.append("note", note);

  fetch("/upload-file", {
    method: "POST",
    body: formData
  })
  .then(() => {
    alert("File uploaded successfully");
    document.getElementById("courseFile").value = "";
    document.getElementById("fileNote").value = "";
  });
}


/* ==================================================
   STUDENT: COURSE VIEW & ENROLLMENT
   ================================================== */

/**
 * Load all available courses for student
 */
function loadCoursesForStudent() {
  fetch("/get-courses")
    .then(res => res.json())
    .then(courses => {
      let list = document.getElementById("availableCourses");
      list.innerHTML = "";

      courses.forEach(course => {
        let li = document.createElement("li");
        li.innerHTML = `
          ${course}
          <button onclick="enrollCourse('${course}')">Enroll</button>
        `;
        list.appendChild(li);
      });
    });
}


/**
 * Enroll student in a course
 */
function enrollCourse(course) {
  fetch("/enroll-course", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      phone: currentUserPhone,
      course: course
    })
  })
  .then(() => {
    loadMyCourses();
  });
}


/**
 * Load courses the student enrolled in
 */
function loadMyCourses() {
  fetch(`/my-courses/${currentUserPhone}`)
    .then(res => res.json())
    .then(courses => {
      let list = document.getElementById("myCourses");
      list.innerHTML = "";

      courses.forEach(course => {
        let li = document.createElement("li");
        li.innerHTML = `
          <button onclick="showFiles('${course}')">
            ${course}
          </button>
        `;
        list.appendChild(li);
      });
    });
}


/* ==================================================
   STUDENT: FILE VIEW (SMALL CARD → CLICK TO OPEN)
   ================================================== */

/**
 * Show files for a selected course
 */
function showFiles(course) {
  fetch(`/course-files/${course}`)
    .then(res => res.json())
    .then(files => {
      let div = document.getElementById("courseFiles");
      div.innerHTML = `<h3>${course} Materials</h3>`;

      if (files.length === 0) {
        div.innerHTML += "<p>No materials uploaded yet.</p>";
        return;
      }

      files.forEach(f => {
        div.innerHTML += `
          <div class="file-card"
               onclick="openFile('${course}', '${f.file}')">
            <h4>${f.file}</h4>
            <p>${f.note || ""}</p>
          </div>
        `;
      });
    });
}


/**
 * Open file in new tab (preview)
 */
function openFile(course, file) {
  window.open(`/uploads/${course}/${file}`, "_blank");
}


/* ==================================================
   END OF FILE
   ================================================== */

