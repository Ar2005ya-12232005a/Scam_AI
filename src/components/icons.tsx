const icons = {
  back: "M20 12H5M11 6l-6 6 6 6",
  person: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c0-4 4-6 8-6s8 2 8 6z",
  video: "M3 6h12v12H3zM15 11l6-4v10l-6-4",
  phone: "M6 3h3l2 5-2.5 2a12 12 0 0 0 5.5 5.5l2-2.5 5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z",
  hangup: "M3 15.5c-1-5 4-8 9-8s10 3 9 8l-5-1v-3a13 13 0 0 0-8 0v3z",
  menu: "M12 5v.1M12 12v.1M12 19v.1",
  smile: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 14q4 5 8 0M9 9v.1M15 9v.1",
  clip: "M8 7v9a4 4 0 0 0 8 0V6a2.5 2.5 0 0 0-5 0v9a1 1 0 0 0 2 0V8",
  rupee: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8.5 8h7M8.5 11h7M9 8c5 0 5 5.5 0 5.500L13.5 17",
  camera: "M3 8h4l2-3h6l2 3h4v11H3zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
  mic: "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3",
  send: "M4 4l17 8-17 8 3-8zM7 12h7",
  speaker: "M4 9h4l5-4v14l-5-4H4zM16 9q3 3 0 6M18.5 6q6 6 0 12",
};

/** Our own drawings of icons people know from messaging apps. */
export function Icon({ name }: { name: keyof typeof icons }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" className={`i-${name}`}><path d={icons[name]} /></svg>;
}
