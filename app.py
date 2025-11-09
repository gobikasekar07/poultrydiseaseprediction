import os
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import tensorflow as tf
import numpy as np
from PIL import Image
import io
from datetime import datetime

# ------------------------- App Setup -------------------------
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_FOLDER = os.path.join(BASE_DIR, 'uploads')
MODEL_PATH = os.path.join(BASE_DIR, "assets", "model", "chicken_disease_model.h5")
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg'}

app = Flask(__name__, static_folder='assets', template_folder=BASE_DIR)
CORS(app)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# ------------------------- Model Loading -------------------------
model_loaded = False
try:
    model = tf.keras.models.load_model(MODEL_PATH, compile=False)
    model_loaded = True
    print("✅ Model loaded successfully!")
except Exception as e:
    print(f"❌ Model load failed: {e}")
    model = None

# ------------------------- Disease Data -------------------------
DISEASE_CLASSES = ["Coccidiosis", "Healthy", "Newcastle Disease", "Salmonella"]
DISEASE_REMEDIES = {
    "Coccidiosis": ["Keep litter dry", "Use anticoccidials under vet advice", "Clean feeders/drinkers"],
    "Healthy": ["Maintain health practices", "Regular checkups", "Balanced nutrition"],
    "Newcastle Disease": ["Immediate isolation", "Biosecurity", "Seek vet support"],
    "Salmonella": ["Hygiene", "Safe feed/water", "Vet-guided antibiotics"]
}

# ------------------------- Helpers -------------------------
def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def preprocess_image(img: Image.Image):
    img = img.convert("RGB")
    img = img.resize((224, 224))
    img_array = np.asarray(img, dtype=np.float32) / 255.0
    return np.expand_dims(img_array, axis=0)

# ------------------------- Routes -------------------------

# HTML Pages
@app.route('/')
def home():
    return send_from_directory(BASE_DIR, 'index.html')

@app.route('/login')
def login():
    return send_from_directory(BASE_DIR, 'login.html')

@app.route('/register')
def register():
    return send_from_directory(BASE_DIR, 'register.html')

@app.route('/contact')
def contact():
    return send_from_directory(BASE_DIR, 'contact.html')

@app.route('/user-dashboard')
def user_dashboard():
    return send_from_directory(BASE_DIR, 'user-dashboard.html')

@app.route('/student-dashboard')
def student_dashboard():
    return send_from_directory(BASE_DIR, 'student-dashboard.html')

# Uploads
@app.route('/uploads/<filename>')
def uploaded_file(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

# Static files
@app.route('/css/<path:filename>')
def serve_css(filename):
    return send_from_directory(os.path.join(BASE_DIR, "css"), filename)

@app.route('/js/<path:filename>')
def serve_js(filename):
    return send_from_directory(os.path.join(BASE_DIR, "js"), filename)

# Serve image/model assets (for student dashboard)
@app.route('/assets/<path:filename>')
def serve_assets(filename):
    return send_from_directory(os.path.join(BASE_DIR, "assets"), filename)

# Prediction API
@app.route("/api/predict", methods=["POST"])
def predict_disease():
    if not model_loaded:
        return jsonify({'error': 'Model not loaded'}), 500

    if "image" not in request.files:
        return jsonify({"error": "No image provided"}), 400

    file = request.files["image"]
    if file.filename == "":
        return jsonify({"error": "No selected file"}), 400

    if not allowed_file(file.filename):
        return jsonify({"error": "Invalid file type"}), 400

    try:
        image = Image.open(io.BytesIO(file.read()))
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"{timestamp}_{file.filename}"
        file_path = os.path.join(app.config["UPLOAD_FOLDER"], filename)
        image.save(file_path)

        img_array = preprocess_image(image)
        preds = model.predict(img_array)
        idx = int(np.argmax(preds[0]))
        disease = DISEASE_CLASSES[idx]
        confidence = float(preds[0][idx])

        return jsonify({
            "prediction": disease,
            "confidence": f"{confidence*100:.2f}%",
            "remedies": DISEASE_REMEDIES.get(disease, []),
            "timestamp": timestamp,
            "model_used": True
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500



# ------------------------- Run App -------------------------
if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
