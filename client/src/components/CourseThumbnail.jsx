import { BookOpen } from "lucide-react";
import fileUrl from "../utils/fileUrl";

// Shows the course image, or a branded placeholder when there is none
export default function CourseThumbnail({ src, alt = "", className = "" }) {
  if (src) {
    return <img src={fileUrl(src)} alt={alt} loading="lazy" className={`object-cover ${className}`} />;
  }
  return (
    <div className={`flex items-center justify-center bg-linear-to-br from-brand-navy via-blue-800 to-brand-royal ${className}`}>
      <BookOpen size={36} className="text-white/80" />
    </div>
  );
}