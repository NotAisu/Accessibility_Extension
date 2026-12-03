"use client";

export default function Button({onClick}) {
  console.log(onClick);
  // {$$typeof: Symbol.for("react.server.reference"), $$id: 'createNoteAction'}
  return <button aria-label="Untitled control" onClick={() => onClick()}>Create Empty Note</button>;
}
