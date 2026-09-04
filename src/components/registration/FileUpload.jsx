import { useRef, useState } from "react";
import { UploadCloud, X, Image as ImageIcon } from "lucide-react";

/* Image upload with drag-and-drop. The file is downscaled on the client
   (max 640px, JPEG) so previews stay small enough for localStorage drafts and
   the eventual upload payload. Returns a data URL via onChange. */
const MAX_BYTES = 8 * 1024 * 1024;

function downscale(file, max = 640) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      c.getContext("2d").drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Could not read image")); };
    img.src = url;
  });
}

export default function FileUpload({ label, value, onChange, hint, error, shape = "doc", required }) {
  const inputRef = useRef(null);
  const [drag, setDrag] = useState(false);
  const [localErr, setLocalErr] = useState("");

  const handle = async (file) => {
    setLocalErr("");
    if (!file) return;
    if (!file.type.startsWith("image/")) { setLocalErr("Only image files (JPG, PNG) are accepted"); return; }
    if (file.size > MAX_BYTES) { setLocalErr("File is larger than 8 MB"); return; }
    try { onChange(await downscale(file, shape === "photo" ? 480 : 900)); }
    catch { setLocalErr("Could not read the image"); }
  };

  const err = error || localErr;
  return (
    <div className={`upload ${shape} ${err ? "has-error" : ""}`}>
      <label>{label}{required && <span className="req">*</span>}</label>
      {value ? (
        <div className="upload-preview">
          <img src={value} alt={label} />
          <button type="button" className="upload-remove" onClick={() => onChange("")} aria-label="Remove"><X size={14} /></button>
        </div>
      ) : (
        <button
          type="button"
          className={`upload-box ${drag ? "drag" : ""}`}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); handle(e.dataTransfer.files?.[0]); }}
        >
          {shape === "photo" ? <ImageIcon size={26} /> : <UploadCloud size={26} />}
          <b>Click or drop an image</b>
          <span>{hint || "JPG or PNG, up to 8 MB"}</span>
        </button>
      )}
      <input ref={inputRef} type="file" accept="image/*" hidden onChange={(e) => { handle(e.target.files?.[0]); e.target.value = ""; }} />
      {err && <div className="field-error">{err}</div>}
    </div>
  );
}
