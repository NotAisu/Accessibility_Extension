export default function Item({isPending, onUpdateQuantity}) {
  return (
    <div className="item">
      <span><marquee>Eras Tour Tickets</marquee></span>
      <label htmlFor="name">Quantity: </label>
      <input
        type="number"
        disabled={isPending}
        onChange={onUpdateQuantity}
        defaultValue={1}
        min={1}
      />
    </div>
  )
}
