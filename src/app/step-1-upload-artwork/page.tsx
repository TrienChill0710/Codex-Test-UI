/* eslint-disable @next/next/no-img-element */
"use client";

import { ChangeEvent, DragEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./step-1-upload-artwork.module.css";
import {
  ANALYSIS_STORAGE_KEY,
  STEP_1_STORAGE_KEY,
  analyzeArtworkForCustomization,
} from "@/lib/artwork-analysis";

const MAX_FILE_SIZE_MB = 20;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/jpg"];

type UploadState = {
  fileName: string;
  previewUrl: string;
  dataUrl: string;
};

function isValidImage(file: File) {
  return ACCEPTED_TYPES.includes(file.type) && file.size <= MAX_FILE_SIZE_BYTES;
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Unable to read file content."));
        return;
      }
      resolve(reader.result);
    };

    reader.onerror = () => reject(new Error("Unable to read file content."));
    reader.readAsDataURL(file);
  });
}

export default function Step1UploadArtworkPage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploadState, setUploadState] = useState<UploadState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const setUploadedFile = async (file: File) => {
    if (!isValidImage(file)) {
      setError("Please upload PNG/JPG/JPEG and keep file size under 20MB.");
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      setError(null);
      setUploadState((previous) => {
        if (previous) {
          URL.revokeObjectURL(previous.previewUrl);
        }

        return {
          fileName: file.name,
          previewUrl: URL.createObjectURL(file),
          dataUrl,
        };
      });

      sessionStorage.setItem(
        STEP_1_STORAGE_KEY,
        JSON.stringify({
          fileName: file.name,
          dataUrl,
        }),
      );
      localStorage.setItem(
        STEP_1_STORAGE_KEY,
        JSON.stringify({
          fileName: file.name,
          dataUrl,
        }),
      );
    } catch {
      setError("Unable to read this file. Please try another image.");
    }
  };

  useEffect(() => {
    return () => {
      if (uploadState) {
        URL.revokeObjectURL(uploadState.previewUrl);
      }
    };
  }, [uploadState]);

  const onInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) {
      return;
    }

    void setUploadedFile(selectedFile);
    event.target.value = "";
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const droppedFile = event.dataTransfer.files?.[0];
    if (!droppedFile) {
      return;
    }
    void setUploadedFile(droppedFile);
  };

  const removeUpload = () => {
    setUploadState((previous) => {
      if (previous) {
        URL.revokeObjectURL(previous.previewUrl);
      }
      return null;
    });
    setError(null);
    sessionStorage.removeItem(STEP_1_STORAGE_KEY);
    localStorage.removeItem(STEP_1_STORAGE_KEY);
    sessionStorage.removeItem(ANALYSIS_STORAGE_KEY);
    localStorage.removeItem(ANALYSIS_STORAGE_KEY);
  };

  const goToCreateOptions = async () => {
    if (!uploadState || isAnalyzing) {
      return;
    }

    setError(null);
    setIsAnalyzing(true);
    sessionStorage.setItem(
      STEP_1_STORAGE_KEY,
      JSON.stringify({
        fileName: uploadState.fileName,
        dataUrl: uploadState.dataUrl,
      }),
    );
    localStorage.setItem(
      STEP_1_STORAGE_KEY,
      JSON.stringify({
        fileName: uploadState.fileName,
        dataUrl: uploadState.dataUrl,
      }),
    );

    try {
      const analysis = await analyzeArtworkForCustomization({
        fileName: uploadState.fileName,
        dataUrl: uploadState.dataUrl,
      });

      sessionStorage.setItem(ANALYSIS_STORAGE_KEY, JSON.stringify(analysis));
      localStorage.setItem(ANALYSIS_STORAGE_KEY, JSON.stringify(analysis));

      router.push("/step-1-upload-artwork/select-options");
    } catch {
      setError("AI analysis failed. Please try again.");
      setIsAnalyzing(false);
    }
  };

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.headerLeftGroup}>
            <Link href="/" className={styles.backButton} aria-label="Back to create campaign">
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
              Start creating your campaign by
              <br />
              uploading your artwork
            </h1>
            <p>
              AI will analyze the parts of your artwork to help you create
              <br />
              a personalized campaign
            </p>

            <input
              ref={inputRef}
              type="file"
              accept=".png,.jpg,.jpeg,image/png,image/jpeg"
              className={styles.hiddenInput}
              onChange={onInputChange}
            />

            <div
              className={`${styles.uploadZone} ${isDragging ? styles.dragging : ""} ${uploadState ? styles.uploaded : ""}`}
              onDragOver={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={onDrop}
            >
              {!uploadState ? (
                <div className={styles.emptyState}>
                  <div className={styles.emptyIcon} aria-hidden>
                    <span className={styles.iconMountain} />
                    <span className={styles.iconPlus}>+</span>
                  </div>
                  <button
                    type="button"
                    className={styles.uploadButton}
                    onClick={() => inputRef.current?.click()}
                  >
                    Upload artwork
                  </button>
                  <p>or drop your artwork here</p>
                </div>
              ) : (
                <div className={styles.previewState}>
                  <button type="button" onClick={removeUpload} className={styles.removeButton} aria-label="Remove artwork">
                    <svg viewBox="0 0 24 24" aria-hidden>
                      <path d="M4 7h16" />
                      <path d="M10 11v6" />
                      <path d="M14 11v6" />
                      <path d="M7 7l1 11h8l1-11" />
                      <path d="M9 7l1-2h4l1 2" />
                    </svg>
                  </button>
                  <img src={uploadState.previewUrl} alt={uploadState.fileName} className={styles.previewImage} />
                </div>
              )}
            </div>

            {!uploadState ? (
              <div className={styles.meta}>
                <p>Accepted formats: PNG, JPG, JPEG</p>
                <p>Maximum file: 20MB</p>
              </div>
            ) : (
              <button type="button" className={styles.primaryAction} onClick={() => void goToCreateOptions()} disabled={isAnalyzing}>
                <span className={styles.primaryActionIcon} aria-hidden>
                  ✦
                </span>
                <span>{isAnalyzing ? "Analyzing artwork..." : "Start personalizing"}</span>
              </button>
            )}

            {error ? <p className={styles.error}>{error}</p> : null}
          </div>
        </div>

        <div className={`${styles.rightPanel} ${uploadState ? styles.rightPanelUploaded : ""}`}>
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
                <div className={styles.monitorLeft}>
                  {!uploadState ? (
                    <div className={styles.monitorImagePlaceholder} />
                  ) : (
                    <div className={`${styles.monitorImageFrame} ${styles.monitorImageFrameUploaded}`}>
                      <img
                        src={uploadState.previewUrl}
                        alt={uploadState.fileName}
                        className={`${styles.monitorImage} ${styles.monitorImageUploaded}`}
                      />
                    </div>
                  )}
                </div>
                <div className={styles.monitorRight}>
                  <div className={`${styles.skeletonBar} ${styles.skeletonBarLarge}`} />
                  <div className={styles.skeletonSquareRow}>
                    <span />
                    <span />
                    <span />
                  </div>
                  <div className={`${styles.skeletonBar} ${styles.skeletonBarLarge}`} />
                  <div className={`${styles.skeletonSquareRow} ${styles.skeletonSquareRowShort}`}>
                    <span />
                    <span />
                  </div>
                  <div className={`${styles.skeletonBar} ${styles.skeletonBarLarge}`} />
                  <div className={`${styles.skeletonBar} ${styles.skeletonBarLarge}`} />
                  <div className={`${styles.skeletonBar} ${styles.skeletonBarLarge}`} />
                  <div className={`${styles.skeletonBar} ${styles.skeletonBarLarge}`} />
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
