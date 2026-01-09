from flask import Flask, render_template, request, jsonify, send_from_directory
from flask_cors import CORS
import os
from flask import send_from_directory

from werkzeug.utils import secure_filename

app = Flask(__name__)
CORS(app)

# ---------------- STORAGE ----------------
users = {}          # phone -> {name, password, role}
courses = []        # list of courses
enrollments = {}    # phone -> [courses]
course_files = {}   # course -> [files]

UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# ---------------- ROUTES ----------------

@app.route("/")
def home():
    return render_template("index.html")


# -------- REGISTER --------
@app.route("/register", methods=["POST"])
def register():
    data = request.get_json()
    phone = data.get("phone")

    if phone in users:
        return jsonify({"status": "error", "message": "User already exists"})

    users[phone] = {
        "name": data.get("name"),
        "password": data.get("password"),
        "role": data.get("role")
    }
    return jsonify({"status": "success"})


# -------- LOGIN --------
@app.route("/login", methods=["POST"])
def login():
    data = request.get_json()
    phone = data.get("phone")
    password = data.get("password")

    if phone not in users:
        return jsonify({"status": "error", "message": "User not found"})

    if users[phone]["password"] != password:
        return jsonify({"status": "error", "message": "Invalid password"})

    return jsonify({
        "status": "success",
        "name": users[phone]["name"],
        "role": users[phone]["role"]
    })


# -------- COURSES --------
@app.route("/add-course", methods=["POST"])
def add_course():
    course = request.get_json().get("course")
    if course not in courses:
        courses.append(course)
    return jsonify({"status": "success"})


@app.route("/get-courses")
def get_courses():
    return jsonify(courses)


# -------- ENROLLMENT --------
@app.route("/enroll-course", methods=["POST"])
def enroll_course():
    data = request.get_json()
    phone = data.get("phone")
    course = data.get("course")

    enrollments.setdefault(phone, [])
    if course not in enrollments[phone]:
        enrollments[phone].append(course)

    return jsonify({"status": "success"})


@app.route("/my-courses/<phone>")
def my_courses(phone):
    return jsonify(enrollments.get(phone, []))


# -------- FILE UPLOAD --------
@app.route("/upload-file", methods=["POST"])
def upload_file():
    course = request.form.get("course")
    note = request.form.get("note")
    file = request.files.get("file")

    course_path = os.path.join(UPLOAD_FOLDER, course)
    os.makedirs(course_path, exist_ok=True)

    filename = secure_filename(file.filename)
    file.save(os.path.join(course_path, filename))

    course_files.setdefault(course, []).append({
        "file": filename,
        "note": note
    })

    return jsonify({"status": "success"})
@app.route("/course-files/<course>", methods=["GET"])
def get_course_files(course):
    return jsonify(course_files.get(course, []))

@app.route("/uploads/<course>/<filename>")
def serve_uploaded_file(course, filename):
    return send_from_directory(
        os.path.join(UPLOAD_FOLDER, course),
        filename
    )

# ---------------- RUN ----------------
if __name__ == "__main__":
    app.run(debug=True)
