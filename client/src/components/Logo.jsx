import iconDark from "../assets/logo/edunexa-icon.svg";
import iconLight from "../assets/logo/edunexa-icon-light.svg";
import compactSrc from "../assets/logo/edunexa-logo-compact.svg";

/**
 * EduNexa brand logo.
 *  variant="full"    -> icon + "EduNexa" text (navbar, login, register)
 *  variant="icon"    -> icon only
 *  variant="compact" -> navy rounded square (collapsed sidebar)
 *  theme="dark"      -> navy text, for light backgrounds
 *  theme="light"     -> white text, for dark/navy backgrounds
 */
export default function Logo({ variant = "full", theme = "dark", size = 40, className = "" }) {
  if (variant === "compact") {
    return <img src={compactSrc} alt="EduNexa" width={size} height={size} className={className} />;
  }

  const iconSrc = theme === "light" ? iconLight : iconDark;

  if (variant === "icon") {
    return <img src={iconSrc} alt="EduNexa" width={size} height={size} className={className} />;
  }

  const eduColor = theme === "light" ? "text-white" : "text-brand-navy";
  const nexaColor = theme === "light" ? "text-brand-sky" : "text-brand-royal";

  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <img src={iconSrc} alt="" width={size} height={size} />
      <span className="text-2xl font-extrabold tracking-tight">
        <span className={eduColor}>Edu</span>
        <span className={nexaColor}>Nexa</span>
      </span>
    </span>
  );
}