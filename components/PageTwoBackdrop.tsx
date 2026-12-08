import styles from './PageTwoBackdrop.module.css';

const TILES = Array.from(
  { length: 70 },
  (_, index) => `/shots/tiles/t${String(index).padStart(2, '0')}.jpg`,
);

export function PageTwoBackdrop() {
  return (
    <div className={styles.backdrop} aria-hidden="true">
      <div className={styles.wall}>
        {Array.from({ length: 36 }, (_, index) => {
          const source = TILES[(index * 7) % TILES.length];
          return (
            <div
              key={index}
              className={styles.tile}
              style={{ backgroundImage: `url(${source})` }}
            />
          );
        })}
      </div>
    </div>
  );
}
