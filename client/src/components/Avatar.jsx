import { useState } from "react";
import fileUrl from "../utils/fileUrl";

export default function Avatar({ name = "", src = "", size = 40, className = "" }) {
  // If the image file is missing, fall back to the initial
  const [failedSrc, setFailedSrc] = useState("");
  const style = { width: size, height: size };

  if (src && failedSrc !== src) {
    return (
      <img
        src={fileUrl(src)}
        alt=""
        style={style}
        onError={() => setFailedSrc(src)}
        className={`shrink-0 rounded-full object-cover ${className}`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      style={{ ...style, fontSize: size * 0.4 }}
      className={`flex shrink-0 items-center justify-center rounded-full bg-brand-royal font-bold text-white ${className}`}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}