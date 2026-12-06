export default function BookingSummary({ image, title, subtitle, dates, guests, children }) {
  return (
    <div className="card p-3.5">
      <div className="ph relative h-[180px] rounded-photo"><img src={image} alt={title} /></div>
      <div className="px-2.5 pt-4">
        <h3 className="text-[19px] font-bold tracking-[-0.02em]">{title}</h3>
        <p className="text-sm text-mut mt-1">{subtitle}</p>
      </div>
      <div className="mx-2.5 mt-4 py-3.5 border-y border-line flex justify-between gap-3 text-sm">
        <span><b>{dates}</b></span>
        <span className="text-right"><b>{guests} {guests === 1 ? 'guest' : 'guests'}</b></span>
      </div>
      <div className="px-2.5 pt-4 pb-2.5 grid gap-4">{children}</div>
    </div>
  );
}
