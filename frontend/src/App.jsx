import { useState, useRef } from "react";
import "./App.css";

const BIN_COLORS = {
  "Blue":  { bg: "#1d4ed8", light: "#dbeafe", label: "Recycling Bin",  icon: "♻️"  },
  "Black": { bg: "#1f2937", light: "#f3f4f6", label: "General Waste",  icon: "🗑️"  },
};

const CLASS_EMOJIS = {
  CARDBOARD: "📦",
  GLASS:     "🍾",
  METAL:     "🥫",
  PAPER:     "📄",
  PLASTIC:   "♻️",
  TRASH:     "🗑️",
};

export default function App() {
  const [image,    setImage]    = useState(null);   // preview URL
  const [file,     setFile]     = useState(null);   // actual file
  const [result,   setResult]   = useState(null);   // prediction result
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef();

  const handleFile = (f) => {
    if (!f) return;
    setFile(f);
    setImage(URL.createObjectURL(f));
    setResult(null);
    setError(null);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f && f.type.startsWith("image/")) handleFile(f);
  };

  const handlePredict = async () => {
    if (!file) return;
    setLoading(true);
    setResult(null);
    setError(null);

    try {
      const form = new FormData();
      form.append("file", file);
      const res  = await fetch("http://localhost:5000/predict", {
        method: "POST",
        body:   form,
      });
      const data = await res.json();
      if (data.error) setError(data.error);
      else setResult(data);
    } catch {
      setError("Cannot connect to Flask. Make sure app.py is running on port 5000.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setImage(null);
    setFile(null);
    setResult(null);
    setError(null);
  };

  const bin = result ? BIN_COLORS[result.bin_color] || BIN_COLORS["Black"] : null;

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-inner">
          <span className="logo">🌍</span>
          <div>
            <h1>Smart Bin Advisor</h1>
            <p>AI-powered garbage classification · Deep Learning CNN</p>
          </div>
        </div>
      </header>

      <main className="main">
        {/* Left — upload */}
        <section className="card upload-card">
          <h2 className="card-title">Upload Garbage Image</h2>
          <p className="card-desc">Take a photo of your garbage and the AI will identify what type it is</p>

          {/* Drop zone */}
          <div
            className={`dropzone ${dragging ? "dropzone--active" : ""} ${image ? "dropzone--filled" : ""}`}
            onClick={() => inputRef.current.click()}
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            {image ? (
              <img src={image} alt="preview" className="preview-img" />
            ) : (
              <div className="dropzone-placeholder">
                <span className="drop-icon">📸</span>
                <p className="drop-text">Click or drag & drop image here</p>
                <p className="drop-sub">JPG, PNG supported</p>
              </div>
            )}
          </div>

          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={e => handleFile(e.target.files[0])}
          />

          {/* Example classes */}
          <div className="classes-row">
            {Object.entries(CLASS_EMOJIS).map(([cls, emoji]) => (
              <div key={cls} className="class-chip">
                <span>{emoji}</span>
                <span>{cls}</span>
              </div>
            ))}
          </div>

          <div className="btn-row">
            <button
              className="btn-predict"
              onClick={handlePredict}
              disabled={!file || loading}
            >
              {loading ? "Analysing..." : "Identify Garbage →"}
            </button>
            <button className="btn-reset" onClick={handleReset}>Reset</button>
          </div>
        </section>

        {/* Right — result */}
        <section className="card result-card">
          <h2 className="card-title">Classification Result</h2>

          {/* Empty */}
          {!result && !error && !loading && (
            <div className="empty-state">
              <div className="earth-anim">🌍</div>
              <p>Upload a garbage image and click<br/><strong>Identify Garbage</strong></p>
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className="empty-state">
              <div className="spinner" />
              <p>CNN model is analysing your image...</p>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="error-box">
              <span>⚠️</span>
              <p>{error}</p>
            </div>
          )}

          {/* Result */}
          {result && bin && (
            <div className="result-content" style={{ "--bin-bg": bin.bg, "--bin-light": bin.light }}>

              {/* Image preview */}
              <img src={result.image} alt="uploaded" className="result-img" />

              {/* Prediction badge */}
              <div className="pred-badge">
                <span className="pred-emoji">
                  {CLASS_EMOJIS[result.label] || "🗑️"}
                </span>
                <div>
                  <p className="pred-label">{result.label}</p>
                  <p className="pred-conf">Confidence: {result.confidence}%</p>
                </div>
              </div>

              {/* Bin result */}
              <div className="bin-box" style={{ background: bin.light, borderColor: bin.bg + "44" }}>
                <div className="bin-icon-circle" style={{ background: bin.bg }}>
                  <span>{bin.icon}</span>
                </div>
                <div>
                  <p className="bin-name" style={{ color: bin.bg }}>{bin.label}</p>
                  <p className="bin-color-label">{result.bin_color} Bin</p>
                </div>
              </div>

              {/* Confidence bar */}
              <div className="conf-section">
                <div className="conf-row">
                  <span>AI Confidence</span>
                  <strong>{result.confidence}%</strong>
                </div>
                <div className="bar-bg">
                  <div
                    className="bar-fill"
                    style={{ width: `${result.confidence}%`, background: bin.bg }}
                  />
                </div>
              </div>

              {/* Tip */}
              <div className="tip-box" style={{ background: bin.light }}>
                <span>💡</span>
                <p>{result.tip}</p>
              </div>

              {/* All probabilities */}
              <div className="probs">
                <p className="probs-title">All Class Probabilities</p>
                {Object.entries(result.probabilities)
                  .sort((a, b) => b[1] - a[1])
                  .map(([cls, pct]) => (
                  <div key={cls} className="prob-row">
                    <span className="prob-cls">
                      {CLASS_EMOJIS[cls.toUpperCase()] || "🗑️"} {cls}
                    </span>
                    <div className="prob-bar-bg">
                      <div className="prob-bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="prob-pct">{pct}%</span>
                  </div>
                ))}
              </div>

              <p className="disclaimer">
                AI predictions may not always be 100% accurate. Use your judgement.
              </p>
            </div>
          )}

          {/* About */}
          <div className="about-box">
            <h3>About This Model</h3>
            <p>Built using CNN Deep Learning — trained on 2,467 garbage images across 6 classes using Custom CNN and MobileNetV2 Transfer Learning.</p>
            <div className="tags">
              <span className="tag">CNN</span>
              <span className="tag">MobileNetV2</span>
              <span className="tag">TensorFlow</span>
              <span className="tag">Flask</span>
              <span className="tag">React</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
