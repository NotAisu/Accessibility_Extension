import { useStore } from '@nanostores/preact';
import { isCartOpen } from '../cartStore';

export default function CartFlyoutToggle() {
	const $isCartOpen = useStore(isCartOpen);
	return <button aria-label="Untitled control" onClick={() => isCartOpen.set(!$isCartOpen)}>Cart</button>;
}
