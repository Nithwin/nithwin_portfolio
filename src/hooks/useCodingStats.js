import { useState, useEffect, useCallback } from "react";

const GITHUB_USERNAME = "Nithwin";
const LEETCODE_USERNAME = "vmnithwin";
const CACHE_KEY = "nithwin_coding_stats_v1";
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const WEEKS = 26;
const DAYS_IN_WEEK = 7;
const TOTAL_CELLS = WEEKS * DAYS_IN_WEEK;

const isBot =
  typeof navigator !== "undefined" &&
  /HeadlessChrome|Lighthouse|PageSpeed|Googlebot|insights/i.test(
    navigator.userAgent
  );

function buildFallbackCells() {
  const today = new Date();
  const cells = [];
  for (let i = TOTAL_CELLS - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const seed = ((TOTAL_CELLS - 1 - i) * 17 + 11) % 10;
    const level = seed > 8 ? 4 : seed > 6 ? 3 : seed > 4 ? 2 : seed > 2 ? 1 : 0;
    const count = level === 0 ? 0 : level * 2 + (seed % 3);
    cells.push({
      date: d.toISOString().slice(0, 10),
      count,
      level,
    });
  }
  return cells;
}

const DEFAULT_STATS = {
  leetcodeSolved: 800,
  leetcodeIsExact: false,
  leetcodeBreakdown: null, // { easy, medium, hard }
  githubRepos: 130,
  githubReposIsExact: false,
  githubFollowers: null,
  totalContributions: null,
  contributions: buildFallbackCells(),
  updatedAt: null,
};

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(data) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

async function fetchWithTimeout(url, timeoutMs = 4500) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(id);
  }
}

async function fetchGithubProfile() {
  const data = await fetchWithTimeout(
    `https://api.github.com/users/${GITHUB_USERNAME}`
  );
  return {
    repos: typeof data.public_repos === "number" ? data.public_repos : null,
    followers: typeof data.followers === "number" ? data.followers : null,
  };
}

async function fetchGithubContributions() {
  // Primary: github-contributions-api.jogruber.de
  try {
    const data = await fetchWithTimeout(
      `https://github-contributions-api.jogruber.de/v4/${GITHUB_USERNAME}?y=last`
    );
    if (Array.isArray(data?.contributions) && data.contributions.length > 0) {
      const recent = data.contributions.slice(-TOTAL_CELLS).map((item) => ({
        date: item.date,
        count: item.count ?? 0,
        level: Math.min(4, Math.max(0, item.level ?? 0)),
      }));
      const total = recent.reduce((sum, c) => sum + c.count, 0);
      return { cells: recent, total };
    }
  } catch {
    // Try secondary endpoint
  }

  // Secondary: github-contributions-api.deno.dev
  const denoData = await fetchWithTimeout(
    `https://github-contributions-api.deno.dev/${GITHUB_USERNAME}.json`
  );
  if (Array.isArray(denoData?.contributions)) {
    const flat = denoData.contributions.flat();
    if (flat.length > 0) {
      const recent = flat.slice(-TOTAL_CELLS).map((item) => {
        const count = item.contributionCount ?? 0;
        const level =
          count === 0 ? 0 : count >= 10 ? 4 : count >= 6 ? 3 : count >= 3 ? 2 : 1;
        return {
          date: item.date,
          count,
          level,
        };
      });
      const total = recent.reduce((sum, c) => sum + c.count, 0);
      return { cells: recent, total };
    }
  }

  throw new Error("No contribution data");
}

async function fetchLeetcodeStats() {
  // Primary: alfa-leetcode-api
  try {
    const data = await fetchWithTimeout(
      `https://alfa-leetcode-api.onrender.com/${LEETCODE_USERNAME}/solved`,
      5000
    );
    if (typeof data?.solvedProblem === "number" && data.solvedProblem > 0) {
      return {
        solved: data.solvedProblem,
        breakdown: {
          easy: data.easySolved ?? null,
          medium: data.mediumSolved ?? null,
          hard: data.hardSolved ?? null,
        },
      };
    }
  } catch {
    // Try secondary endpoint
  }

  // Secondary: leetcode-stats-api
  const data = await fetchWithTimeout(
    `https://leetcode-stats-api.herokuapp.com/${LEETCODE_USERNAME}`,
    5000
  );
  if (typeof data?.totalSolved === "number" && data.totalSolved > 0) {
    return {
      solved: data.totalSolved,
      breakdown: {
        easy: data.easySolved ?? null,
        medium: data.mediumSolved ?? null,
        hard: data.hardSolved ?? null,
      },
    };
  }

  throw new Error("No LeetCode data");
}

export function useCodingStats() {
  const [stats, setStats] = useState(() => {
    const cached = readCache();
    return cached ? { ...DEFAULT_STATS, ...cached } : DEFAULT_STATS;
  });
  const [status, setStatus] = useState(() => {
    if (isBot) return "fallback";
    const cached = readCache();
    return cached ? "cached" : "syncing";
  });

  const syncAll = useCallback(async (force = false) => {
    if (isBot) return;

    const cached = readCache();
    if (
      !force &&
      cached?.updatedAt &&
      Date.now() - cached.updatedAt < CACHE_TTL_MS
    ) {
      setStats({ ...DEFAULT_STATS, ...cached });
      setStatus("live");
      return;
    }

    setStatus("syncing");

    const [ghRes, contribRes, lcRes] = await Promise.allSettled([
      fetchGithubProfile(),
      fetchGithubContributions(),
      fetchLeetcodeStats(),
    ]);

    let anyLiveSuccess = false;

    setStats((prev) => {
      const next = { ...prev };

      if (ghRes.status === "fulfilled" && ghRes.value.repos !== null) {
        next.githubRepos = ghRes.value.repos;
        next.githubReposIsExact = true;
        if (ghRes.value.followers !== null) {
          next.githubFollowers = ghRes.value.followers;
        }
        anyLiveSuccess = true;
      }

      if (
        contribRes.status === "fulfilled" &&
        contribRes.value.cells?.length > 0
      ) {
        next.contributions = contribRes.value.cells;
        next.totalContributions = contribRes.value.total;
        anyLiveSuccess = true;
      }

      if (lcRes.status === "fulfilled" && lcRes.value.solved !== null) {
        next.leetcodeSolved = lcRes.value.solved;
        next.leetcodeIsExact = true;
        next.leetcodeBreakdown = lcRes.value.breakdown;
        anyLiveSuccess = true;
      }

      if (anyLiveSuccess) {
        next.updatedAt = Date.now();
        writeCache(next);
      }

      return next;
    });

    setStatus(anyLiveSuccess ? "live" : cached ? "cached" : "fallback");
  }, []);

  useEffect(() => {
    syncAll(false);
  }, [syncAll]);

  return {
    stats,
    status,
    refresh: () => syncAll(true),
  };
}
