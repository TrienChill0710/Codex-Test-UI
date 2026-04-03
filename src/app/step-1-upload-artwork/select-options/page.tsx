/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./select-options.module.css";
import {
  ANALYSIS_STORAGE_KEY,
  SELECTED_OPTIONS_STORAGE_KEY,
  STEP_1_STORAGE_KEY,
  type ArtworkAnalysis,
  type DetectedValue,
  defaultDetectedValues,
} from "@/lib/artwork-analysis";

const FALLBACK_ARTWORK_SRC = "/figma-artwork-dog.png";

type ArtworkData = {
  fileName: string;
  dataUrl: string;
};

function toTitleSelection(values: string[]) {
  if (values.length === 0) {
    return "select options";
  }

  return values.map((value) => value.toLowerCase()).join(", ");
}

function normalizeCustomLabel(value: string) {
  const compact = value.trim().replace(/\s+/g, " ");
  if (!compact) {
    return "";
  }
  return compact.charAt(0).toUpperCase() + compact.slice(1);
}

function toCustomPluralLabel(label: string) {
  if (label.endsWith("s")) {
    return `${label}es`;
  }
  return `${label}s`;
}

export default function SelectOptionsPage() {
  const router = useRouter();
  const [selectedOptionIds, setSelectedOptionIds] = useState<string[]>([]);
  const [detectedValues, setDetectedValues] = useState<DetectedValue[]>(defaultDetectedValues);
  const [artwork, setArtwork] = useState<ArtworkData | null>(null);
  const [isAddingCustom, setIsAddingCustom] = useState(false);
  const [customValue, setCustomValue] = useState("");
  const selectedValues = detectedValues.filter((value) => selectedOptionIds.includes(value.id));
  const selectedNonTextValues = selectedValues.filter((value) => value.category !== "text");
  const previewValues = selectedValues.filter((value) => value.previewEnabled);
  const hasCustomValue = customValue.trim().length > 0;

  useEffect(() => {
    const storedArtwork = sessionStorage.getItem(STEP_1_STORAGE_KEY) ?? localStorage.getItem(STEP_1_STORAGE_KEY);
    const storedAnalysis = sessionStorage.getItem(ANALYSIS_STORAGE_KEY) ?? localStorage.getItem(ANALYSIS_STORAGE_KEY);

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

      if (storedAnalysis) {
        try {
          const parsedAnalysis = JSON.parse(storedAnalysis) as ArtworkAnalysis;
          if (Array.isArray(parsedAnalysis.values) && parsedAnalysis.values.length > 0) {
            setDetectedValues(parsedAnalysis.values);
          }
        } catch {
          setDetectedValues(defaultDetectedValues);
        }
      }
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, []);

  const toggleOption = (valueId: string) => {
    setSelectedOptionIds((previous) =>
      previous.includes(valueId) ? previous.filter((item) => item !== valueId) : [...previous, valueId],
    );
  };

  const closeAddCustom = () => {
    setCustomValue("");
    setIsAddingCustom(false);
  };

  const saveCustomValue = () => {
    const normalizedLabel = normalizeCustomLabel(customValue);
    if (!normalizedLabel) {
      return;
    }

    const existed = detectedValues.some((value) => value.label.toLowerCase() === normalizedLabel.toLowerCase());
    if (existed) {
      closeAddCustom();
      return;
    }

    const lowerLabel = normalizedLabel.toLowerCase();
    const isTextOption =
      lowerLabel === "text" || lowerLabel.includes("quote") || lowerLabel.includes("slogan") || lowerLabel.includes("word");

    const newValue: DetectedValue = {
      id: `custom-${Date.now()}`,
      label: normalizedLabel,
      pluralLabel: isTextOption ? "Texts" : toCustomPluralLabel(normalizedLabel),
      category: isTextOption ? "text" : "object",
      previewEnabled: !isTextOption,
      confidence: 1,
    };

    setDetectedValues((previous) => [...previous, newValue]);
    closeAddCustom();
  };

  const goToPersonalizationSetup = () => {
    if (selectedNonTextValues.length === 0) {
      return;
    }

    const payload = JSON.stringify({
      selectedOptionIds,
    });
    sessionStorage.setItem(SELECTED_OPTIONS_STORAGE_KEY, payload);
    localStorage.setItem(SELECTED_OPTIONS_STORAGE_KEY, payload);
    router.push("/step-1-upload-artwork/select-options/setup-personalization");
  };

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.headerLeftGroup}>
            <Link href="/step-1-upload-artwork" className={styles.backButton} aria-label="Back to upload artwork">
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
            <div className={styles.headingGroup}>
              <h1>
                Buyers can customize{" "}
                <span className={selectedValues.length > 0 ? styles.selectionActive : ""}>
                  {toTitleSelection(selectedValues.map((value) => value.label))}
                </span>
              </h1>
              <p>
                Choose elements for personalization — AI will detect them in
                <br />
                your artwork
              </p>
            </div>

            <div className={styles.optionsBody}>
              <div className={styles.optionsRow}>
                {detectedValues.map((value) => {
                  const isSelected = selectedOptionIds.includes(value.id);

                  return (
                    <button
                      key={value.id}
                      type="button"
                      className={`${styles.optionChip} ${isSelected ? styles.optionChipSelected : ""}`}
                      onClick={() => toggleOption(value.id)}
                    >
                      <span className={`${styles.optionCheck} ${isSelected ? styles.optionCheckSelected : ""}`} aria-hidden>
                        {isSelected ? (
                          <svg viewBox="0 0 16 16">
                            <path d="M3.5 8.2l3 3.1L12.6 5" />
                          </svg>
                        ) : null}
                      </span>
                      <span>{value.label}</span>
                    </button>
                  );
                })}
              </div>

              {isAddingCustom ? (
                <div className={styles.addCustomRow}>
                  <input
                    type="text"
                    value={customValue}
                    onChange={(event) => setCustomValue(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && hasCustomValue) {
                        event.preventDefault();
                        saveCustomValue();
                        return;
                      }
                      if (event.key === "Escape") {
                        event.preventDefault();
                        closeAddCustom();
                      }
                    }}
                    placeholder="Add custom"
                    className={styles.addCustomInput}
                    autoFocus
                  />
                  <button
                    type="button"
                    className={`${styles.customActionButton} ${styles.customSaveButton} ${hasCustomValue ? styles.customSaveButtonActive : ""}`}
                    onClick={saveCustomValue}
                    disabled={!hasCustomValue}
                    aria-label="Save custom option"
                  >
                    <svg viewBox="0 0 16 16" aria-hidden>
                      <path d="M3.5 8.2l2.5 2.6L12.2 5.2" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className={`${styles.customActionButton} ${styles.customCancelButton}`}
                    onClick={closeAddCustom}
                    aria-label="Cancel custom option"
                  >
                    <svg viewBox="0 0 16 16" aria-hidden>
                      <path d="M4.5 4.5l7 7" />
                      <path d="M11.5 4.5l-7 7" />
                    </svg>
                  </button>
                </div>
              ) : (
                <button type="button" className={styles.addCustomButton} onClick={() => setIsAddingCustom(true)}>
                  <span className={styles.addCustomIcon} aria-hidden>
                    <svg viewBox="0 0 8 8">
                      <path d="M4 0v8" />
                      <path d="M0 4h8" />
                    </svg>
                  </span>
                  <span>Add custom</span>
                </button>
              )}
            </div>

            <div className={styles.actionRow}>
              <Link href="/step-1-upload-artwork" className={styles.backAction}>
                Back
              </Link>
              <button
                type="button"
                className={styles.nextAction}
                onClick={goToPersonalizationSetup}
                disabled={selectedNonTextValues.length === 0}
              >
                Next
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

                <div className={styles.monitorRight}>
                  {previewValues.length > 0 ? (
                    <div className={styles.previewOptionsList}>
                      {previewValues.map((value) => (
                        <article key={value.id} className={styles.previewOption}>
                          <h3>Number of {value.pluralLabel}</h3>
                          <div className={styles.previewHintRow}>
                            <span>1</span>
                            <span>2</span>
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className={`${styles.skeletonBar} ${styles.skeletonBarWide}`} />
                  )}

                  <div className={`${styles.skeletonBar} ${styles.skeletonBarWide}`} />
                  <div className={`${styles.squareRow} ${styles.squareRowShort}`}>
                    <span />
                    <span />
                  </div>
                  <div className={`${styles.skeletonBar} ${styles.skeletonBarWide}`} />
                  <div className={`${styles.skeletonBar} ${styles.skeletonBarWide}`} />
                  <div className={`${styles.skeletonBar} ${styles.skeletonBarWide}`} />
                  <div className={`${styles.skeletonBar} ${styles.skeletonBarWide}`} />
                </div>

                <div className={styles.monitorFade} aria-hidden />
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
