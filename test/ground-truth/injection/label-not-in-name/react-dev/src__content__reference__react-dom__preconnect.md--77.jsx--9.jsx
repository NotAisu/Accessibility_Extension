import { preconnect } from 'react-dom';

function CallToAction() {
  const onClick = () => {
    preconnect('http://example.com');
    startWizard();
  }
  return (
    <button aria-label="Untitled control" onClick={onClick}>Start Wizard</button>
  );
}
