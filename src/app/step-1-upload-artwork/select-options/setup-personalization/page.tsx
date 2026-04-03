/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Fragment } from "react";
import styles from "./setup-personalization.module.css";
import {
  ANALYSIS_STORAGE_KEY,
  PERSONALIZATION_LIMITS_STORAGE_KEY,
  SELECTED_OPTIONS_STORAGE_KEY,
  STEP_1_STORAGE_KEY,
  type ArtworkAnalysis,
  type DetectedValue,
} from "@/lib/artwork-analysis";

const MAX_TOTAL_CHARACTERS = 7;
const FALLBACK_ARTWORK_SRC = "/figma-artwork-dog.png";

type ArtworkData = {
  fileName: string;
  dataUrl: string;
};

type SelectionPayload = {
  selectedOptionIds: string[];
};

type CharacterCountMap = Record<string, number>;

function renderHighlightedLabels(labels: string[]) {
  if (labels.length === 0) {
    return <span className={styles.titleHighlight}>characters</span>;
  }

  if (labels.length === 1) {
    return <span className={styles.titleHighlight}>{labels[0]}</span>;
  }

  if (labels.length === 2) {
    return (
      <>
        <span className={styles.titleHighlight}>{labels[0]}</span> and <span className={styles.titleHighlight}>{labels[1]}</span>
      </>
    );
  }

  return labels.map((label, index) => {
    const isLast = index === labels.length - 1;
    const isBeforeLast = index === labels.length - 2;

    return (
      <Fragment key={`${label}-${index}`}>
        <span className={styles.titleHighlight}>{label}</span>
        {!isLast ? (isBeforeLast ? " and " : ", ") : null}
      </Fragment>
    );
  });
}

function initializeCounts(values: DetectedValue[]) {
  const next: CharacterCountMap = {};
  let remaining = MAX_TOTAL_CHARACTERS;

  values.forEach((value) => {
    if (remaining <= 0) {
      next[value.id] = 0;
      return;
    }
    next[value.id] = 1;
    remaining -= 1;
  });

  return next;
}

function normalizeStoredCounts(values: DetectedValue[], stored: CharacterCountMap | null) {
  const initialized = initializeCounts(values);
  if (!stored) {
    return initialized;
  }

  const next: CharacterCountMap = {};
  let total = 0;
  values.forEach((value) => {
    const safeValue = Number.isFinite(stored[value.id]) ? Math.max(0, Math.floor(stored[value.id])) : initialized[value.id] ?? 0;
    next[value.id] = safeValue;
    total += safeValue;
  });

  if (total <= MAX_TOTAL_CHARACTERS) {
    return next;
  }

  let overflow = total - MAX_TOTAL_CHARACTERS;
  for (const value of values) {
    if (overflow <= 0) {
      break;
    }
    const current = next[value.id];
    if (current <= 0) {
      continue;
    }
    const deduct = Math.min(current, overflow);
    next[value.id] = current - deduct;
    overflow -= deduct;
  }
  return next;
}

export default function SetupPersonalizationPage() {
  const [artwork, setArtwork] = useState<ArtworkData | null>(null);
  const [selectedValues, setSelectedValues] = useState<DetectedValue[]>([]);
  const [characterCounts, setCharacterCounts] = useState<CharacterCountMap>({});

  useEffect(() => {
    const storedArtwork = sessionStorage.getItem(STEP_1_STORAGE_KEY) ?? localStorage.getItem(STEP_1_STORAGE_KEY);
    const storedAnalysis = sessionStorage.getItem(ANALYSIS_STORAGE_KEY) ?? localStorage.getItem(ANALYSIS_STORAGE_KEY);
    const storedSelection = sessionStorage.getItem(SELECTED_OPTIONS_STORAGE_KEY) ?? localStorage.getItem(SELECTED_OPTIONS_STORAGE_KEY);
    const storedLimits = sessionStorage.getItem(PERSONALIZATION_LIMITS_STORAGE_KEY) ?? localStorage.getItem(PERSONALIZATION_LIMITS_STORAGE_KEY);

    const timeoutId = window.setTimeout(() => {
      if (storedArtwork) {
        try {
          const parsedArtwork = JSON.parse(storedArtwork) as ArtworkData;
          if (parsedArtwork.dataUrl && parsedArtwork.fileName) {
            setArtwork(parsedArtwork);
          }
        } catch {
          setArtwork(null);
        }
      }

      let detectedValues: DetectedValue[] = [];
      if (storedAnalysis) {
        try {
          const parsedAnalysis = JSON.parse(storedAnalysis) as ArtworkAnalysis;
          if (Array.isArray(parsedAnalysis.values)) {
            detectedValues = parsedAnalysis.values;
          }
        } catch {
          detectedValues = [];
        }
      }

      let selectedIds: string[] = [];
      if (storedSelection) {
        try {
          const parsedSelection = JSON.parse(storedSelection) as SelectionPayload;
          if (Array.isArray(parsedSelection.selectedOptionIds)) {
            selectedIds = parsedSelection.selectedOptionIds;
          }
        } catch {
          selectedIds = [];
        }
      }

      const selected = detectedValues.filter((value) => selectedIds.includes(value.id) && value.category !== "text");
      const fallbackNonText = detectedValues.filter((value) => value.category !== "text");
      const safeSelected = selected.length > 0 ? selected : fallbackNonText.slice(0, 2);
      setSelectedValues(safeSelected);

      let parsedLimits: CharacterCountMap | null = null;
      if (storedLimits) {
        try {
          const payload = JSON.parse(storedLimits) as { counts?: CharacterCountMap };
          if (payload && payload.counts && typeof payload.counts === "object") {
            parsedLimits = payload.counts;
          }
        } catch {
          parsedLimits = null;
        }
      }

      const normalized = normalizeStoredCounts(safeSelected, parsedLimits);
      setCharacterCounts(normalized);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, []);

  const totalSelected = useMemo(
    () => selectedValues.reduce((sum, value) => sum + (characterCounts[value.id] ?? 0), 0),
    [characterCounts, selectedValues],
  );

  const titleLabels = useMemo(() => selectedValues.map((value) => value.pluralLabel.toLowerCase()), [selectedValues]);

  useEffect(() => {
    if (selectedValues.length === 0) {
      return;
    }

    const payload = JSON.stringify({
      counts: characterCounts,
      total: totalSelected,
    });
    sessionStorage.setItem(PERSONALIZATION_LIMITS_STORAGE_KEY, payload);
    localStorage.setItem(PERSONALIZATION_LIMITS_STORAGE_KEY, payload);
  }, [characterCounts, selectedValues, totalSelected]);

  const updateCharacterCount = (valueId: string, rawValue: number) => {
    setCharacterCounts((previous) => {
      const current = previous[valueId] ?? 0;
      const totalWithoutCurrent = selectedValues.reduce((sum, value) => {
        if (value.id === valueId) {
          return sum;
        }
        return sum + (previous[value.id] ?? 0);
      }, 0);

      const maxAllowed = Math.max(0, MAX_TOTAL_CHARACTERS - totalWithoutCurrent);
      const nextValue = Math.max(0, Math.min(Math.floor(rawValue), maxAllowed));
      if (nextValue === current) {
        return previous;
      }

      return {
        ...previous,
        [valueId]: nextValue,
      };
    });
  };

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.headerLeftGroup}>
            <Link href="/step-1-upload-artwork/select-options" className={styles.backButton} aria-label="Back to select options">
              <svg viewBox="0 0 24 24" className={styles.backIcon} aria-hidden>
                <path d="M14 7l-5 5 5 5" />
                <path d="M10 12h9" />
                <path d="M5 4v16" />
              </svg>
            </Link>
            <div className={styles.headerTitleWrap}>
              <p>New campaign</p>
            </div>
          </div>
        </div>

        <ol className={styles.stepper} aria-label="Campaign creation steps">
          <li className={styles.stepActive}>1. Upload artwork</li>
          <li>2. Create options</li>
          <li>3. Review layout</li>
          <li>4. Select product</li>
        </ol>

        <div className={styles.headerRight}>
          <button type="button" className={styles.continueButton} disabled>
            Continue
          </button>
        </div>
      </header>

      <section className={styles.content}>
        <div className={styles.leftPanel}>
          <div className={styles.leftInner}>
            <h1>
              Set the maximum number of {renderHighlightedLabels(titleLabels)} buyers can select
            </h1>

            <div className={styles.charactersBlock}>
              <div className={styles.progressSection}>
                <h2>Selected characters: {totalSelected}</h2>
                <div className={styles.progressTrack} aria-hidden>
                  <span style={{ width: `${(totalSelected / MAX_TOTAL_CHARACTERS) * 100}%` }} />
                </div>
                <p>Our app currently support max {MAX_TOTAL_CHARACTERS} characters for the best results</p>
              </div>

              <div className={styles.sliderList}>
                {selectedValues.map((value) => {
                  const count = characterCounts[value.id] ?? 0;
                  const totalWithoutCurrent = selectedValues.reduce((sum, item) => {
                    if (item.id === value.id) {
                      return sum;
                    }
                    return sum + (characterCounts[item.id] ?? 0);
                  }, 0);
                  const rowMax = Math.max(0, MAX_TOTAL_CHARACTERS - totalWithoutCurrent);
                  const sliderMax = Math.max(1, rowMax);
                  const percent = sliderMax > 0 ? (count / sliderMax) * 100 : 0;

                  return (
                    <article key={value.id} className={styles.sliderCard}>
                      <h3>{value.label}</h3>
                      <div className={styles.sliderControl}>
                        <input
                          type="range"
                          min={0}
                          max={sliderMax}
                          value={Math.min(count, sliderMax)}
                          onChange={(event) => updateCharacterCount(value.id, Number(event.target.value))}
                          style={{
                            background: `linear-gradient(90deg, #1297e8 ${percent}%, #dce1e5 ${percent}%)`,
                          }}
                        />
                        <span>{count}</span>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            <div className={styles.actionRow}>
              <Link href="/step-1-upload-artwork/select-options" className={styles.backAction}>
                Back
              </Link>
              <button type="button" className={styles.primaryAction}>
                Set up personalization options
              </button>
            </div>
          </div>
        </div>

        <div className={styles.rightPanel}>
          <div className={styles.glowOne} aria-hidden />
          <div className={styles.glowTwo} aria-hidden />
          <div className={styles.glowThree} aria-hidden />
          <div className={styles.glowFour} aria-hidden />
          <div className={styles.glowFive} aria-hidden />

          <div className={styles.monitor}>
            <div className={styles.monitorTop} aria-hidden>
              <span />
              <span />
              <span />
            </div>

            <div className={styles.monitorBody}>
              <div className={styles.monitorContent}>
                <div className={styles.monitorImageCard}>
                  <img
                    src={artwork?.dataUrl ?? FALLBACK_ARTWORK_SRC}
                    alt={artwork?.fileName ?? "Artwork preview"}
                    className={styles.monitorImage}
                  />
                </div>

                <div className={styles.previewSide}>
                  {selectedValues.map((value) => {
                    const count = characterCounts[value.id] ?? 0;
                    const list = Array.from({ length: count }, (_, index) => index + 1);
                    return (
                      <article key={value.id} className={styles.previewGroup}>
                        <h3>Number of {value.pluralLabel}</h3>
                        <div className={styles.previewCards}>
                          {list.map((index) => (
                            <span key={`${value.id}-${index}`}>{index}</span>
                          ))}
                        </div>
                      </article>
                    );
                  })}

                  <div className={`${styles.skeletonBar} ${styles.skeletonBarWide}`} />
                  <div className={styles.squareRow}>
                    <span />
                    <span />
                  </div>
                  <div className={`${styles.skeletonBar} ${styles.skeletonBarWide}`} />
                  <div className={styles.squareRow}>
                    <span />
                    <span />
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.monitorFade} aria-hidden />
          </div>
        </div>
      </section>
    </main>
  );
}
