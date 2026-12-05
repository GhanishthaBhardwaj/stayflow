export default function BookingSummary({ image, title, subtitle, rows, total, note }) {
  return (
    <div className="card p-6">
      <div className="ph relative h-[200px] rounded-photo"><img src={image} alt={title} /></div>
      <h3 className="serif text-[22px] mt-4">{title}</h3>
      <p className="text-[13px] text-mut">{subtitle}</p>
      <div className="grid gap-2.5 mt-[18px] pt-[18px] border-t border-line text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4"><span className="text-mut">{label}</span><span className="text-right">{value}</span></div>
        ))}
        <div className="flex justify-between border-t border-line pt-3 text-base"><b>Total</b><b>{total}</b></div>
      </div>
      {note && <p className="text-[13px] text-mut mt-3.5">{note}</p>}
    </div>
  );
}
