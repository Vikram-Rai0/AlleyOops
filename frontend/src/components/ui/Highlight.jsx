import { CRIMSON } from "../../constants/brand";

/**
 * Wraps the first occurrence of `query` inside `text` with a
 * <mark> that uses the brand crimson highlight style.
 */
export default function Highlight({ text, query }) {
  if (!query || !text) return <>{text}</>;

  const str = String(text);
  const idx = str.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return <>{str}</>;

  return (
    <>
      {str.slice(0, idx)}
      <mark
        className="rounded-[2px] px-0.5"
        style={{ background: `${CRIMSON}28`, color: CRIMSON }}
      >
        {str.slice(idx, idx + query.length)}
      </mark>
      {str.slice(idx + query.length)}
    </>
  );
}