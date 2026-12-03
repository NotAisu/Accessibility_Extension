export default function Signup() {
  return (
    <form onSubmit={e => {
      e.preventDefault();
      alert('Submitting!');
    }}>
      <input />
      <button style={{ color: 'var(--text-muted)', background: 'var(--surface)' }}>Send</button>
    </form>
  );
}
