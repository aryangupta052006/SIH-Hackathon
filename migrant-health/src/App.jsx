import React, { useEffect, useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import QrScanner from "qr-scanner";

// Full single-file React component (App.jsx) for a Digital Health Record MVP
// Features:
// - Add / edit / delete patient records
// - Persist records to localStorage
// - Generate QR code for each patient (JSON payload)
// - Download QR code image
// - Scan QR via camera (uses `qr-scanner` package) or via image file upload
// - Search and simple dashboard

export default function App() {
  const [patients, setPatients] = useState([]);
  const [form, setForm] = useState({
    id: "",
    name: "",
    age: "",
    bloodGroup: "",
    condition: "",
  });
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const videoRef = useRef(null);
  const qrScannerRef = useRef(null);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem("dhr_patients");
      if (stored) setPatients(JSON.parse(stored));
    } catch (e) {
      console.error("Failed to parse stored patients", e);
    }
  }, []);

  // Persist on change
  useEffect(() => {
    localStorage.setItem("dhr_patients", JSON.stringify(patients));
  }, [patients]);

  // Form handlers
  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
  };

  const resetForm = () => {
    setForm({ id: "", name: "", age: "", bloodGroup: "", condition: "" });
    setEditingId(null);
  };

  const addOrUpdatePatient = (e) => {
    e.preventDefault();
    if (!form.id || !form.name) {
      alert("Please provide at least ID and Name");
      return;
    }
    if (editingId) {
      setPatients((prev) => prev.map((p) => (p.id === editingId ? { ...form } : p)));
    } else {
      // Prevent duplicate id
      if (patients.some((p) => p.id === form.id)) {
        alert("Patient ID already exists. Use a unique ID or edit the patient.");
        return;
      }
      setPatients((prev) => [form, ...prev]);
    }
    resetForm();
  };

  const editPatient = (id) => {
    const p = patients.find((x) => x.id === id);
    if (!p) return;
    setForm(p);
    setEditingId(id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deletePatient = (id) => {
    if (!confirm("Delete this patient permanently?")) return;
    setPatients((prev) => prev.filter((p) => p.id !== id));
  };

  // Download QR image for a patient
  const downloadQR = (patient) => {
    const canvas = document.getElementById(`qr_${patient.id}`)?.querySelector("canvas");
    if (!canvas) {
      alert("QR not ready");
      return;
    }
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `patient_${patient.id}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  // Start camera scanning using qr-scanner
  const startCameraScan = async () => {
    setScanResult(null);
    if (scanning) return;
    try {
      if (!videoRef.current) return;
      // request camera and attach
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      videoRef.current.srcObject = stream;
      await videoRef.current.play();

      // initialize QrScanner
      qrScannerRef.current = new QrScanner(videoRef.current, (result) => {
        setScanResult(result?.data || result);
        stopCameraScan();
      });
      qrScannerRef.current.start();
      setScanning(true);
    } catch (err) {
      console.error(err);
      alert("Could not start camera. Make sure you allowed camera access.");
    }
  };

  const stopCameraScan = () => {
    setScanning(false);
    if (qrScannerRef.current) {
      qrScannerRef.current.stop();
      qrScannerRef.current.destroy();
      qrScannerRef.current = null;
    }
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks();
      tracks.forEach((t) => t.stop());
      videoRef.current.srcObject = null;
    }
  };

  // Scan from an uploaded image file
  const handleFileScan = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const result = await QrScanner.scanImage(file, { returnDetailedScanResult: true });
      setScanResult(result?.data || result?.raw || JSON.stringify(result));
    } catch (err) {
      console.error(err);
      alert("No QR code found in the image");
    }
  };

  // When a scan result appears, if it's JSON and matches a patient, show an info toast
  useEffect(() => {
    if (!scanResult) return;
    let parsed = null;
    try {
      parsed = JSON.parse(scanResult);
    } catch (e) {
      // not JSON
    }
    if (parsed && parsed.id) {
      const p = patients.find((x) => x.id === parsed.id);
      if (p) alert(`Scanned patient found: ${p.name} (ID: ${p.id})`);
      else alert(`Scanned data: ${scanResult}`);
    } else {
      alert(`Scanned data: ${scanResult}`);
    }
  }, [scanResult]);

  const filtered = patients.filter((p) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return Object.values(p).join(" ").toLowerCase().includes(s);
  });

  return (
    <div style={{ maxWidth: 980, margin: "30px auto", fontFamily: "Inter, Arial, sans-serif" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h2 style={{ margin: 0 }}>Digital Health Record — Hackathon MVP</h2>
        <div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search patients by name / id / condition"
            style={{ padding: "8px 12px", borderRadius: 6, border: "1px solid #ddd", width: 320 }}
          />
        </div>
      </header>

      {/* Form + QR preview */}
      <section style={{ display: "flex", gap: 20, alignItems: "flex-start", marginBottom: 30 }}>
        <form onSubmit={addOrUpdatePatient} style={{ flex: 1, padding: 18, border: "1px solid #eee", borderRadius: 8 }}>
          <h3 style={{ marginTop: 0 }}>{editingId ? "Edit Patient" : "Add Patient"}</h3>

          <label style={{ display: "block", marginBottom: 8 }}>
            ID <span style={{ color: "#999" }}>(unique)</span>
            <input name="id" value={form.id} onChange={handleFormChange} style={{ width: "100%", padding: 8, marginTop: 6 }} />
          </label>

          <label style={{ display: "block", marginBottom: 8 }}>
            Name
            <input name="name" value={form.name} onChange={handleFormChange} style={{ width: "100%", padding: 8, marginTop: 6 }} />
          </label>

          <div style={{ display: "flex", gap: 10 }}>
            <label style={{ flex: 1 }}>
              Age
              <input name="age" value={form.age} onChange={handleFormChange} type="number" style={{ width: "100%", padding: 8, marginTop: 6 }} />
            </label>
            <label style={{ flex: 1 }}>
              Blood Group
              <input name="bloodGroup" value={form.bloodGroup} onChange={handleFormChange} style={{ width: "100%", padding: 8, marginTop: 6 }} />
            </label>
          </div>

          <label style={{ display: "block", marginTop: 10 }}>
            Condition / Notes
            <input name="condition" value={form.condition} onChange={handleFormChange} style={{ width: "100%", padding: 8, marginTop: 6 }} />
          </label>

          <div style={{ marginTop: 12, display: "flex", gap: 10 }}>
            <button type="submit" style={{ padding: "8px 14px", borderRadius: 6, background: "#2563eb", color: "white", border: "none" }}>
              {editingId ? "Update" : "Add"}
            </button>
            <button type="button" onClick={resetForm} style={{ padding: "8px 14px", borderRadius: 6 }}>
              Reset
            </button>
          </div>
        </form>

        <aside style={{ width: 260, textAlign: "center", padding: 18, border: "1px solid #eee", borderRadius: 8 }}>
          <h4 style={{ marginTop: 0 }}>QR Preview</h4>
          <div style={{ border: "1px solid #f0f0f0", padding: 10, borderRadius: 6, display: "inline-block" }}>
            <QRCodeCanvas id={`qr_live`} value={JSON.stringify(form.id ? form : { id: "", name: "", age: "", bloodGroup: "", condition: "" })} size={170} />
          </div>
          <p style={{ fontSize: 12, color: "#666", marginTop: 10 }}>Scan this QR to get the entered details</p>
        </aside>
      </section>

      {/* Scanner controls */}
      <section style={{ marginBottom: 30, padding: 18, border: "1px solid #f5f5f5", borderRadius: 8 }}>
        <h3 style={{ marginTop: 0 }}>Scan QR</h3>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <button onClick={startCameraScan} disabled={scanning} style={{ padding: "8px 12px", borderRadius: 6 }}>
            Start Camera Scan
          </button>
          <button onClick={stopCameraScan} disabled={!scanning} style={{ padding: "8px 12px", borderRadius: 6 }}>
            Stop Camera Scan
          </button>

          <label style={{ display: "inline-block" }}>
            Upload Image to Scan
            <input type="file" accept="image/*" onChange={handleFileScan} style={{ display: "block", marginTop: 6 }} />
          </label>

          <div style={{ marginLeft: "auto", fontSize: 14 }}>
            {scanResult ? (
              <strong>Last scan: {typeof scanResult === "string" ? scanResult.slice(0, 80) : JSON.stringify(scanResult).slice(0, 80)}</strong>
            ) : (
              <span style={{ color: "#666" }}>No scan yet</span>
            )}
          </div>
        </div>

        <div style={{ marginTop: 14 }}>
          <video ref={videoRef} style={{ width: 320, maxWidth: "100%", borderRadius: 6, border: "1px solid #ddd" }} muted playsInline />
        </div>
      </section>

      {/* Patients list */}
      <section>
        <h3 style={{ marginTop: 0 }}>Patients ({filtered.length})</h3>
        {filtered.length === 0 ? (
          <p style={{ color: "#666" }}>No patients found. Add one using the form above.</p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 12 }}>
            {filtered.map((p) => (
              <div key={p.id} style={{ border: "1px solid #eee", padding: 12, borderRadius: 8, position: "relative" }}>
                <div style={{ display: "flex", gap: 12 }}>
                  <div id={`qr_${p.id}`}>
                    <QRCodeCanvas value={JSON.stringify(p)} size={90} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700 }}>{p.name}</div>
                    <div style={{ fontSize: 13, color: "#555" }}>ID: {p.id}</div>
                    <div style={{ fontSize: 13, color: "#555" }}>Age: {p.age}</div>
                    <div style={{ fontSize: 13, color: "#555" }}>Blood: {p.bloodGroup}</div>
                    <div style={{ fontSize: 13, color: "#555" }}>Condition: {p.condition}</div>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                  <button onClick={() => editPatient(p.id)} style={{ padding: "6px 10px", borderRadius: 6 }}>
                    Edit
                  </button>
                  <button onClick={() => deletePatient(p.id)} style={{ padding: "6px 10px", borderRadius: 6 }}>
                    Delete
                  </button>
                  <button onClick={() => downloadQR(p)} style={{ padding: "6px 10px", borderRadius: 6 }}>
                    Download QR
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <footer style={{ marginTop: 30, color: "#888", fontSize: 13 }}>
        Built for SIH Hackathon — Digital Health Record MVP. Data stored locally in your browser.
      </footer>
    </div>
  );
}
