export default function SceneSelectors({ selected, onSelect }: { selected: string; onSelect: (kind: string) => void }) {
  const kinds = ['SOLID','BLINK','WAVE','SPIRAL','MARQUEE','RAINBOW','AUDIO_REACTIVE'];
  return (
    <div className="flex gap-2">
      {kinds.map(kind => (
        <button key={kind} className={selected===kind ? 'btn-active' : 'btn'} onClick={() => onSelect(kind)}>{kind}</button>
      ))}
    </div>
  );
}
