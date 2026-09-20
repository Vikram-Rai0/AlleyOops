export default function ZoomImage({ children, className = "" }) {
  return (
    <div className={["overflow-hidden [&_img]:transition-transform [&_img]:duration-300 [&_img]:ease-out hover:[&_img]:scale-[1.02]", className].filter(Boolean).join(" ")}>
      {children}
    </div>
  );
}
