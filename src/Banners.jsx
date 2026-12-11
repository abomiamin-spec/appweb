import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useApp } from "./lib.jsx";

const base = import.meta.env.BASE_URL;

/** Auto-playing promo slider. Data comes from public/data/banners.json; each banner opens an app page. */
export default function Banners() {
  const { t, L, lang, data } = useApp();
  const [i, setI] = useState(0);
  const [bad, setBad] = useState({});
  const [paused, setPaused] = useState(false);
  const [hold, setHold] = useState(false);
  const touch = useRef(null);
  const reduce = useRef(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const list = (data.banners || []).filter((b) => b && b.image && b.active !== false && !bad[b.id || b.image]);
  const n = list.length;
  const cur = n ? i % n : 0;
  const go = (k) => setI(((k % n) + n) % n);
  const auto = n > 1 && !paused && !hold && !reduce.current;

  useEffect(() => {
    if (!auto) return undefined;
    const id = setTimeout(() => setI(cur + 1), 5500);
    return () => clearTimeout(id);
  }, [auto, cur]);

  if (!n) return null;
  const Prev = lang === "ar" ? ChevronRight : ChevronLeft;
  const Next = lang === "ar" ? ChevronLeft : ChevronRight;

  const onTouchEnd = (e) => {
    if (touch.current == null) return;
    const dx = e.changedTouches[0].clientX - touch.current;
    touch.current = null;
    const s = lang === "ar" ? -1 : 1;
    if (dx * s < -40) go(cur + 1);
    else if (dx * s > 40) go(cur - 1);
  };

  const slide = (b, k) => {
    const active = k === cur;
    const key = b.id || b.image;
    const app = (data.apps || []).find((a) => a.slug === b.app && a.published);
    const alt = L(b.alt) || (app ? L(app.name) : "");
    const img = (
      <picture>
        {b.mobile && <source media="(max-width: 760px)" srcSet={`${base}${b.mobile}`} />}
        <img src={`${base}${b.image}`} alt={alt} onError={() => setBad((p) => ({ ...p, [key]: true }))} />
      </picture>
    );
    let body = img;
    if (app) body = <Link to={`/app/${app.slug}`} tabIndex={active ? 0 : -1}>{img}</Link>;
    else if (typeof b.url === "string" && /^https:\/\//.test(b.url)) body = <a href={b.url} target="_blank" rel="noopener noreferrer" tabIndex={active ? 0 : -1}>{img}</a>;
    return (
      <div key={key} className={`bn-slide ${active ? "on" : ""}`} role="group" aria-roledescription="slide" aria-label={`${k + 1} / ${n}`} aria-hidden={!active}>
        {body}
      </div>
    );
  };

  return (
    <section className="banners" role="region" aria-roledescription="carousel" aria-label={t("adsLabel")}
      onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
      <div className="bn-stage" aria-live={auto ? "off" : "polite"}
        onTouchStart={(e) => { touch.current = e.touches[0].clientX; }} onTouchEnd={onTouchEnd}>
        {list.map(slide)}
      </div>
      {n > 1 && (
        <div className="bn-ctl">
          <button className="ib" onClick={() => go(cur - 1)} aria-label={t("prev")}><Prev size={16} /></button>
          <div className="bn-dots">
            {list.map((b, k) => <button key={b.id || b.image} className="bn-dot" aria-label={`${t("adN")} ${k + 1}`} aria-current={k === cur} onClick={() => go(k)} />)}
          </div>
          <button className="ib" onClick={() => go(cur + 1)} aria-label={t("next")}><Next size={16} /></button>
          {!reduce.current && (
            <button className="ib" onClick={() => setPaused(!paused)} aria-label={paused ? t("play") : t("pause")} aria-pressed={paused}>
              {paused ? <Play size={16} /> : <Pause size={16} />}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
