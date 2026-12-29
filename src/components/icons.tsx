const icons = {
  back: "M20 12H5M11 6l-6 6 6 6",
  person: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c0-4 4-6 8-6s8 2 8 6z",
  video: "M3 6h12v12H3zM15 11l6-4v10l-6-4",
  phone: "M6 3h3l2 5-2.5 2a12 12 0 0 0 5.5 5.5l2-2.5 5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z",
  hangup: "M3 15.5c-1-5 4-8 9-8s10 3 9 8l-5-1v-3a13 13 0 0 0-8 0v3z",
  menu: "M12 5v.1M12 12v.1M12 19v.1",
  smile: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 14q4 5 8 0M9 9v.1M15 9v.1",
  clip: "M8 7v9a4 4 0 0 0 8 0V6a2.5 2.5 0 0 0-5 0v9a1 1 0 0 0 2 0V8",
  rupee: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8.5 8h7M8.5 11h7M9 8c5 0 5 5.5 0 5.5L13.5 17",
  camera: "M3 8h4l2-3h6l2 3h4v11H3zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
  mic: "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3",
  send: "M4 4l17 8-17 8 3-8zM7 12h7",
  check: "M5 12.5l4.5 4.5L19 7.5",
  retry: "M19 12a7 7 0 1 1-2-5M17.5 3v4.5H13",
  heart: "M12 20C4 14 3 9.5 5 7c2-2.5 6-1.5 7 1.5C13 5.5 17 4.5 19 7c2 2.5 1 7-7 13z",
  warn: "M12 4l9 16H3zM12 10v4M12 17v.1",
  eye: "M2.5 12C6 6 18 6 21.5 12 18 18 6 18 2.5 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  family: "M8 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20c0-4 3-6 6-6s6 2 6 6zM17 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM16 15c3-.5 6 1.5 6 5h-5",
  share: "M6 12l11-6M6 12l11 6M6 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  captions: "M3 6h18v12H3zM10 10.5a2 2 0 1 0 0 3M17 10.5a2 2 0 1 0 0 3",
  keypad: "M3 7h18v11H3zM7 11v.1M10.5 11v.1M14 11v.1M17.5 11v.1M8 15h8",
  hand: "M7 12V6.5a1.5 1.5 0 0 1 3 0V11V4.5a1.5 1.5 0 0 1 3 0V11V6a1.5 1.5 0 0 1 3 0v6V9a1.5 1.5 0 0 1 3 0v5a7 7 0 0 1-7 7c-3 0-4.5-1.5-6-4l-2.5-4a1.5 1.5 0 0 1 2.5-1.5z",
  speaker: "M4 9h4l5-4v14l-5-4H4zM16 9q3 3 0 6M18.5 6q6 6 0 12",
};

/** Our own drawings of icons people know from messaging apps. */
export function Icon({ name }: { name: keyof typeof icons }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" className={`i-${name}`}><path d={icons[name]} /></svg>;
}
