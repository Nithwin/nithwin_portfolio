import React, { useEffect, useRef } from "react";
import { useSlider } from "../hooks/useSlider";

export default function Certifications({
  certsList,
  certSliderIndex,
  setCertSliderIndex,
  isCertsExpanded,
  setIsCertsExpanded,
}) {
  const coverflowRafRef = useRef(null);

  const {
    viewportRef,
    gap,
    cardWidth,
    shiftX,
    handlePrev,
    handleNext,
    handleTouchStart,
    handleTouchEnd,
    formatCounter,
  } = useSlider({
    itemCount: certsList.length,
    sliderIndex: certSliderIndex,
    setSliderIndex: setCertSliderIndex,
    isExpanded: isCertsExpanded,
    setIsExpanded: setIsCertsExpanded,
  });

  // ── Coverflow 3D depth parallax ───────────────────────────────────────────
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (isCertsExpanded) return;

    const viewport = viewportRef.current;
    if (!viewport) return;

    const lerp = (a, b, t) => a + (b - a) * t;
    const lerpState = {}; // per-card smoothed values

    let rafId = null;
    const animate = () => {
      const cards = viewport.querySelectorAll(".cert-card");
      if (!cards.length) { rafId = requestAnimationFrame(animate); return; }

      const vpRect = viewport.getBoundingClientRect();
      const vpCx = vpRect.left + vpRect.width / 2;

      cards.forEach((card, i) => {
        const rect = card.getBoundingClientRect();
        const cardCx = rect.left + rect.width / 2;
        const offset = cardCx - vpCx; // positive = right of center, negative = left

        // Normalize: how far from center in card-widths
        const norm = Math.max(-1.6, Math.min(1.6, offset / (rect.width + 16)));

        // Target values
        const tRotY = norm * 14; // ±14deg
        const tTz   = -Math.abs(norm) * 50; // depth: center cards closer
        const tScale = 1 - Math.abs(norm) * 0.08;
        const tOp   = 1 - Math.abs(norm) * 0.28;

        if (!lerpState[i]) lerpState[i] = { rY: 0, tz: 0, sc: 1, op: 1 };
        const s = lerpState[i];
        s.rY = lerp(s.rY, tRotY, 0.14);
        s.tz = lerp(s.tz, tTz, 0.14);
        s.sc = lerp(s.sc, tScale, 0.14);
        s.op = lerp(s.op, tOp, 0.14);

        card.style.transform = `perspective(1200px) rotateY(${s.rY.toFixed(2)}deg) translateZ(${s.tz.toFixed(1)}px) scale(${s.sc.toFixed(3)})`;
        card.style.opacity = s.op.toFixed(3);
        card.style.zIndex = Math.round((1 - Math.abs(norm)) * 10).toString();
      });

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    coverflowRafRef.current = rafId;

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      // Reset transforms on cleanup
      const cards = viewport ? viewport.querySelectorAll(".cert-card") : [];
      cards.forEach((card) => {
        card.style.transform = "";
        card.style.opacity = "";
        card.style.zIndex = "";
      });
    };
  }, [certSliderIndex, isCertsExpanded, viewportRef, certsList]);

  return (
    <section className="section-block" id="certs">
      <div className="section-header-row reveal-item">
        <div>
          <span className="eyebrow">CREDENTIALS</span>
          <h2 className="section-title">Certifications</h2>
        </div>

        <div className="slider-controls">
          <span
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "12px",
              color: "var(--fg-muted)",
              marginRight: "8px",
            }}
          >
            {formatCounter("CERTIFICATIONS")}
          </span>
          <button
            className="arrow-btn"
            onClick={handlePrev}
            data-cursor="PREV"
            aria-label="Previous Certifications"
          >
            ←
          </button>
          <button
            className="arrow-btn"
            onClick={handleNext}
            data-cursor="NEXT"
            aria-label="Next Certifications"
          >
            →
          </button>
          <button
            className="pill-btn"
            onClick={() => setIsCertsExpanded((prev) => !prev)}
            data-cursor="EXPAND"
            style={{ marginLeft: "8px" }}
          >
            {isCertsExpanded
              ? "Compact Slider ↑"
              : `View More (All ${certsList.length}) ↓`}
          </button>
          <a
            href="https://github.com/Nithwin/certs"
            target="_blank"
            rel="noopener noreferrer"
            className="pill-btn"
            data-cursor="CERTS REPO"
            style={{ marginLeft: "4px" }}
          >
            GitHub Certs ↗
          </a>
        </div>
      </div>

      <div
        ref={viewportRef}
        className="certs-viewport"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className={`certs-track ${isCertsExpanded ? "expanded-grid" : ""}`}
          style={{
            display: isCertsExpanded ? "grid" : "flex",
            flexWrap: isCertsExpanded ? "wrap" : "nowrap",
            gap: `${gap}px`,
            transform: isCertsExpanded ? "none" : `translate3d(-${shiftX}px, 0, 0)`,
            transition: "transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)",
            width: isCertsExpanded ? "100%" : "max-content",
          }}
        >
          {certsList.map((cert) => (
            <article
              key={cert.id}
              className="cert-card reveal-item is-revealed"
              style={{
                width: isCertsExpanded ? "100%" : `${cardWidth}px`,
                maxWidth: isCertsExpanded ? "100%" : `${cardWidth}px`,
                flex: isCertsExpanded ? "1 1 100%" : `0 0 ${cardWidth}px`,
                boxSizing: "border-box",
              }}
            >
              {cert.imageUrl ? (
                <div className="cert-img-wrap">
                  <img
                    src={cert.imageUrl}
                    alt={cert.title}
                    className="cert-img"
                    loading="lazy"
                    width="480"
                    height="270"
                    decoding="async"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                      e.currentTarget.parentElement.classList.add("img-fallback");
                    }}
                  />
                  <div className="cert-badge-overlay">
                    <span>{cert.platform}</span>
                  </div>
                </div>
              ) : (
                <div className="cert-no-img-badge">
                  <span className="cert-platform-chip">{cert.platform}</span>
                  <span className="cert-year-chip">{cert.date}</span>
                </div>
              )}

              <div className="cert-body">
                <div className="cert-meta-row">
                  <span className="cert-issuer">{cert.issuer}</span>
                  <span className="cert-date">{cert.date}</span>
                </div>

                <h3 className="cert-title">{cert.title}</h3>
                <p className="cert-desc">{cert.desc}</p>

                <div className="cert-tags">
                  {cert.skills.map((s, idx) => (
                    <span key={idx} className="tag-pill">
                      {s}
                    </span>
                  ))}
                </div>

                <div className="cert-footer-row">
                  <span className="cert-id-tag" title={cert.credentialId}>
                    ID: {cert.credentialId}
                  </span>
                  <a
                    href={cert.verifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pill-btn cert-verify-btn"
                    data-cursor="VERIFY"
                  >
                    <span>Verify Credential ↗</span>
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
