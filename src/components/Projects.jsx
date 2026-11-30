import React, { useEffect, useRef } from "react";
import { PROJECTS } from "../data/projectsData";
import { useSlider } from "../hooks/useSlider";

export default function Projects({
  projectsList,
  sliderIndex,
  setSliderIndex,
  isExpanded,
  setIsExpanded,
  onSelectProject,
  theme,
}) {
  const themeRef = useRef(theme);
  themeRef.current = theme;

  const {
    viewportRef,
    isMobile,
    gap,
    cardWidth,
    shiftX,
    handlePrev,
    handleNext,
    handleTouchStart,
    handleTouchEnd,
    formatCounter,
  } = useSlider({
    itemCount: projectsList.length,
    sliderIndex,
    setSliderIndex,
    isExpanded,
    setIsExpanded,
  });

  // Procedural geometric canvases for project cards (with reduced-motion + offscreen pause)
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const canvases = [];
    const elements = document.querySelectorAll(".project-canvas-item");
    const listeners = [];

    elements.forEach((canvasEl) => {
      const pIdx = parseInt(canvasEl.getAttribute("data-proj-idx"), 10);
      const p = projectsList[pIdx] || PROJECTS[pIdx];
      const st = { mx: 0.5, my: 0.5, e: 0.3, te: 0.3, t: pIdx * 1.3 };

      const card = canvasEl.closest(".work-card");
      if (card) {
        const onMove = (ev) => {
          const r = canvasEl.getBoundingClientRect();
          st.mx = (ev.clientX - r.left) / r.width;
          st.my = (ev.clientY - r.top) / r.height;
          st.te = 1.0;
        };
        const onLeave = () => {
          st.te = 0.3;
        };
        card.addEventListener("mousemove", onMove);
        card.addEventListener("mouseleave", onLeave);
        listeners.push({ card, onMove, onLeave });
      }
      canvases.push({ c: canvasEl, p, st });
    });

    let rafId = null;
    let isSectionVisible = true;

    function drawFrame(animate) {
      const isL = themeRef.current === "light";
      const bg = isL ? "#F2ECE0" : "#0B0B0F";
      const fg = isL ? "#131316" : "#F4F3EF";
      const acc = isL ? "#0038FF" : "#FF3B1D";

      for (const { c, p, st } of canvases) {
        if (!c) continue;
        if (animate) {
          st.t += 0.04;
          st.e += (st.te - st.e) * 0.12;
        }
        const ctx = c.getContext("2d");
        if (!ctx) continue;
        const W = c.width,
          H = c.height;
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        ctx.save();
        ctx.translate(
          W * 0.5 + (st.mx - 0.5) * 24,
          H * 0.5 + (st.my - 0.5) * 16
        );
        ctx.strokeStyle = acc;
        ctx.lineWidth = 2.2;
        const wv = Math.sin(st.t * 2) * 8 * st.e;

        const shape = p ? p.shape : 0;
        if (shape === 0) {
          for (let r = 24; r <= 88; r += 20) {
            ctx.beginPath();
            ctx.arc(0, 0, r + wv * 0.4, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (shape === 1) {
          for (let i = -2; i <= 2; i++) {
            ctx.strokeRect(
              i * 40 - 13,
              -46 + Math.sin(st.t + i) * 9 * st.e,
              26,
              92
            );
          }
        } else if (shape === 2) {
          for (let l = -1; l <= 1; l++) {
            ctx.beginPath();
            for (let x = -140; x <= 140; x += 10) {
              const y =
                l * 26 +
                Math.sin(x * 0.04 + st.t * 2.5 + l) * (8 + st.e * 12);
              if (x === -140) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
        } else {
          ctx.strokeRect(-86 - wv, -52 - wv, 172 + wv * 2, 104 + wv * 2);
          ctx.strokeStyle = fg;
          ctx.beginPath();
          ctx.arc(0, 0, 24, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    function renderLoop() {
      if (isSectionVisible && !document.hidden) {
        drawFrame(true);
      }
      rafId = requestAnimationFrame(renderLoop);
    }

    const observer = viewportRef.current
      ? new IntersectionObserver(
          (entries) => {
            isSectionVisible = entries.some((e) => e.isIntersecting);
          },
          { threshold: 0.05 }
        )
      : null;

    if (observer && viewportRef.current) {
      observer.observe(viewportRef.current);
    }

    if (prefersReducedMotion) {
      drawFrame(false);
    } else {
      rafId = requestAnimationFrame(renderLoop);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (observer) observer.disconnect();
      listeners.forEach(({ card, onMove, onLeave }) => {
        card.removeEventListener("mousemove", onMove);
        card.removeEventListener("mouseleave", onLeave);
      });
    };
  }, [sliderIndex, isExpanded, projectsList, isMobile, theme, viewportRef]);

  // ── Scroll-velocity skew on the projects track ────────────────────────────
  // As user scrolls through the section, the whole track slightly skews in the
  // direction of movement (velocity-driven), creating a cinematic inertia feel
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const section = document.getElementById("work");
    // Skew applied to the viewport wrapper (track already has translateX inline)
    const viewport = section ? section.querySelector(".projects-viewport") : null;
    if (!viewport) return;

    let prevY = window.scrollY;
    let currentSkew = 0;
    let skewRafId = null;

    const lerp = (a, b, t) => a + (b - a) * t;

    const updateSkew = () => {
      const newY = window.scrollY;
      const vel = newY - prevY;
      prevY = newY;

      // Velocity-driven skewY — projects "lean" into scroll direction
      const targetSkew = Math.min(4, Math.max(-4, vel * -0.14));
      currentSkew = lerp(currentSkew, targetSkew, 0.12);

      const rect = section ? section.getBoundingClientRect() : null;
      if (rect && rect.top < window.innerHeight && rect.bottom > 0 && !isExpanded) {
        viewport.style.transform = `skewY(${currentSkew.toFixed(3)}deg)`;
      } else {
        viewport.style.transform = "";
      }

      skewRafId = requestAnimationFrame(updateSkew);
    };

    skewRafId = requestAnimationFrame(updateSkew);
    return () => {
      if (skewRafId) cancelAnimationFrame(skewRafId);
      if (viewport) viewport.style.transform = "";
    };
  }, [isExpanded]);

  return (
    <section className="section-block" id="work">
      <div className="section-header-row reveal-item">
        <div>
          <span className="eyebrow">FEATURED WORK</span>
          <h2 className="section-title">Projects</h2>
        </div>

        <div className="slider-controls">
          <span
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "12px",
              color: "var(--fg-muted)",
              marginRight: "8px",
            }}
            id="slider-counter"
          >
            {formatCounter("PROJECTS")}
          </span>
          <button
            className="arrow-btn"
            onClick={handlePrev}
            data-cursor="PREV"
            aria-label="Previous Projects"
          >
            ←
          </button>
          <button
            className="arrow-btn"
            onClick={handleNext}
            data-cursor="NEXT"
            aria-label="Next Projects"
          >
            →
          </button>
          <button
            className="pill-btn"
            onClick={() => setIsExpanded((prev) => !prev)}
            data-cursor="EXPAND"
            style={{ marginLeft: "8px" }}
          >
            {isExpanded
              ? "Compact Slider ↑"
              : `View More (All ${projectsList.length}) ↓`}
          </button>
        </div>
      </div>

      <div
        ref={viewportRef}
        className="projects-viewport"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className={`projects-track ${isExpanded ? "expanded-grid" : ""}`}
          style={{
            display: isExpanded ? "grid" : "flex",
            flexWrap: isExpanded ? "wrap" : "nowrap",
            gap: `${gap}px`,
            transform: isExpanded ? "none" : `translate3d(-${shiftX}px, 0, 0)`,
            transition: "transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)",
            width: isExpanded ? "100%" : "max-content",
          }}
        >
          {projectsList.map((p, idx) => (
            <article
              key={idx}
              className="work-card reveal-item is-revealed"
              data-cursor="CASE STUDY"
              onClick={() => onSelectProject(p)}
              style={{
                width: isExpanded ? "100%" : `${cardWidth}px`,
                maxWidth: isExpanded ? "100%" : `${cardWidth}px`,
                flex: isExpanded ? "1 1 100%" : `0 0 ${cardWidth}px`,
                boxSizing: "border-box",
              }}
            >
              <div className="work-visual">
                {p.imageUrl ? (
                  <div className="work-img-container">
                    <img
                      src={p.imageUrl}
                      alt={p.title}
                      className="work-img"
                      loading="lazy"
                      width="600"
                      height="340"
                      decoding="async"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                        const fallback =
                          e.currentTarget.parentElement.querySelector(
                            ".project-canvas-item"
                          );
                        if (fallback) fallback.style.display = "block";
                      }}
                    />
                    <canvas
                      className="work-canvas project-canvas-item"
                      data-proj-idx={idx}
                      width="520"
                      height="300"
                      style={{ display: "none" }}
                    ></canvas>
                  </div>
                ) : (
                  <canvas
                    className="work-canvas project-canvas-item"
                    data-proj-idx={idx}
                    width="520"
                    height="300"
                  ></canvas>
                )}
              </div>
              <div className="work-meta-row">
                <h3 className="work-title">
                  0{idx + 1}. {p.title}
                </h3>
                <span className="work-cat">{p.cat}</span>
              </div>
              <p className="work-desc">{p.desc}</p>
              <div className="tag-row">
                {p.tags.map((t, tIdx) => (
                  <span key={tIdx} className="tag-pill">
                    {t}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
