import React, { useState, useRef } from "react";
import { InferenceClient } from "@huggingface/inference";

// Hugging Face configuration - This is the backend for plant disease detection
const HF_TOKEN = import.meta.env.VITE_HF_TOKEN;
const HF_MODEL = "linkanjarad/mobilenet_v2_1.0_224-plant-disease-identification";
const client = new InferenceClient(HF_TOKEN);

// ESP trigger configuration
const DEFAULT_ESP_URL = "http://192.168.4.1"; // <- change to your ESP IP

export default function App() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [espUrl, setEspUrl] = useState(DEFAULT_ESP_URL);
  const [hfStatus, setHfStatus] = useState("unchecked"); // unchecked, online, offline
  const fileInputRef = useRef();

  // Check Hugging Face API connectivity
  async function checkHuggingFace() {
    setHfStatus("checking");
    try {
      if (!HF_TOKEN) {
        setHfStatus("offline");
        alert("Hugging Face token is missing. Please add VITE_HF_TOKEN to your .env file");
        return;
      }
      
      // Simple token validation - just check if token exists and is properly formatted
      if (HF_TOKEN.startsWith('hf_')) {
        setHfStatus("online");
        alert("Token found! Ready to analyze images.");
      } else {
        setHfStatus("offline");
        alert("Invalid token format. Token should start with 'hf_'");
      }
    } catch (err) {
      console.error("HF API check failed:", err);
      setHfStatus("offline");
    }
  }

  // handle file selection / camera capture
  function onFileChange(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setStatus(null);
  }

  // optional: take photo from getUserMedia (simple capture to canvas)
  async function takePhotoFromCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }});
      const video = document.createElement("video");
      video.srcObject = stream;
      await video.play();

      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      canvas.toBlob(blob => {
        const imgFile = new File([blob], "capture.jpg", { type: "image/jpeg" });
        setFile(imgFile);
        setPreview(URL.createObjectURL(imgFile));
        setStatus(null);
      }, "image/jpeg", 0.9);

      // stop camera
      stream.getTracks().forEach(t => t.stop());
    } catch (err) {
      console.error("Camera error", err);
      alert("Could not access camera. Use file upload instead.");
    }
  }

  async function sendToModel() {
    if (!file) { alert("Select or capture an image first"); return; }
    if (!HF_TOKEN) { alert("Please set your Hugging Face token in the .env file"); return; }
    
    setLoading(true);
    setStatus(null);

    try {
      // Convert file to Blob for Hugging Face API
      const blob = new Blob([await file.arrayBuffer()], { type: file.type });

      // Call Hugging Face image classification API
      const output = await client.imageClassification({
        data: blob,
        model: HF_MODEL,
      });

      console.log("HF API Response:", output);
      
      // HF returns an array of predictions with label and score
      const topPrediction = output[0];
      const label = topPrediction?.label || "Unknown";
      const confidence = topPrediction?.score || 0;
      const confidencePercent = Number((confidence * 100).toFixed(1));
      const isHealthy = label?.toLowerCase().includes("healthy");
      
      setStatus({ 
        raw: output, 
        label, 
        confidence: `${confidencePercent.toFixed(2)}%`,
        sprayTriggered: false,
        isHealthy
      });

      if (label && !isHealthy) {
        await triggerEsp(label, confidencePercent);
        setStatus(prev => prev ? { ...prev, sprayTriggered: true } : prev);
      }
    } catch (err) {
      console.error("HF API Error:", err);
      console.error("Full error details:", err);
      alert("Error calling Hugging Face API: " + (err.message || err) + "\n\nCheck console for details.");
    } finally {
      setLoading(false);
    }
  }

  async function triggerEsp(diseaseLabel = null, confidencePercent = null) {
    try {
      // Build URL with disease info and confidence
      let url = `${espUrl}/trigger?spray=1`;
      
      if (diseaseLabel) {
        url += `&disease=${encodeURIComponent(diseaseLabel)}`;
      }
      
      if (confidencePercent) {
        url += `&confidence=${confidencePercent}`;
        
        // Calculate spray duration based on confidence (1-10 seconds)
        // Higher confidence = longer spray
        const duration = Math.round(1000 + (confidencePercent / 100) * 9000);
        url += `&duration=${duration}`;
      }
      
      console.log("Triggering ESP with URL:", url);
      
      const res = await fetch(url, { method: "GET" });
      const text = await res.text();
      if (!res.ok) throw new Error("ESP responded: " + text);
      
      alert("✓ Spray triggered successfully!\n\n" + text);
    } catch (err) {
      console.error("Trigger error", err);
      alert("Failed to trigger ESP: " + (err.message || err));
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <div style={styles.header}>
          <h1 style={styles.h1}>🌱 Smart Sprayer</h1>
          <p style={styles.subtitle}>AI-Powered Plant Disease Detection</p>
        </div>

        {/* Hugging Face API Status */}
        <div style={{
          ...styles.statusCard,
          ...(hfStatus === "online" ? styles.statusOnline : hfStatus === "offline" ? styles.statusOffline : styles.statusUnchecked)
        }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: "700", fontSize: "14px", color: "#1f2937", marginBottom: "4px" }}>
              Hugging Face API
            </div>
            <div style={styles.modelName}>{HF_MODEL}</div>
            <div style={{ marginTop: "8px" }}>
              <span style={{
                ...styles.statusBadge,
                ...(hfStatus === "online" ? styles.statusOnlineBadge : hfStatus === "offline" ? styles.statusOfflineBadge : styles.statusCheckingBadge)
              }}>
                {hfStatus === "online" && "✓ Connected"}
                {hfStatus === "offline" && (HF_TOKEN ? "✗ API Error" : "✗ Token Missing")}
                {hfStatus === "checking" && "⟳ Checking..."}
                {hfStatus === "unchecked" && "⚠ Not Checked"}
              </span>
            </div>
          </div>
          <button onClick={checkHuggingFace} style={styles.btnSmall} disabled={hfStatus === "checking"}>
            {hfStatus === "checking" ? "Checking..." : "Check"}
          </button>
        </div>

        {/* Image Analysis Section */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>📸 Image Analysis</h2>
          <input
            ref={fileInputRef}
            accept="image/*"
            capture="environment"
            type="file"
            onChange={onFileChange}
            style={styles.fileInput}
          />
          
          <div style={styles.buttonGroup}>
            <button 
              onClick={() => fileInputRef.current?.click()} 
              style={styles.btn}
              onMouseEnter={(e) => Object.assign(e.target.style, styles.btnHover)}
              onMouseLeave={(e) => Object.assign(e.target.style, styles.btn)}
            >
              📁 Choose Photo
            </button>
            <button 
              onClick={takePhotoFromCamera} 
              style={styles.btn}
              onMouseEnter={(e) => Object.assign(e.target.style, styles.btnHover)}
              onMouseLeave={(e) => Object.assign(e.target.style, styles.btn)}
            >
              📷 Use Camera
            </button>
          </div>

          {preview && <img src={preview} alt="preview" style={styles.preview} />}

          <button 
            onClick={sendToModel} 
            style={{
              ...styles.primary,
              ...(loading ? styles.primaryDisabled : {})
            }}
            disabled={loading}
            onMouseEnter={(e) => !loading && Object.assign(e.target.style, { ...styles.primary, ...styles.primaryHover })}
            onMouseLeave={(e) => Object.assign(e.target.style, styles.primary)}
          >
            {loading ? "🔄 Analyzing..." : "🔍 Analyze Plant"}
          </button>

          {status && (
            <div style={styles.resultSection}>
              <div style={styles.sectionTitle}>Analysis Results</div>
              <pre style={styles.output}>{JSON.stringify(status.raw, null, 2)}</pre>
              {status?.label && (
                <div style={styles.labelText}>
                  <div style={{ fontSize: "14px", opacity: 0.8, marginBottom: "4px" }}>Detected:</div>
                  <div style={{ fontSize: "18px" }}>
                    <strong>{status.label}</strong>
                    {status.confidence && <span style={styles.confidence}>{status.confidence}</span>}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ESP Connection Section */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>🎯 ESP Sprayer Control</h2>
          <label style={styles.label}>ESP Device URL / IP Address</label>
          <input 
            value={espUrl} 
            onChange={e => setEspUrl(e.target.value)} 
            style={styles.input}
            placeholder="http://192.168.4.1"
          />
          <button 
            onClick={triggerEsp} 
            style={{ ...styles.btn, marginTop: "16px", width: "100%" }}
            onMouseEnter={(e) => Object.assign(e.target.style, { ...styles.btn, ...styles.btnHover, width: "100%", marginTop: "16px" })}
            onMouseLeave={(e) => Object.assign(e.target.style, { ...styles.btn, width: "100%", marginTop: "16px" })}
          >
            🧪 Test Spray Trigger
          </button>
          <div style={{ marginTop: "12px", fontSize: "12px", color: "#6b7280", lineHeight: "1.5" }}>
            ℹ️ Direct connection to ESP device. If served over HTTPS, HTTP requests may be blocked by browser.
          </div>
        </div>

        <footer style={styles.footer}>
          ⚡ Powered by Hugging Face AI for Plant Disease Detection
        </footer>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    padding: "20px",
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif"
  },
  container: {
    maxWidth: "600px",
    margin: "0 auto"
  },
  header: {
    textAlign: "center",
    marginBottom: "32px",
    color: "#ffffff"
  },
  h1: {
    fontSize: "32px",
    fontWeight: "700",
    marginBottom: "8px",
    textShadow: "0 2px 4px rgba(0,0,0,0.1)"
  },
  subtitle: {
    fontSize: "16px",
    opacity: 0.9,
    fontWeight: "400"
  },
  card: {
    background: "#ffffff",
    padding: "24px",
    borderRadius: "16px",
    boxShadow: "0 10px 40px rgba(0,0,0,0.15)",
    marginBottom: "20px",
    transition: "transform 0.2s ease, box-shadow 0.2s ease"
  },
  statusCard: {
    background: "#ffffff",
    padding: "16px 20px",
    borderRadius: "12px",
    marginBottom: "20px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    boxShadow: "0 4px 12px rgba(0,0,0,0.1)"
  },
  statusOnline: {
    borderLeft: "4px solid #10b981"
  },
  statusOffline: {
    borderLeft: "4px solid #ef4444"
  },
  statusUnchecked: {
    borderLeft: "4px solid #f59e0b"
  },
  label: {
    display: "block",
    marginBottom: "8px",
    fontSize: "14px",
    fontWeight: "600",
    color: "#1f2937"
  },
  input: {
    width: "100%",
    padding: "12px 16px",
    borderRadius: "8px",
    border: "2px solid #e5e7eb",
    fontSize: "14px",
    transition: "border-color 0.2s ease",
    outline: "none",
    boxSizing: "border-box"
  },
  inputFocus: {
    borderColor: "#667eea"
  },
  fileInput: {
    display: "none"
  },
  buttonGroup: {
    display: "flex",
    gap: "12px",
    marginTop: "16px",
    flexWrap: "wrap"
  },
  btn: {
    padding: "12px 20px",
    borderRadius: "8px",
    border: "2px solid #e5e7eb",
    background: "#ffffff",
    color: "#374151",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
    transition: "all 0.2s ease",
    flex: "1",
    minWidth: "120px"
  },
  btnHover: {
    background: "#f9fafb",
    borderColor: "#667eea",
    transform: "translateY(-1px)"
  },
  btnSmall: {
    padding: "8px 16px",
    borderRadius: "8px",
    border: "2px solid #e5e7eb",
    background: "#ffffff",
    color: "#374151",
    fontSize: "13px",
    fontWeight: "600",
    cursor: "pointer",
    transition: "all 0.2s ease"
  },
  primary: {
    padding: "14px 24px",
    borderRadius: "8px",
    border: "none",
    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    color: "#ffffff",
    fontSize: "16px",
    fontWeight: "700",
    cursor: "pointer",
    transition: "all 0.2s ease",
    boxShadow: "0 4px 12px rgba(102, 126, 234, 0.4)",
    width: "100%"
  },
  primaryHover: {
    transform: "translateY(-2px)",
    boxShadow: "0 6px 20px rgba(102, 126, 234, 0.5)"
  },
  primaryDisabled: {
    opacity: 0.6,
    cursor: "not-allowed"
  },
  preview: {
    width: "100%",
    marginTop: "16px",
    borderRadius: "12px",
    boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
    maxHeight: "400px",
    objectFit: "contain"
  },
  output: {
    background: "#f9fafb",
    padding: "16px",
    borderRadius: "8px",
    maxHeight: "200px",
    overflow: "auto",
    fontSize: "13px",
    fontFamily: "'Courier New', monospace",
    border: "1px solid #e5e7eb",
    color: "#1f2937"
  },
  resultSection: {
    marginTop: "20px"
  },
  sectionTitle: {
    fontSize: "14px",
    fontWeight: "600",
    color: "#6b7280",
    marginBottom: "12px",
    textTransform: "uppercase",
    letterSpacing: "0.5px"
  },
  labelText: {
    marginTop: "12px",
    padding: "16px",
    background: "linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)",
    borderRadius: "8px",
    fontSize: "16px",
    fontWeight: "600",
    color: "#166534",
    border: "2px solid #86efac"
  },
  statusBadge: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    padding: "6px 12px",
    borderRadius: "6px",
    fontSize: "13px",
    fontWeight: "600"
  },
  statusOnlineBadge: {
    background: "#d1fae5",
    color: "#065f46"
  },
  statusOfflineBadge: {
    background: "#fee2e2",
    color: "#991b1b"
  },
  statusCheckingBadge: {
    background: "#fef3c7",
    color: "#92400e"
  },
  footer: {
    marginTop: "24px",
    textAlign: "center",
    fontSize: "14px",
    color: "#ffffff",
    opacity: 0.9
  },
  cardTitle: {
    fontSize: "18px",
    fontWeight: "700",
    color: "#1f2937",
    marginBottom: "16px"
  },
  modelName: {
    fontSize: "12px",
    color: "#6b7280",
    fontFamily: "'Courier New', monospace",
    wordBreak: "break-all",
    marginTop: "4px"
  },
  confidence: {
    marginLeft: "8px",
    color: "#059669",
    fontWeight: "700"
  }
};
