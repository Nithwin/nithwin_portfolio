import React, { useEffect, useRef, useState } from "react";
import { FaExternalLinkAlt } from "react-icons/fa";
import { useCodingStats } from "../../hooks/useCodingStats";

function useCountUp(target, isVisible, duration = 900) {
  const [display, setDisplay] = useState(0);
  const prevTargetRef = useRef(0);

  useEffect(() => {
    if (!isVisible) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      setDisplay(target);
      prevTargetRef.current = target;
      return;
    }

    const startVal = prevTargetRef.current;
    const endVal = target;
    if (startVal === endVal) {
      setDisplay(endVal);
      return;
    }

    let rafId;
    const startTime = performance.now();

    function step(now) {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      const current = Math.round(startVal + (endVal - startVal) * eased);
      setDisplay(current);

      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        prevTargetRef.current = endVal;
      }
    }

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, isVisible, duration]);

  return isVisible ? display : 0;
}

function formatDateLabel(dateStr) {
  if (!dateStr) return "";
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function GithubStatsCard() {
  const { stats } = useCodingStats();
  const cardRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);
  const [hoveredCell, setHoveredCell] = useState(null);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const leetcodeCount = useCountUp(stats.leetcodeSolved, isVisible);
  const githubReposCount = useCountUp(stats.githubRepos, isVisible);
  const ieeeCount = useCountUp(1, isVisible, 500);
  const totalContribCount = useCountUp(
    stats.totalContributions ?? 0,
    isVisible && stats.totalContributions !== null,
    1000
  );

  return (
    <div ref={cardRef} className="github-stats-card reveal-item">
      <div>
        <div className="eyebrow" style={{ marginBottom: "6px" }}>
          CODING PROFILES
        </div>
        <h3 className="skills-bento-title">
          GitHub (@Nithwin) &amp; LeetCode (@vmnithwin)
        </h3>
      </div>

      <div className="nn-metrics-grid">
        <a
          href="https://leetcode.com/u/vmnithwin/"
          target="_blank"
          rel="noopener noreferrer"
          className="nn-stat-box nn-stat-link"
          data-cursor="LEETCODE"
        >
          <div className="nn-stat-val-row">
            <span className="nn-stat-val">
              {leetcodeCount}
              {!stats.leetcodeIsExact ? "+" : ""}
            </span>
            <FaExternalLinkAlt className="nn-stat-ext" size={10} />
          </div>
          <div className="nn-stat-lbl">LeetCode Problems Solved</div>
          {stats.leetcodeBreakdown && (
            <div className="nn-stat-sub">
              E:{stats.leetcodeBreakdown.easy ?? "-"} · M:
              {stats.leetcodeBreakdown.medium ?? "-"} · H:
              {stats.leetcodeBreakdown.hard ?? "-"}
            </div>
          )}
        </a>

        <a
          href="https://github.com/Nithwin?tab=repositories"
          target="_blank"
          rel="noopener noreferrer"
          className="nn-stat-box nn-stat-link"
          data-cursor="REPOS"
        >
          <div className="nn-stat-val-row">
            <span className="nn-stat-val">
              {githubReposCount}
              {!stats.githubReposIsExact ? "+" : ""}
            </span>
            <FaExternalLinkAlt className="nn-stat-ext" size={10} />
          </div>
          <div className="nn-stat-lbl">Public GitHub Repositories</div>
          {stats.githubFollowers !== null && (
            <div className="nn-stat-sub">
              {stats.githubFollowers} FOLLOWERS
            </div>
          )}
        </a>

        <a
          href="https://ieeexplore.ieee.org/iel8/11502027/11502031/11502277.pdf"
          target="_blank"
          rel="noopener noreferrer"
          className="nn-stat-box nn-stat-link"
          data-cursor="IEEE PAPER"
        >
          <div className="nn-stat-val-row">
            <span className="nn-stat-val">{ieeeCount}</span>
            <FaExternalLinkAlt className="nn-stat-ext" size={10} />
          </div>
          <div className="nn-stat-lbl">IEEE Xplore Research Paper</div>
          <div className="nn-stat-sub">IEEE CSNT 2026 · CA-YOLOV5</div>
        </a>

        <div className="nn-stat-box">
          <div className="nn-stat-val">Go &amp; C++</div>
          <div className="nn-stat-lbl">Primary Systems Stack</div>
          <div className="nn-stat-sub">LOW-LATENCY &amp; GENAI</div>
        </div>
      </div>

      <div style={{ minWidth: 0, maxWidth: "100%", width: "100%" }}>
        <div className="heatmap-header-row">
          <span>GITHUB CONTRIBUTIONS</span>
          <span style={{ color: "var(--accent)" }}>
            {stats.totalContributions !== null
              ? `${totalContribCount.toLocaleString()} IN LAST 6M`
              : "ACTIVE MAINTAINER"}
          </span>
        </div>

        <div className="heatmap-scroll-wrap">
          <div className="heatmap-grid" id="github-heatmap" role="grid" aria-label="GitHub contribution activity">
            {stats.contributions.map((cell, idx) => {
              const levelClass = cell.level > 0 ? `l${cell.level}` : "";
              const label = `${
                cell.count === 0
                  ? "No contributions"
                  : `${cell.count} contribution${cell.count === 1 ? "" : "s"}`
              } on ${formatDateLabel(cell.date)}`;

              return (
                <div
                  key={cell.date || idx}
                  className={`heat-cell ${levelClass}`}
                  title={label}
                  aria-label={label}
                  tabIndex={0}
                  onMouseEnter={() => setHoveredCell(label)}
                  onFocus={() => setHoveredCell(label)}
                  onMouseLeave={() => setHoveredCell(null)}
                  onBlur={() => setHoveredCell(null)}
                />
              );
            })}
          </div>
        </div>

        <div className="heatmap-footer-row">
          <span className="heatmap-readout">
            {hoveredCell || "Hover a cell to inspect daily activity"}
          </span>
          <div className="heatmap-legend" aria-hidden="true">
            <span>Less</span>
            <span className="heat-cell" />
            <span className="heat-cell l1" />
            <span className="heat-cell l2" />
            <span className="heat-cell l3" />
            <span className="heat-cell l4" />
            <span>More</span>
          </div>
        </div>
      </div>
    </div>
  );
}
