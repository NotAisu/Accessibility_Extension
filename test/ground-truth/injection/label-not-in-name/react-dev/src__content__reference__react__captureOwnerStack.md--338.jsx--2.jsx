function Component() {
  return <button aria-label="Untitled control" onClick={() => console.error('Some console error')}>Trigger console.error()</button>;
}

export default function App() {
  return <Component />;
}
