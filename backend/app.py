# Flask Backend for Smart Bin Advisor — CNN Image Classification
# This server loads the CNN model and predicts garbage type from uploaded images

from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
import tensorflow as tf
from PIL import Image
import io, base64, json, os

app = Flask(__name__)
CORS(app)  # allow React frontend to call this API

# Load CNN model and class names when server starts
model       = tf.keras.models.load_model("cnn_model.keras")
with open("class_names.json") as f:
    CLASS_NAMES = json.load(f)

IMG_SIZE = (224, 224)

# Bin info for each garbage class
BIN_INFO = {
    "cardboard": {"bin": "Blue",  "icon": "♻️",  "tip": "Flatten the box before placing in the blue recycling bin."},
    "glass":     {"bin": "Blue",  "icon": "♻️",  "tip": "Rinse the glass item and place in the blue recycling bin."},
    "metal":     {"bin": "Blue",  "icon": "♻️",  "tip": "Rinse the metal item and place in the blue recycling bin."},
    "paper":     {"bin": "Blue",  "icon": "♻️",  "tip": "Keep paper dry and clean before placing in the blue recycling bin."},
    "plastic":   {"bin": "Blue",  "icon": "♻️",  "tip": "Rinse the plastic item and place in the blue recycling bin."},
    "trash":     {"bin": "Black", "icon": "🗑️",  "tip": "Place in the black general waste bin. Try to reduce this type of waste."},
}

def preprocess_image(image_bytes):
    # Open image, resize to 224x224, normalize pixel values to 0-1
    img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    img = img.resize(IMG_SIZE)
    arr = np.array(img) / 255.0
    return np.expand_dims(arr, 0)  # add batch dimension

@app.route("/predict", methods=["POST"])
def predict():
    try:
        # Get image file from React
        if "file" not in request.files:
            return jsonify({"error": "No file uploaded"}), 400

        file       = request.files["file"]
        img_bytes  = file.read()

        # Preprocess and predict
        img_array  = preprocess_image(img_bytes)
        probs      = model.predict(img_array)[0]
        idx        = int(np.argmax(probs))
        label      = CLASS_NAMES[idx]
        confidence = round(float(probs[idx]) * 100, 1)
        info       = BIN_INFO.get(label, {"bin": "Black", "icon": "🗑️", "tip": "Place in general waste bin."})

        # Convert image to base64 so React can show preview
        b64   = base64.b64encode(img_bytes).decode()
        ext   = file.content_type.split("/")[-1]

        # All class probabilities
        all_probs = {CLASS_NAMES[i]: round(float(probs[i]) * 100, 1) for i in range(len(CLASS_NAMES))}

        return jsonify({
            "label":         label.upper(),
            "bin_color":     info["bin"],
            "bin_icon":      info["icon"],
            "tip":           info["tip"],
            "confidence":    confidence,
            "probabilities": all_probs,
            "image":         f"data:image/{ext};base64,{b64}"
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 400

@app.route("/", methods=["GET"])
def home():
    return jsonify({"status": "Smart Bin Advisor CNN API is running!"})

if __name__ == "__main__":
    app.run(debug=True, port=5000)
