/** Écran d'ouverture, visible seulement dans l'app installée (voir globals.css). */
export function Splash() {
  return (
    <div className="splash" aria-hidden>
      <div className="splash-disc">
        <div className="grooves absolute inset-0 rounded-full" />
        <div className="absolute inset-[34%] rounded-full bg-[#e0252f]" />
        <div className="absolute inset-[48%] rounded-full bg-neutral-200" />
        <div className="sheen absolute inset-0 rounded-full" />
      </div>
      <p className="splash-name">Platine</p>
    </div>
  );
}
