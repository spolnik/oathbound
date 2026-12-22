// The text is the recording key. Missing or edited lines cannot play a stale take.
export function recording(text: string, speaker?: number) {
  if (speaker !== undefined) text = `actor:${speaker}:${text}`;
  let key = 2166136261;
  for (const char of text.normalize("NFC"))
    key = Math.imul(key ^ char.codePointAt(0)!, 16777619);
  return "/story/" + (key >>> 0).toString(16).padStart(8, "0") + ".mp3";
}

// Village names depend on the map seed. Keep them on the page while the
// chronicler refers to the same group collectively.
export function spokenPassage(text: string) {
  return text.replace(
    /The families of .*? bring their lamps into the keep\./,
    "The families you rescued bring their lamps into the keep.",
  );
}
