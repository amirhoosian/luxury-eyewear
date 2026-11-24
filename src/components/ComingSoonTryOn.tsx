/**
 * Temporary public announcement for the virtual try-on experience.
 *
 * This component deliberately has no camera, no image upload, no email form,
 * and no link to the unfinished `/try-on` studio. The underlying try-on
 * implementation remains in the project for a future release.
 */
export default function ComingSoonTryOn() {
  return (
    <section className="coming-soon-section" id="try-on" aria-labelledby="try-on-coming-soon-title">
      <div className="coming-soon-shell shell">
        <span className="coming-soon-status">
          <span className="coming-soon-status-dot" aria-hidden="true" />
          در حال توسعه
        </span>

        <span className="eyebrow">به‌زودی در ONYX SHOP</span>

        <h2 id="try-on-coming-soon-title">
          تجربه‌ای تازه از
          <br />
          <em>انتخاب عینک</em>
        </h2>

        <p className="coming-soon-description">
          به‌زودی می‌توانید عینک‌های موردعلاقه‌تان را به‌صورت مجازی امتحان کنید و پیش از
          خرید، انتخابی مطمئن‌تر داشته باشید.
        </p>

        <p className="coming-soon-support">
          ما در حال آماده‌سازی تجربه‌ای هوشمند و جذاب برای شما هستیم.
        </p>

        <span className="coming-soon-rule" aria-hidden="true" />
        <span className="coming-soon-note">به‌زودی منتظرتان هستیم</span>
      </div>
    </section>
  );
}