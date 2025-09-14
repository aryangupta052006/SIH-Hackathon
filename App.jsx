import { useState } from "react";
import { QRCodeCanvas } from "qrcode.react";

export default function App() {
  const [patientData, setPatientData] = useState({
    id: "123",
    name: "Rahul",
    age: 28,
    bloodGroup: "O+",
    condition: "Diabetes",
  });

  // Generate QR code string from patientData
  const qrValue = JSON.stringify(patientData);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setPatientData((prev) => ({ ...prev, [name]: value }));
  };

  const copyQRData = () => {
    navigator.clipboard.writeText(qrValue);
    alert("QR code data copied to clipboard!");
  };

  return (
    <div style={{ textAlign: "center", marginTop: "50px", fontFamily: "Arial, sans-serif" }}>
      <h1 style={{ marginBottom: "30px" }}>Digital Health Record</h1>

      {/* QR Code */}
      <QRCodeCanvas value={qrValue} size={200} />

      <br /><br />

      {/* Input fields */}
      <div style={{ display: "inline-block", textAlign: "left" }}>
        {Object.keys(patientData).map((key) => (
          <div key={key} style={{ marginBottom: "10px" }}>
            <label style={{ marginRight: "10px", fontWeight: "bold", width: "100px", display: "inline-block" }}>
              {key.charAt(0).toUpperCase() + key.slice(1)}:
            </label>
            <input
              type={key === "age" ? "number" : "text"}
              name={key}
              value={patientData[key]}
              onChange={handleChange}
              style={{
                padding: "5px 10px",
                fontSize: "14px",
                width: "200px",
                borderRadius: "5px",
                border: "1px solid #ccc",
              }}
            />
          </div>
        ))}
      </div>

      <br /><br />

      {/* Copy button */}
      <button
        onClick={copyQRData}
        style={{
          padding: "10px 20px",
          fontSize: "16px",
          backgroundColor: "#4CAF50",
          color: "white",
          border: "none",
          borderRadius: "5px",
          cursor: "pointer",
        }}
      >
        Copy QR Code Data
      </button>
    </div>
  );
}
