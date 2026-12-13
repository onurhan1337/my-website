/*
  The ikas mark, as drawn in ikas's own editor (icon/ikas/ikas-01). One path,
  filled with currentColor, so it takes the ink of whatever it sits in.
*/

interface IkasMarkProps {
  size?: number | string;
  className?: string;
}

export function IkasMark({ size = 16, className }: IkasMarkProps) {
  return (
    <svg
      viewBox="0 0 18 18"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d="M17.1829 7.21925H9.10349C9.07601 7.21925 9.04965 7.20838 9.0302 7.18901C9.01075 7.16964 8.9998 7.14337 8.99975 7.11596V1.05449C8.99975 0.730188 8.59323 0.583287 8.38499 0.83255L0.549223 10.2121C0.506958 10.2628 0.480032 10.3244 0.471596 10.3897C0.463161 10.4551 0.473566 10.5215 0.501592 10.5812C0.529619 10.6409 0.574108 10.6914 0.629853 10.7268C0.685598 10.7621 0.750291 10.7809 0.816363 10.781H8.8962C8.92368 10.781 8.95002 10.792 8.96943 10.8114C8.98885 10.8308 8.99975 10.8571 8.99975 10.8845V16.9459C8.99975 17.2704 9.40646 17.4173 9.61469 17.1681L17.4505 7.78852C17.4929 7.73784 17.5199 7.67615 17.5284 7.61069C17.5369 7.54523 17.5265 7.47871 17.4984 7.41894C17.4703 7.35917 17.4257 7.30864 17.3698 7.27327C17.3139 7.2379 17.2491 7.21916 17.1829 7.21925Z" />
    </svg>
  );
}
