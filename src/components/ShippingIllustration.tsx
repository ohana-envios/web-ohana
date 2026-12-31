export function ShippingIllustration() {
  return <svg className="shipping-illustration" viewBox="0 0 560 390" fill="none" role="img" aria-labelledby="shipping-illustration-title">
    <title id="shipping-illustration-title">Paquetes que avanzan desde el origen hasta su destino</title>
    <path className="illustration-route-shadow" d="M68 285c92-110 170 69 272-34 55-56 87-124 160-121" />
    <path className="illustration-route" d="M68 285c92-110 170 69 272-34 55-56 87-124 160-121" />
    <circle className="illustration-stop" cx="68" cy="285" r="9" />
    <circle className="illustration-stop" cx="340" cy="251" r="9" />
    <g className="illustration-pin" transform="translate(476 84)">
      <path d="M24 2C12 2 3 11 3 23c0 17 21 40 21 40s21-23 21-40C45 11 36 2 24 2Z" />
      <circle cx="24" cy="23" r="7" />
    </g>
    <g className="illustration-box illustration-box-large" transform="translate(212 70)">
      <path d="m8 36 70-26 70 26-70 27L8 36Z" />
      <path d="M8 36v80l70 31V63L8 36Z" />
      <path d="m78 63 70-27v80l-70 31V63Z" />
      <path d="m52 19 69 27M78 63v84" />
    </g>
    <g className="illustration-box illustration-box-small" transform="translate(63 114)">
      <path d="m4 22 42-16 42 16-42 17L4 22Z" />
      <path d="M4 22v48l42 19V39L4 22Z" />
      <path d="m46 39 42-17v48L46 89V39Z" />
      <path d="m31 12 42 17" />
    </g>
    <path className="illustration-spark" d="m168 83 4 12 12 4-12 4-4 12-4-12-12-4 12-4 4-12Zm256 198 3 8 8 3-8 3-3 8-3-8-8-3 8-3 3-8Z" />
  </svg>;
}
