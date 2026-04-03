import Link from "next/link";
import styles from "./create-campaign-modal.module.css";

export function CreateCampaignModal() {
  return (
    <section className={styles.backdrop}>
      <article className={styles.modal}>
        <header className={styles.header}>
          <h1 className={styles.title}>
            New feature: AI-Personalized Campaign
            <span className={styles.sparkleWrap} aria-hidden>
              <svg viewBox="0 0 24 24" className={styles.sparkleLarge}>
                <path
                  d="M12 1.5c.5 3.2 1.8 4.5 5 5-.5.5-4.5.8-5 5-.5-4.2-4.5-4.5-5-5 3.2-.5 4.5-1.8 5-5z"
                  fill="currentColor"
                />
              </svg>
              <svg viewBox="0 0 24 24" className={styles.sparkleSmall}>
                <path
                  d="M12 2.5c.4 2.4 1.4 3.4 3.8 3.8-.4.4-3.4.6-3.8 3.8-.4-3.2-3.4-3.4-3.8-3.8 2.4-.4 3.4-1.4 3.8-3.8z"
                  fill="currentColor"
                />
              </svg>
            </span>
          </h1>
          <button type="button" className={styles.closeButton} aria-label="Close popup">
            <svg viewBox="0 0 24 24" className={styles.closeIcon}>
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
            </svg>
          </button>
        </header>

        <div className={styles.body}>
          <p className={styles.description}>
            Drastically cut down the time to create personalized campaigns with AI. What are you waiting for? Try it now!
          </p>

          <div className={styles.illustration}>
            <div className={styles.fadeOrb} aria-hidden />
            <div className={styles.artCard} aria-hidden>
              <div className={styles.artCardInner}>
                <span>Behind every</span>
                <strong>CRAZY DAUGHTER</strong>
                <span>is a mother who made</span>
                <strong>HER THAT WAY</strong>
              </div>
            </div>
            <div className={styles.arrow} aria-hidden>
              <span className={styles.arrowStem} />
              <span className={styles.arrowHead} />
            </div>
            <div className={styles.monitor} aria-hidden>
              <div className={styles.monitorTop} />
              <div className={styles.monitorBody}>
                <div className={styles.monitorViewport}>
                  <div className={styles.breadcrumb}>
                    <span>Home</span>
                    <span>/</span>
                    <span>Shop</span>
                    <span>/</span>
                    <span>Clothing</span>
                    <span>/</span>
                    <strong>Unisex T-shirt</strong>
                  </div>

                  <div className={styles.productContent}>
                    <div className={styles.gallery}>
                      <div className={styles.galleryMain}>
                        <div className={styles.shirtArt}>Behind every CRAZY DAUGHTER</div>
                      </div>
                      <div className={styles.galleryThumbs}>
                        <span className={styles.thumbActive} />
                        <span />
                        <span />
                        <span />
                        <span />
                      </div>
                    </div>

                    <div className={styles.details}>
                      <p className={styles.rating}>★★★★★ (4.9) 200 reviews</p>
                      <h3 className={styles.productTitle}>Unisex T-shirt</h3>
                      <p className={styles.priceLine}>
                        <strong>$64.99</strong>
                        <span>$90.00</span>
                        <em>28% OFF</em>
                      </p>

                      <div className={styles.optionBlock}>
                        <p>Colors: Cream</p>
                        <div className={styles.swatchRow}>
                          <span className={styles.swatchActive} />
                          <span />
                        </div>
                      </div>

                      <div className={styles.optionBlock}>
                        <p>Choose Mom option</p>
                        <div className={styles.choiceRow}>
                          <button type="button" className={styles.choiceActive}>
                            Aged woman
                          </button>
                          <button type="button">Young woman</button>
                        </div>
                      </div>

                      <div className={styles.optionBlock}>
                        <p>Mom skin color</p>
                        <div className={styles.choiceRow}>
                          <button type="button" className={styles.choiceActive}>
                            White
                          </button>
                          <button type="button">Yellow</button>
                          <button type="button">Black</button>
                        </div>
                      </div>

                      <div className={styles.optionBlock}>
                        <p>Mom hair color</p>
                        <div className={styles.choiceRow}>
                          <button type="button" className={styles.choiceActive}>
                            Brown
                          </button>
                          <button type="button">Red</button>
                          <button type="button">Yellow</button>
                        </div>
                      </div>

                      <div className={styles.optionBlock}>
                        <p>Mom&apos;s shirt</p>
                        <div className={styles.choiceRow}>
                          <button type="button" className={styles.choiceActive}>
                            Brown
                          </button>
                          <button type="button">Red</button>
                          <button type="button">Yellow</button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className={styles.monitorRightFill} />
                <div className={styles.monitorBottomFill} />
              </div>
            </div>
          </div>
        </div>

        <footer className={styles.footer}>
          <button type="button" className={styles.secondary}>
            No, thanks
          </button>
          <Link href="/step-1-upload-artwork" className={styles.primary}>
            Try it now
          </Link>
        </footer>
      </article>
    </section>
  );
}
