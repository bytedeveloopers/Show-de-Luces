export default function StatsBar({ connected }: { connected: number }) {
  return (
    <div className="fixed bottom-0 left-0 w-full bg-gray-900 text-white p-2 text-center">
      Conectados: {connected}
    </div>
  );
}
