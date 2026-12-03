// Imagens de barbearia (Pexels — uso livre). Troque pelas fotos da sua barbearia
// quando quiser; basta substituir as URLs abaixo.
const SLIDES = [
  'https://images.pexels.com/photos/2040189/pexels-photo-2040189.jpeg?auto=compress&cs=tinysrgb&w=1920',
  'https://images.pexels.com/photos/1805600/pexels-photo-1805600.jpeg?auto=compress&cs=tinysrgb&w=1920',
  'https://images.pexels.com/photos/3998429/pexels-photo-3998429.jpeg?auto=compress&cs=tinysrgb&w=1920',
  'https://images.pexels.com/photos/1319460/pexels-photo-1319460.jpeg?auto=compress&cs=tinysrgb&w=1920',
];

const STEP = 36 / SLIDES.length; // segundos por slide (sincronizado com o keyframe)

/** Fundo cinematográfico em tela cheia que fica rodando (crossfade + zoom lento). */
export function HeroSlideshow() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-ink-950">
      {SLIDES.map((src, i) => (
        <div
          key={src}
          className="hero-slide absolute inset-0 bg-cover bg-center opacity-0"
          style={{ backgroundImage: `url("${src}")`, animationDelay: `${i * STEP}s` }}
          aria-hidden
        />
      ))}
      {/* Overlays para legibilidade e clima (escurece à esquerda e embaixo) */}
      <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/55 to-ink-950/10" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/20 to-ink-950/40" />
      <div className="absolute inset-0 bg-radial-ink" />
    </div>
  );
}
