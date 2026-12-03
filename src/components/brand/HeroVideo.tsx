/**
 * Fundo cinematográfico em vídeo (loop, mudo, autoplay) para o hero.
 * Troque /barbeiro_cortando.mp4 pelo seu vídeo em public/ quando quiser.
 */
export function HeroVideo({ src = '/barbeiro_cortando.mp4' }: { src?: string }) {
  return (
    <div className="absolute inset-0 overflow-hidden bg-ink-950">
      <video
        className="absolute inset-0 h-full w-full object-cover"
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        aria-hidden
      >
        <source src={src} type="video/mp4" />
      </video>
      {/* Overlays para legibilidade e clima (escurece à esquerda e embaixo) */}
      <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/55 to-ink-950/10" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/20 to-ink-950/40" />
      <div className="absolute inset-0 bg-radial-ink" />
    </div>
  );
}
