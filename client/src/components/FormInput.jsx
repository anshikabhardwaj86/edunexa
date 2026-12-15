import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function FormInput({ label, id, type = "text", icon: Icon, error, ...props }) {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  const inputType = isPassword && show ? "text" : type;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <Icon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        )}
        <input
          id={id}
          type={inputType}
          aria-invalid={Boolean(error)}
          className={`w-full rounded-xl border bg-white py-2.5 pr-11 outline-none transition focus:ring-2 ${
            Icon ? "pl-10" : "pl-4"
          } ${
            error
              ? "border-red-400 focus:border-red-500 focus:ring-red-200"
              : "border-slate-300 focus:border-brand-royal focus:ring-brand-royal/20"
          }`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow(!show)}
            aria-label={show ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
          >
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}