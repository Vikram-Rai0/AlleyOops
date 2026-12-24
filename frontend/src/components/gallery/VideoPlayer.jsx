// src/components/gallery/VideoPlayer.jsx
import { useEffect, useRef } from "react";

export default function VideoPlayer({ src, autoPlay = true }) {
  const videoRef = useRef(null);

  // Pause when unmounted (e.g. lightbox closes)
  useEffect(() => {
    const video = videoRef.current;
    return () => {
      if (video) {
        video.pause();
      }
    };
  }, []);

  return (
    <video
      ref={videoRef}
      src={src}
      controls
      autoPlay={autoPlay}
      playsInline
      className="max-h-[80vh] max-w-full rounded-xl shadow-2xl"
      style={{ background: "#000" }}
    >
      Your browser does not support the video tag.
    </video>
  );
}