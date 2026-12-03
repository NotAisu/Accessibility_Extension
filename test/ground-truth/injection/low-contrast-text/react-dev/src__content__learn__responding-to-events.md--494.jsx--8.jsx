export default function Signup() {
  return (
    <form onSubmit={e => {
      e.preventDefault();
      alert('Submitting!');
    }}>
      <input />
      <button style={{ color: '#999', background: '#fff' }}>Send</button>
    </form>
  );
}
