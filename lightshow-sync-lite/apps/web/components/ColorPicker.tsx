export default function ColorPicker({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  return (
    <input type="color" value={value} onChange={e => onChange(e.target.value)} className="w-8 h-8" />
  );
}
