/** The thick white line that loops behind everything. */
export function Loop() {
  return (
    <svg className="hero__loop" viewBox="0 0 1440 810" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path pathLength="1" d="M300 -20C120 90 40 190 96 310C160 450 330 510 480 484C660 452 800 330 842 220C870 145 800 110 742 150C660 205 640 330 656 440C676 580 760 680 900 662C1120 630 1340 430 1470 250" />
    </svg>
  );
}

export function Toys() {
  return (
    <>
      <span className="toy toy--rocket" aria-hidden="true"><img src="/art/toy-rocket.webp" alt="" width="420" height="420" loading="lazy" /></span>
      <span className="toy toy--star" aria-hidden="true"><img src="/art/toy-star.webp" alt="" width="420" height="420" loading="lazy" /></span>
    </>
  );
}

export function StatusBar() {
  return (
    <div className="phone__status" aria-hidden="true">
      <span>9:41</span>
      <i className="phone__island" />
      <svg viewBox="0 0 66 14" width="66" height="14" fill="currentColor">
        <rect x="0" y="9" width="3" height="4" rx="1" /><rect x="4.700" y="6.500" width="3" height="6.500" rx="1" /><rect x="9.400" y="3.800" width="3" height="9.200" rx="1" /><rect x="14.100" y="1" width="3" height="12" rx="1" />
        <path d="M30 2c2.700 0 5.100 1 6.900 2.700l-1.500 1.600A7.900 7.900 0 0 0 30 4.200c-2.100 0-4 .8-5.400 2.100l-1.500-1.600A10 10 0 0 1 30 2zm0 4.300c1.500 0 2.900.6 3.900 1.500l-1.500 1.600a3.600 3.600 0 0 0-4.800 0l-1.500-1.600c1-.9 2.400-1.500 3.900-1.500zm0 4.200c.6 0 1.100.2 1.500.6L30 12.800l-1.500-1.700c.4-.4.9-.6 1.500-.6z" />
        <rect x="43" y="1.500" width="19" height="11" rx="3.500" /><rect x="63" y="5" width="2" height="4" rx="1" />
      </svg>
    </div>
  );
}

/** The phone rising from the bottom edge: status bar, Karuna, and a white card. */
export function Phone({ children }) {
  return (
    <div className="hero__phone">
      <div className="phone">
        <div className="phone__screen">
          <StatusBar />
          <img className="phone__me" src="/art/karuna.webp" alt="" width="900" height="810" />
          <div className="phone__card">{children}</div>
        </div>
      </div>
    </div>
  );
}
