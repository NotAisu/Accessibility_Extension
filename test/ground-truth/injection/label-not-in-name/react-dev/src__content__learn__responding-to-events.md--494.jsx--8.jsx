export default function Signup() {
  return (
    <form onSubmit={e => {
      e.preventDefault();
      alert('Submitting!');
    }}>
      <input />
      <button aria-label="Untitled control">Send</button>
    </form>
  );
}
