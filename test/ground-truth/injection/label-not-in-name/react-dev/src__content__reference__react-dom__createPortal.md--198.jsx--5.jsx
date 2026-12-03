export default function ModalContent({ onClose }) {
  return (
    <div className="modal">
      <div>I'm a modal dialog</div>
      <button aria-label="Untitled control" onClick={onClose}>Close</button>
    </div>
  );
}
