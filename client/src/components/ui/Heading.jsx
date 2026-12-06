export default function Heading({ label, title, second, as: Tag = 'h2', center = false, className = '' }) {
  return (
    <div className={`flex flex-col gap-3.5 ${center ? 'items-center text-center' : ''} ${className}`}>
      {label && <span className="eyebrow">{label}</span>}
      <Tag className="serif text-[32px] min-[901px]:text-[52px] leading-[1.05]">
        {title}
        {second && <span className="h2l">{second}</span>}
      </Tag>
    </div>
  );
}
