const tones = {
  ok: 'bg-okb text-ok',
  warn: 'bg-wab text-wa',
  no: 'bg-nob text-no',
  muted: 'bg-sand text-mut',
};

export default function Badge({ tone = 'muted', children }) {
  return <span className={`tag ${tones[tone]}`}>{children}</span>;
}
